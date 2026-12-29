-- Cucampo: un campamento de varios días, con un cubo por día.
-- El cucampo es una fila de "cubos" con cucampo = true y estado propio ('cucampo'): así usa las mismas fechas, votos, sedes,
-- anotados, compras y gastos, no frena a los cubos comunes, y las apps sin actualizar no lo confunden con uno.
-- El cubo de cada día es un cubo común que apunta al cucampo (cucampo_id): cuenta para la Copa y el adminato como cualquiera.
alter table cubos add column if not exists cucampo boolean not null default false;
alter table cubos add column if not exists hasta date;                                              -- el último día del cucampo ("day" es el primero)
alter table cubos add column if not exists cucampo_id uuid references cubos on delete set null;
alter table cubo_dates add column if not exists hasta date;
alter table signups add column if not exists dias date[] check (cardinality(dias) between 1 and 14); -- qué días va; vacío = todos
create index if not exists cubos_cucampo on cubos (cucampo_id) where cucampo_id is not null;

alter table cubos drop constraint if exists cubos_status_check;
alter table cubos add constraint cubos_status_check check (status in ('open', 'confirmed', 'playing', 'closed', 'cancelled', 'cucampo'));
alter table cubos drop constraint if exists cubos_cucampo_check;
alter table cubos add constraint cubos_cucampo_check check (case when cucampo then status in ('cucampo', 'cancelled') and cucampo_id is null else status <> 'cucampo' and hasta is null end);

-- Un solo cubo activo a la vez, y aparte el del día de un cucampo: el cubo del finde siguiente se puede ir armando igual.
drop index if exists un_cubo_activo;
create unique index un_cubo_activo on cubos ((cucampo_id is not null)) where status in ('open', 'confirmed', 'playing');

-- 'vie 15 al dom 17/1'
create or replace function rango_txt(a date, b date) returns text language sql immutable as $$
  select case when b is null or b = a then dia_txt(a) when date_trunc('month', a) = date_trunc('month', b) then split_part(dia_txt(a), '/', 1) || ' al ' || dia_txt(b) else dia_txt(a) || ' al ' || dia_txt(b) end
$$;

-- ---------- Reglas ----------
create or replace function guard_cubo_insert() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if coalesce(current_setting('cubo.auto', true), '') = '1' then return new; end if;
  new.status := 'open'; new.winner_id := null; new.finalist_id := null; new.closed_at := null;
  new.players := null; new.category := null; new.created_by := me(); new.created_at := now();
  new.cucampo_id := null; new.hasta := null; -- los cubos de un cucampo los abre cucampo_al_dia()
  if new.cucampo then
    if exists (select 1 from cubos where status = 'cucampo' and coalesce(hasta, 'infinity') >= (now() at time zone 'America/Argentina/Buenos_Aires')::date) then
      raise exception 'Ya hay un cucampo armándose'; end if;
    new.status := 'cucampo'; new.day := null; new.is_test := false; new.honor := '{}';
  end if;
  return new;
end $$;

create or replace function guard_cubo_fields() returns trigger
language plpgsql security definer set search_path = public as $$
declare n int; hoy date := (now() at time zone 'America/Argentina/Buenos_Aires')::date; auto boolean := coalesce(current_setting('cubo.auto', true), '') = '1';
begin
  if new.is_test is distinct from old.is_test then raise exception 'Un cubo no puede cambiar entre real y de prueba'; end if;
  if new.cucampo is distinct from old.cucampo or (new.cucampo_id is distinct from old.cucampo_id and new.cucampo_id is not null) then
    raise exception 'Un cubo no puede cambiar de cucampo'; end if;
  if new.cucampo then
    if new.day is null then new.hasta := null; end if;
    if new.day is distinct from old.day or new.hasta is distinct from old.hasta then
      if exists (select 1 from cubos where cucampo_id = new.id and status <> 'cancelled') then raise exception 'El cucampo ya arrancó: no se le puede cambiar la fecha'; end if;
      if new.day is not null and not exists (select 1 from cubo_dates where cubo_id = new.id and day = new.day and hasta = new.hasta) then
        raise exception 'Esa fecha no está entre las propuestas'; end if;
    end if;
    if old.status = 'cancelled' and new.status = 'cucampo' then
      if not is_boss(new.id) then raise exception 'Solo quien armó el cucampo, el Admin o un moderador pueden reactivarlo'; end if;
      if exists (select 1 from cubos where id <> new.id and status = 'cucampo' and coalesce(hasta, 'infinity') >= hoy) then raise exception 'Ya hay un cucampo armándose'; end if;
    end if;
  elsif new.day is distinct from old.day and new.day is not null and new.status = 'open'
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

