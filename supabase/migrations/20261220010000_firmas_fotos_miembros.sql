-- Firmas de partidas (como el papelito del torneo), fotos del cubo (admin y del día),
-- foto obligatoria del nuevo admin para cerrar el cubo, y ajuste de miembros.

-- ---------- Miembros: Gashe es Ash y Mora es Breas; se suman Chino y Mardia ----------
do $$
declare pair text[];
begin
  perform set_config('cubo.claim', '1', true);
  foreach pair slice 1 in array array[['Gashe','Ash'],['Mora','Breas']] loop
    if exists (select 1 from members where nick = pair[1]) and exists (select 1 from members where nick = pair[2]) then
      update hist_results set member_id = (select id from members where nick = pair[2]) where member_id = (select id from members where nick = pair[1]);
      delete from members where nick = pair[1] and user_id is null;
    end if;
  end loop;
end $$;
insert into members (nick, status, self_made)
select n, 'ghost', false from unnest(array['Chino','Mardia']) n
where not exists (select 1 from members m where norm_nick(m.nick) = norm_nick(n));

-- ---------- Firmas ----------
alter table matches add column if not exists p1_ok boolean not null default false;
alter table matches add column if not exists p2_ok boolean not null default false;

-- Al cargar o cambiar un resultado se borran las firmas; firma solo quien lo cargó (si juega).
-- Las firmas solo se tocan por sign_match. Quien no tiene la app firma solo.
create or replace function guard_match_sign() returns trigger
language plpgsql security definer set search_path = public as $$
declare who uuid := me();
begin
  if coalesce(current_setting('cubo.sign', true), '') = '1' then return new; end if;
  if new.g1 is distinct from old.g1 or new.g2 is distinct from old.g2 then
    new.p1_ok := new.g1 is not null and (new.p1 = who or not exists (select 1 from members where id = new.p1 and user_id is not null));
    new.p2_ok := new.g1 is not null and (new.p2 is null or new.p2 = who or not exists (select 1 from members where id = new.p2 and user_id is not null));
  else
    new.p1_ok := old.p1_ok; new.p2_ok := old.p2_ok;
  end if;
  return new;
end $$;
drop trigger if exists matches_sign on matches;
create trigger matches_sign before update on matches for each row execute function guard_match_sign();
revoke execute on function guard_match_sign() from public, anon, authenticated;

-- Firmar un resultado: el propio jugador desde su celu, o el rival en el mismo celu con su PIN
-- (p_pass es la clave de su cuenta, que la app arma con el apodo y el PIN).
-- El Admin del cubo o un moderador pueden firmar por cualquiera si hace falta.
create or replace function sign_match(p_match uuid, p_member uuid default null, p_pass text default null) returns matches
language plpgsql security definer set search_path = public, extensions, auth as $$
declare m matches; caller members; target uuid; ok boolean := false; hash text; admin_id uuid; is_mod boolean;
begin
  select * into caller from members where user_id = auth.uid();
  if caller.id is null or caller.status <> 'active' then raise exception 'Solo un miembro activo puede firmar'; end if;
  select * into m from matches where id = p_match;
  if m.id is null then raise exception 'No existe esa partida'; end if;
  if m.g1 is null then raise exception 'Primero hay que cargar el resultado'; end if;
  target := coalesce(p_member, caller.id);
  if target not in (m.p1, coalesce(m.p2, m.p1)) then raise exception 'Esa persona no juega esta partida'; end if;
  if target = caller.id then ok := true;
  elsif p_pass is not null then
    select u.encrypted_password into hash from auth.users u join members x on x.user_id = u.id where x.id = target;
    ok := hash is not null and crypt(p_pass, hash) = hash;
    if not ok then raise exception 'PIN incorrecto'; end if;
  else
    select coalesce(
      (select winner_id from cubos where status = 'closed' and winner_id is not null order by closed_at desc nulls last limit 1),
      (select x.id from members x where lower(x.nick) = lower((select value #>> '{}' from settings where key = 'admin_nick')))) into admin_id;
    select exists(select 1 from settings, jsonb_array_elements_text(value) n where key = 'mods' and lower(n) = lower(caller.nick)) into is_mod;
    ok := caller.id = admin_id or is_mod;
    if not ok then raise exception 'Tiene que firmar el otro jugador (en su celu o con su PIN)'; end if;
  end if;
  perform set_config('cubo.sign', '1', true);
  update matches set p1_ok = p1_ok or target = p1, p2_ok = p2_ok or target = p2 where id = p_match returning * into m;
  return m;
end $$;
revoke execute on function sign_match(uuid, uuid, text) from public, anon;
grant execute on function sign_match(uuid, uuid, text) to authenticated;

-- Las partidas que ya tenían resultado quedan firmadas.
select set_config('cubo.sign', '1', true);
update matches set p1_ok = true, p2_ok = true where g1 is not null and not (p1_ok and p2_ok);

-- ---------- Fotos del cubo ----------
create table if not exists cubo_photos (
  id uuid primary key default gen_random_uuid(),
  cubo_id uuid not null references cubos on delete cascade,
  url text not null,
  kind text not null default 'dia' check (kind in ('admin','dia')),
  caption text check (caption is null or length(caption) <= 80),
  uploaded_by uuid references members default me(),
  created_at timestamptz not null default now()
);
create index if not exists cubo_photos_cubo on cubo_photos (cubo_id);
alter table cubo_photos enable row level security;
drop policy if exists photos_read on cubo_photos;
create policy photos_read on cubo_photos for select to authenticated using (is_active());
drop policy if exists photos_add on cubo_photos;
create policy photos_add on cubo_photos for insert to authenticated with check (is_active());
drop policy if exists photos_del on cubo_photos;
create policy photos_del on cubo_photos for delete to authenticated using (is_active() and uploaded_by = me());
do $$ begin alter publication supabase_realtime add table cubo_photos; exception when duplicate_object then null; end $$;

insert into storage.buckets (id, name, public) values ('fotos', 'fotos', true) on conflict (id) do nothing;
drop policy if exists fotos_read on storage.objects;
create policy fotos_read on storage.objects for select using (bucket_id = 'fotos');
drop policy if exists fotos_write on storage.objects;
create policy fotos_write on storage.objects for insert to authenticated with check (bucket_id = 'fotos' and is_active());

-- Para cerrar un cubo hace falta la foto del nuevo admin.
create or replace function guard_cubo_close() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'closed' and old.status is distinct from 'closed'
     and not exists (select 1 from cubo_photos where cubo_id = new.id and kind = 'admin') then
    raise exception 'Falta la foto del nuevo admin para cerrar el cubo';
  end if;
  return new;
end $$;
drop trigger if exists cubos_close on cubos;
create trigger cubos_close before update on cubos for each row execute function guard_cubo_close();
revoke execute on function guard_cubo_close() from public, anon, authenticated;
