-- Cómo arranca un cubo, deshacer el arranque, borrar cubos y modo prueba.
-- Un cubo real arranca solo confirmado (fecha, sede, 5+ anotados), el día del cubo, y lo arranca un anotado o el jefe.
-- Los cubos de prueba arrancan con 2, no cuentan para la Copa ni el adminato y se pueden borrar.

alter table cubos add column if not exists is_test boolean not null default false;

-- El cubo que arrancaron probando (3 anotados, sin sede) pasa a ser de prueba.
update cubos set is_test = true where id = '19411856-eaa5-4ae0-94b8-85fe5d2f699c';

-- El Admin del cubo: el último ganador de un cubo real cerrado (o el de settings mientras no haya).
create or replace function current_admin() returns uuid
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select winner_id from cubos where status = 'closed' and not is_test and winner_id is not null order by closed_at desc nulls last limit 1),
    (select id from members where lower(nick) = lower((select value #>> '{}' from settings where key = 'admin_nick'))));
$$;
revoke execute on function current_admin() from public, anon, authenticated;

create or replace function is_boss(p_cubo uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select me() is not null and (
    exists (select 1 from cubos where id = p_cubo and created_by = me())
    or me() = current_admin()
    or exists (select 1 from settings, jsonb_array_elements_text(value) n, members m
               where key = 'mods' and m.id = me() and lower(n) = lower(m.nick)));
$$;
revoke execute on function is_boss(uuid) from public, anon, authenticated;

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
    admin_id := current_admin();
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
    admin_id := current_admin();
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
revoke execute on function kick_member(uuid) from public, anon;
grant execute on function kick_member(uuid) to authenticated;

create or replace function guard_cubo_fields() returns trigger
language plpgsql security definer set search_path = public as $$
declare n int; hoy date := (now() at time zone 'America/Argentina/Buenos_Aires')::date; auto boolean := coalesce(current_setting('cubo.auto', true), '') = '1';
begin
  if new.is_test is distinct from old.is_test then raise exception 'Un cubo no puede cambiar entre real y de prueba'; end if;
  if new.day is distinct from old.day and new.day is not null and new.status = 'open'
     and not exists (select 1 from cubo_dates where cubo_id = new.id and day = new.day) then
    raise exception 'Esa fecha no está entre las propuestas'; end if;
  if new.venue_id is distinct from old.venue_id and new.venue_id is not null
     and not exists (select 1 from cubo_venues where cubo_id = new.id and venue_id = new.venue_id and state = 'available') then
    raise exception 'Esa sede no está confirmada como disponible'; end if;
  if new.status is distinct from old.status and not auto then
    select count(*) into n from signups where cubo_id = new.id;
    if new.status = 'confirmed' and old.status = 'open' and not new.is_test then
      if new.day is null or new.venue_id is null then raise exception 'Para confirmar el cubo hace falta fecha y sede'; end if;
      if n < 5 then raise exception 'Para confirmar hacen falta al menos 5 anotados (hay %)', n; end if;
    end if;
    if new.status = 'playing' then
      if new.is_test then
        if n < 2 then raise exception 'Para arrancar hacen falta al menos 2 anotados'; end if;
      else
        if old.status <> 'confirmed' then raise exception 'Primero hay que confirmar el cubo: fecha, sede y al menos 5 anotados'; end if;
        if new.day > hoy then raise exception 'El cubo se arranca el día del cubo (%)', to_char(new.day, 'DD/MM'); end if;
      end if;
      if not is_boss(new.id) and not exists (select 1 from signups where cubo_id = new.id and member_id = me()) then
        raise exception 'Lo arranca alguien anotado, quien armó el cubo, el Admin o un moderador'; end if;
    end if;
    if (new.status = 'cancelled' or (new.status = 'open' and old.status in ('confirmed', 'playing', 'cancelled'))) and not is_boss(new.id) then
      raise exception 'Solo quien armó el cubo, el Admin o un moderador pueden %',
        case when new.status = 'cancelled' then 'cancelarlo' when old.status = 'cancelled' then 'reactivarlo' else 'volverlo a armado' end;
    end if;
  end if;
  return new;
end $$;
revoke execute on function guard_cubo_fields() from public, anon, authenticated;

-- Drafts solo en un cubo que ya arrancó.
create or replace function guard_draft() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from cubos where id = new.cubo_id and status = 'playing') then
    raise exception 'El cubo todavía no arrancó'; end if;
  return new;
end $$;
drop trigger if exists drafts_guard on drafts;
create trigger drafts_guard before insert on drafts for each row execute function guard_draft();
revoke execute on function guard_draft() from public, anon, authenticated;

-- Deshacer el arranque: borra drafts y partidas y vuelve a confirmado (o a armado si le falta algo).
create or replace function reset_cubo(p_cubo uuid) returns text
language plpgsql security definer set search_path = public as $$
declare c cubos;
begin
  select * into c from cubos where id = p_cubo;
  if c.id is null then raise exception 'No existe ese cubo'; end if;
  if c.status <> 'playing' then raise exception 'Ese cubo no está en juego'; end if;
  if not is_boss(p_cubo) then raise exception 'Solo quien armó el cubo, el Admin o un moderador pueden deshacer el arranque'; end if;
  delete from matches where cubo_id = p_cubo;
  delete from drafts where cubo_id = p_cubo;
  perform set_config('cubo.auto', '1', true);
  update cubos set status = case when not is_test and day is not null and venue_id is not null then 'confirmed' else 'open' end where id = p_cubo returning * into c;
  perform set_config('cubo.auto', '', true);
  return c.status;
end $$;
revoke execute on function reset_cubo(uuid) from public, anon;
grant execute on function reset_cubo(uuid) to authenticated;

-- Borrar un cubo entero (fechas, anotados, partidas, gastos, fotos): uno de prueba, o uno cancelado. Solo el jefe.
create or replace function delete_cubo(p_cubo uuid) returns void
language plpgsql security definer set search_path = public as $$
declare c cubos;
begin
  select * into c from cubos where id = p_cubo;
  if c.id is null then raise exception 'No existe ese cubo'; end if;
  if not is_boss(p_cubo) then raise exception 'Solo quien armó el cubo, el Admin o un moderador pueden borrarlo'; end if;
  if not c.is_test and c.status <> 'cancelled' then raise exception 'Un cubo real primero se cancela; después se puede borrar'; end if;
  delete from cubos where id = p_cubo;
end $$;
revoke execute on function delete_cubo(uuid) from public, anon;
grant execute on function delete_cubo(uuid) to authenticated;