-- Cancelar el cucampo cancela también el cubo del día que todavía no arrancó.
create or replace function after_cubo_closed() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'closed' and old.status <> 'closed' then
    delete from cubo_dates where cubo_id = new.id and day is distinct from new.day;
  end if;
  if new.cucampo and new.status = 'cancelled' and old.status <> 'cancelled' then
    perform set_config('cubo.auto', '1', true);
    update cubos set status = 'cancelled' where cucampo_id = new.id and status in ('open', 'confirmed');
    perform set_config('cubo.auto', '', true);
  end if;
  return null;
end $$;

create or replace function guard_cubo_date() returns trigger
language plpgsql security definer set search_path = public as $$
declare st text; campo boolean;
begin
  select status, cucampo into st, campo from cubos where id = new.cubo_id;
  if st in ('closed', 'cancelled') then raise exception 'Ese cubo ya terminó'; end if;
  if new.day < (now() at time zone 'America/Argentina/Buenos_Aires')::date then raise exception 'Esa fecha ya pasó'; end if;
  if not campo then new.hasta := null;
  elsif new.hasta is null or new.hasta <= new.day then raise exception 'La salida tiene que ser después de la llegada';
  elsif new.hasta - new.day > 13 then raise exception 'Un cucampo dura como mucho dos semanas'; end if;
  if exists (select 1 from cubo_dates where cubo_id = new.cubo_id and day = new.day and id <> new.id) then
    raise exception '%', case when campo then 'Ya hay una fecha propuesta que empieza ese día' else 'Esa fecha ya está propuesta' end; end if;
  return new;
end $$;
drop trigger if exists cubo_dates_guard on cubo_dates;
create trigger cubo_dates_guard before insert or update of day, hasta on cubo_dates for each row execute function guard_cubo_date();

create or replace function guard_cubo_date_del() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from cubos where id = old.cubo_id and day = old.day and status in ('confirmed', 'playing')) then
    raise exception 'Es la fecha del cubo confirmado: para cambiarla, volvé a armado'; end if;
  if exists (select 1 from cubos where id = old.cubo_id and day = old.day and status = 'cucampo') then
    raise exception 'Es la fecha elegida: primero tocá Cambiar'; end if;
  return old;
end $$;

create or replace function after_cubo_venue_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare v uuid := coalesce(old.venue_id, new.venue_id); cid uuid := coalesce(old.cubo_id, new.cubo_id);
begin
  if tg_op = 'DELETE' or new.state = 'unavailable' then
    perform set_config('cubo.auto', '1', true);
    update cubos set venue_id = null, status = case when status = 'confirmed' then 'open' else status end
      where id = cid and venue_id = v and status in ('open', 'confirmed', 'cucampo');
    perform set_config('cubo.auto', '', true);
  end if;
  return null;
end $$;

-- Quien lo acaba de crear lo puede borrar (la app lo deshace si falla el alta), también si es un cucampo.
drop policy if exists cubos_delete on cubos;
create policy cubos_delete on cubos for delete to authenticated
  using (is_boss(id) or (created_by = me() and status in ('open', 'cucampo') and created_at > now() - interval '10 minutes'));

