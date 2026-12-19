-- Completa lo que quedó a medias de fix-ingreso.sql y aplica fix-nombres.sql.
-- Agrega: columna self_made, moderadores (Taladro), norm_nick, chequeo de nicks parecidos, guard_alias, kick_member.

alter table members add column if not exists self_made boolean not null default false;
insert into settings (key, value) values ('mods', '["Taladro"]') on conflict (key) do nothing;


-- Apodo normalizado: sin acentos, símbolos ni letras repetidas, con reemplazos 0→o, 1/l→i, 3→e, 4→a, 5→s, 7→t, 8→b.
create or replace function norm_nick(s text) returns text language sql immutable as $$
  select regexp_replace(regexp_replace(
    translate(lower(coalesce(s, '')), 'áàäâãéèëêíìïîóòöôõúùüûñç0l1|!34@5$78', 'aaaaaeeeeiiiiooooouuuuncoiiiieaasstb'),
    '[^a-z]', '', 'g'), '(.)\1+', '\1', 'g')
$$;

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
  if m.id is null then
    if norm_nick(p_nick) = '' then raise exception 'El apodo tiene que tener letras'; end if;
    if exists(select 1 from members where norm_nick(nick) = norm_nick(p_nick)) then
      raise exception 'Ese apodo se parece demasiado a uno que ya existe'; end if;
  end if;
  if m.id is not null then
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

-- Un fantasy name no puede imitar el apodo de otro miembro.
create or replace function guard_alias() returns trigger
language plpgsql security definer set search_path = public as $$
declare clash text;
begin
  if new.alias is null or trim(new.alias) = '' then new.alias := null; return new; end if;
  new.alias := trim(new.alias);
  select nick into clash from members where id <> new.member_id and norm_nick(nick) = norm_nick(new.alias) limit 1;
  if clash is not null then raise exception '"%" es el apodo de %: inventá otro nombre', new.alias, clash; end if;
  return new;
end $$;
drop trigger if exists signups_alias on signups;
create trigger signups_alias before insert or update of alias on signups for each row execute function guard_alias();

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
    if not is_mod and exists(select 1 from settings, jsonb_array_elements_text(value) n where key = 'mods' and lower(n) = lower(t.nick)) then
      raise exception 'A un moderador solo lo puede echar otro moderador'; end if;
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
