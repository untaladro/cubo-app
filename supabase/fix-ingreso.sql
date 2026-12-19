-- Arreglo: permite reclamar un apodo de la lista (Taladro, Raka…) la primera vez.
-- Pegar en Supabase → SQL Editor → Run.

alter table members add column if not exists self_made boolean not null default false;

create or replace function claim_member(p_nick text) returns members
language plpgsql security definer set search_path = public as $$
declare m members; first boolean;
begin
  if auth.uid() is null then raise exception 'no autenticado'; end if;
  select * into m from members where user_id = auth.uid();
  if found then return m; end if;
  select not exists(select 1 from members where status = 'active' and user_id is not null) into first;
  perform set_config('cubo.claim', '1', true);
  select * into m from members where lower(nick) = lower(trim(p_nick));
  if found then
    if m.user_id is not null then raise exception 'Ese apodo ya tiene dueño'; end if;
    update members set user_id = auth.uid(), status = case when first then 'active' else 'pending' end
      where id = m.id returning * into m;
  else
    insert into members (user_id, nick, status, self_made)
      values (auth.uid(), trim(p_nick), case when first then 'active' else 'pending' end, true)
      returning * into m;
  end if;
  return m;
end $$;

create or replace function guard_member_status() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status and not is_active() and coalesce(current_setting('cubo.claim', true), '') <> '1' then
    raise exception 'Solo un miembro activo puede aprobar';
  end if;
  if new.status = 'active' and old.status <> 'active' then new.approved_by := me(); end if;
  return new;
end $$;


-- Echar a alguien y liberar su apodo: borra su usuario, el apodo queda LIBRE (o se borra si era trucho y sin datos).
-- Pendientes: cualquier activo. Activos: solo el Admin del cubo o un moderador (settings 'mods').
create or replace function kick_member(p_member uuid) returns text
language plpgsql security definer set search_path = public, auth as $$
declare t members; caller members; admin_id uuid; is_mod boolean;
begin
  select * into caller from members where user_id = auth.uid();
  if caller.id is null or caller.status <> 'active' then raise exception 'Solo un miembro activo puede echar'; end if;
  select * into t from members where id = p_member;
  if t.id is null then raise exception 'No existe ese miembro'; end if;
  if t.id = caller.id then raise exception 'No te podés echar a vos mismo'; end if;
  if t.status = 'active' then
    select coalesce(
      (select winner_id from cubos where status = 'closed' and winner_id is not null order by closed_at desc nulls last limit 1),
      (select m.id from members m where lower(m.nick) = lower((select value #>> '{}' from settings where key = 'admin_nick')))) into admin_id;
    select exists(select 1 from settings, jsonb_array_elements_text(value) n where key = 'mods' and lower(n) = lower(caller.nick)) into is_mod;
    if caller.id is distinct from admin_id and not is_mod then raise exception 'A un miembro activo solo lo puede echar el Admin del cubo o un moderador'; end if;
  end if;
  perform set_config('cubo.claim', '1', true);
  if t.user_id is not null then delete from auth.users where id = t.user_id; end if;
  if t.self_made then
    begin
      delete from members where id = t.id;
      return 'borrado';
    exception when foreign_key_violation then null;
    end;
  end if;
  update members set user_id = null, status = 'ghost', approved_by = null where id = t.id;
  return 'liberado';
end $$;
grant execute on function kick_member(uuid) to authenticated;

insert into settings (key, value) values ('mods', '["Taladro"]') on conflict (key) do nothing;