-- Deshacer el arranque del cubo de un cucampo: vuelve a confirmado aunque no tenga sede cargada.
create or replace function reset_cubo(p_cubo uuid) returns text
language plpgsql security definer set search_path = public as $$
declare c cubos;
begin
  select * into c from cubos where id = p_cubo;
  if c.id is null then raise exception 'No existe ese cubo'; end if;
  if c.status <> 'playing' then raise exception 'Ese cubo no está en juego'; end if;
  if not is_boss(p_cubo) then raise exception 'Solo quien armó el cubo, el Admin o un moderador pueden deshacer el arranque'; end if;
  perform set_config('cubo.auto', '1', true);
  perform set_config('cubo.listo', '1', true);
  update signups set ready_at = null where cubo_id = p_cubo and ready_at is not null;
  perform set_config('cubo.listo', '', true);
  delete from matches where cubo_id = p_cubo;
  delete from drafts where cubo_id = p_cubo;
  update cubos set status = case when not is_test and day is not null and (venue_id is not null or cucampo_id is not null) then 'confirmed' else 'open' end where id = p_cubo returning * into c;
  perform set_config('cubo.auto', '', true);
  return c.status;
end $$;

-- ---------- El cubo de cada día ----------
-- La llama la app cuando hace falta (al empezar el día, o al cerrar el cubo del anterior). Abre el cubo del próximo día que
-- no tenga, con la gente que va ese día y la misma sede. Si el de un día anterior no se jugó, lo saca del medio.
-- Se puede llamar las veces que sea: si no hay nada para hacer, no hace nada. Si dos celus la llaman juntos, abre uno solo.
create or replace function cucampo_al_dia(p_cucampo uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare k cubos; d date; nuevo uuid; hoy date := (now() at time zone 'America/Argentina/Buenos_Aires')::date;
begin
  if not is_active() then raise exception 'No tenés permiso para hacer eso'; end if;
  select * into k from cubos where id = p_cucampo and cucampo for update;
  if k.id is null then return null; end if;
  perform set_config('cubo.auto', '1', true);
  update cubos set status = 'cancelled' where cucampo_id is not null and status in ('open', 'confirmed') and day < hoy;
  if k.status = 'cucampo' and k.day <= hoy and not exists (select 1 from cubos where cucampo_id is not null and status in ('open', 'confirmed', 'playing')) then
    select min(x)::date into d from generate_series(hoy, k.hasta, interval '1 day') x where not exists (select 1 from cubos where cucampo_id = k.id and day = x::date);
    if d is not null then
      insert into cubos (status, cucampo_id, day, venue_id, collection, clock_mode, clock_minutes, format, pairing_mode, rounds, created_by)
        values ('confirmed', k.id, d, k.venue_id, k.collection, k.clock_mode, k.clock_minutes, k.format, k.pairing_mode, k.rounds, k.created_by) returning id into nuevo;
      insert into signups (cubo_id, member_id, created_at) select nuevo, s.member_id, s.created_at from signups s
        where s.cubo_id = k.id and (s.dias is null or d = any(s.dias) or not exists (select 1 from unnest(s.dias) x where x between k.day and k.hasta));
    end if;
  end if;
  perform set_config('cubo.auto', '', true);
  return nuevo;
end $$;
revoke execute on function cucampo_al_dia(uuid), rango_txt(date, date) from public, anon;
grant execute on function cucampo_al_dia(uuid) to authenticated;

-- ---------- Avisos ----------
create or replace function aviso_cubo() returns trigger
language plpgsql security definer set search_path = public as $$
declare v text; t text; who uuid[]; de text := nicks_de(new.honor);
begin
  if new.cucampo then
    select name into v from venues where id = new.venue_id;
    if tg_op = 'INSERT' then
      perform avisar(activos(new.created_by), 'cubo', '⛺ Hay cucampo propuesto', nick_de(new.created_by) || ' lo propuso: fijate si podés', '#cucampo');
    elsif new.status = 'cucampo' and new.day is not null and old.day is null and new.created_at < now() - interval '2 minutes' then -- recién creado ya avisó
      perform avisar(activos(), 'confirmado', '⛺ El cucampo tiene fecha', concat_ws(' · ', rango_txt(new.day, new.hasta), v) || '. ¡Anotate!', '#cucampo');
    end if;
    return null;
  end if;
  if tg_op = 'INSERT' then
    if new.cucampo_id is not null then return null; end if; -- el cubo de cada día del cucampo se abre solo: no hay nada que votar
    perform avisar(dest_cubo(new.id, activos(new.created_by)), 'cubo', coalesce('🎂 Cucumple de ' || de, '🎲 Hay cubo propuesto'),
      nick_de(new.created_by) || case when de is null then ' propuso un cubo' else ' lo propuso' end || ': votá fecha y sede', '#cubo');
  elsif new.status = 'confirmed' and old.status is distinct from 'confirmed' and new.cucampo_id is null then
    select name into v from venues where id = new.venue_id;
    t := concat_ws(' · ', case when new.day is not null then dia_txt(new.day) end, nullif(new.start_time, ''), v);
    perform avisar(dest_cubo(new.id, activos()), 'confirmado', coalesce('✅ Confirmado: cucumple de ' || de, '✅ Cubo confirmado'), coalesce(nullif(t, ''), 'Ya está confirmado') || '. ¡Anotate!', '#cubo');
  elsif new.status = 'closed' and old.status is distinct from 'closed' and new.winner_id is not null then
    perform avisar(dest_cubo(new.id, activos()), 'ganador', '🏆 Ganó ' || nick_de(new.winner_id),
      concat_ws(' · ', coalesce('Cucumple de ' || de || ', ', 'Cubo del ') || dia_txt(coalesce(new.day, current_date)), new.players || ' jugadores'), '#historial/' || new.id);
    if exists (select 1 from expenses where cubo_id = new.id) then
      select array_agg(member_id) into who from signups where cubo_id = new.id and member_id is not null;
      perform avisar(dest_cubo(new.id, coalesce(who, '{}')), 'plata', '💸 Cuentas del cubo', 'Fijate en Gastos si debés o te deben', '#historial/' || new.id);
    end if;
  end if;
  return null;
exception when others then return null;
end $$;
drop trigger if exists aviso_cucampo on cubos;
create trigger aviso_cucampo after update of day on cubos for each row when (new.cucampo) execute function aviso_cubo();

create or replace function avisos_recordatorio() returns void
language plpgsql security definer set search_path = public as $$
declare c record; who uuid[]; hoy date := (now() at time zone 'America/Argentina/Buenos_Aires')::date;
begin
  perform avisos_cumples();
  for c in select x.*, v.name as sede from cubos x left join venues v on v.id = x.venue_id
    where x.status = 'confirmed' and x.day = hoy and x.cucampo_id is null loop
    select array_agg(member_id) into who from signups where cubo_id = c.id and member_id is not null;
    perform avisar(dest_cubo(c.id, coalesce(who, '{}')), 'recordatorio', coalesce('🎂 Hoy es el cucumple de ' || nicks_de(c.honor), '📅 Hoy hay cubo'),
      coalesce(nullif(concat_ws(' · ', nullif(c.start_time, ''), c.sede), ''), 'Hoy se juega'), '#cubo');
  end loop;
  -- El cucampo avisa el día que arranca y, si hubo gastos, el día después de volver.
  for c in select x.*, v.name as sede from cubos x left join venues v on v.id = x.venue_id where x.status = 'cucampo' and (x.day = hoy or x.hasta = hoy - 1) loop
    select array_agg(member_id) into who from signups where cubo_id = c.id;
    if c.day = hoy then perform avisar(coalesce(who, '{}'), 'recordatorio', '⛺ Hoy arranca el cucampo', concat_ws(' · ', rango_txt(c.day, c.hasta), c.sede), '#cucampo');
    elsif exists (select 1 from expenses where cubo_id = c.id) then
      perform avisar(coalesce(who, '{}'), 'plata', '💸 Cuentas del cucampo', 'Fijate en Gastos si debés o te deben', '#historial/' || c.id);
    end if;
  end loop;
end $$;
revoke execute on function guard_cubo_insert(), guard_cubo_fields(), after_cubo_closed(), guard_cubo_date(), guard_cubo_date_del(), after_cubo_venue_change(),
  aviso_cubo(), avisos_recordatorio() from public, anon, authenticated;
