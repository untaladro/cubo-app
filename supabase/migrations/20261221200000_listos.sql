-- "I'm ready": el día del cubo cada uno marca que está en la mesa; con todos listos, el torneo arranca solo.
-- El listo se marca solo con marcar_listo (el día del cubo, desde una hora antes), para uno mismo,
-- para otro con su PIN, o por el Admin / un mod / quien armó el cubo.
-- Además: el modo de emparejamiento y las rondas pasan a ser ajustes del cubo (hacen falta para arrancar solo).

alter table signups add column if not exists ready_at timestamptz;
alter table cubos add column if not exists pairing_mode text not null default 'random';
alter table cubos add column if not exists rounds int not null default 3;
do $$ begin
  alter table cubos add constraint cubos_pairing_mode_ok check (pairing_mode in ('random', 'seat'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table cubos add constraint cubos_rounds_ok check (rounds between 1 and 6);
exception when duplicate_object then null; end $$;

-- Nadie toca ready_at a mano (ni al anotarse): solo marcar_listo.
create or replace function guard_signup_ready() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(current_setting('cubo.listo', true), '') = '1' then return new; end if;
  if tg_op = 'INSERT' and new.ready_at is not null then raise exception 'El listo se marca con el botón, el día del cubo'; end if;
  if tg_op = 'UPDATE' and new.ready_at is distinct from old.ready_at then raise exception 'El listo se marca con el botón, el día del cubo'; end if;
  return new;
end $$;
drop trigger if exists signups_ready on signups;
create trigger signups_ready before insert or update on signups for each row execute function guard_signup_ready();

-- ¿Ya se puede marcar listo? El día del cubo (hora argentina), desde una hora antes de que arranque.
-- Sin hora cargada, todo ese día. Los cubos de prueba, siempre.
create or replace function listo_abierto(p_cubo uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select c.is_test or (
      c.day is not null
      and (now() at time zone 'America/Argentina/Buenos_Aires')::date = c.day
      and (c.start_time is null or c.start_time !~ '^[0-2]?[0-9]:[0-5][0-9]'
           or (now() at time zone 'America/Argentina/Buenos_Aires') >= c.day + c.start_time::time - interval '1 hour'))
    from cubos c where c.id = p_cubo), false)
$$;

-- Devuelve {res: ok|mal, listos, total}. Un PIN errado devuelve "mal" (sin error) para que el intento quede anotado.
create or replace function marcar_listo(p_cubo uuid, p_member uuid default null, p_pin text default null, p_listo boolean default true) returns jsonb
language plpgsql security definer set search_path = public, extensions, auth as $$
declare c cubos; caller members; target uuid; tu uuid; pin text;
begin
  select * into caller from members where user_id = auth.uid();
  if caller.id is null or caller.status <> 'active' then raise exception 'Solo un miembro activo puede marcar listo'; end if;
  select * into c from cubos where id = p_cubo;
  if c.id is null then raise exception 'No existe ese cubo'; end if;
  if c.status = 'playing' then raise exception 'El cubo ya arrancó'; end if;
  if not (c.status = 'confirmed' or (c.is_test and c.status = 'open')) then raise exception 'Primero hay que confirmar el cubo'; end if;
  if not listo_abierto(p_cubo) then raise exception 'El listo se marca el día del cubo, desde una hora antes de que arranque'; end if;
  target := coalesce(p_member, caller.id);
  if not exists (select 1 from signups where cubo_id = p_cubo and member_id = target) then raise exception 'No está anotado en este cubo'; end if;
  if target <> caller.id then
    if p_pin is not null then
      if (select count(*) from pin_tries where member_id = target and at > now() - interval '15 minutes') >= 5 then
        raise exception 'Demasiados PIN errados: esperá 15 minutos o que lo marque en su celu';
      end if;
      pin := case when p_pin ~ '^cubo-[0-9]{4}-' then split_part(p_pin, '-', 2) else p_pin end;
      select user_id into tu from members where id = target;
      if tu is null or not pin_ok(tu, pin) then
        insert into pin_tries (member_id) values (target);
        return jsonb_build_object('res', 'mal');
      end if;
      delete from pin_tries where member_id = target;
    elsif not is_boss(p_cubo) then
      raise exception 'Cada uno se marca en su celu (o con su PIN)';
    end if;
  end if;
  perform set_config('cubo.listo', '1', true);
  update signups set ready_at = case when p_listo then coalesce(ready_at, now()) end where cubo_id = p_cubo and member_id = target;
  perform set_config('cubo.listo', '', true);
  return jsonb_build_object('res', 'ok',
    'listos', (select count(*) from signups where cubo_id = p_cubo and ready_at is not null),
    'total', (select count(*) from signups where cubo_id = p_cubo));
end $$;

-- Arrancar con los que están: quien armó el cubo, el Admin o un mod bajan a los que no marcaron listo.
-- Devuelve cuántos quedan. Después la app arranca el torneo como siempre.
create or replace function arrancar_con_listos(p_cubo uuid) returns int
language plpgsql security definer set search_path = public as $$
declare c cubos; n int;
begin
  select * into c from cubos where id = p_cubo;
  if c.id is null then raise exception 'No existe ese cubo'; end if;
  if not is_boss(p_cubo) then raise exception 'Solo quien armó el cubo, el Admin o un moderador'; end if;
  if c.status = 'playing' then raise exception 'El cubo ya arrancó'; end if;
  if not listo_abierto(p_cubo) then raise exception 'Se arranca el día del cubo, desde una hora antes'; end if;
  select count(*) into n from signups where cubo_id = p_cubo and ready_at is not null;
  if n < 2 then raise exception 'Hacen falta al menos 2 listos'; end if;
  delete from signups where cubo_id = p_cubo and ready_at is null;
  return n;
end $$;

revoke execute on function listo_abierto(uuid), marcar_listo(uuid, uuid, text, boolean), arrancar_con_listos(uuid) from public, anon;
grant execute on function listo_abierto(uuid), marcar_listo(uuid, uuid, text, boolean), arrancar_con_listos(uuid) to authenticated;
