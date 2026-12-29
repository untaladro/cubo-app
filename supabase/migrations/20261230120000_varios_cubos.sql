-- Varios cubos a la vez, uno por día.
-- Con un cubo ya armado, proponer otro día crea un cubo "propuesto": los que dicen "Puedo" son sus anotados y, al llegar a 5,
-- pasa solo a armado ('open'). No arranca nada: la sede, la confirmación y el READY siguen igual que siempre.
-- Las apps sin actualizar no conocen el estado 'propuesto' y no lo muestran.
alter table cubos drop constraint if exists cubos_status_check;
alter table cubos add constraint cubos_status_check check (status in ('propuesto', 'open', 'confirmed', 'playing', 'closed', 'cancelled', 'cucampo'));

-- Antes: un solo cubo en total. Ahora: uno por día, uno solo votando el día, y uno solo de un cucampo.
drop index if exists un_cubo_activo;
create unique index un_cubo_activo on cubos ((true)) where cucampo_id is not null and status in ('open', 'confirmed', 'playing');
create unique index un_cubo_votando on cubos ((true)) where cucampo_id is null and not is_test and day is null and status = 'open';
create unique index un_cubo_por_dia on cubos (day) where cucampo_id is null and not is_test and status in ('propuesto', 'open', 'confirmed', 'playing');

create or replace function otro_ese_dia(p_cubo uuid, p_day date) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from cubos where day = p_day and id is distinct from p_cubo and cucampo_id is null and not is_test and status in ('propuesto', 'open', 'confirmed', 'playing'))
$$;

-- Borrar las pruebas viejas pasa en medio de otro alta: deja la marca de "lo hace la base" como estaba.
create or replace function limpiar_pruebas() returns trigger
language plpgsql security definer set search_path = public as $$
declare antes text := coalesce(current_setting('cubo.auto', true), '');
begin
  perform set_config('cubo.auto', '1', true);
  delete from cubos where is_test and status in ('open', 'confirmed', 'playing') and created_at < now() - interval '24 hours';
  perform set_config('cubo.auto', antes, true);
  return new;
end $$;

create or replace function guard_cubo_insert() returns trigger language plpgsql security definer set search_path = public as $$
declare hoy date := (now() at time zone 'America/Argentina/Buenos_Aires')::date;
begin
  if coalesce(current_setting('cubo.auto', true), '') = '1' then return new; end if;
  new.status := case when new.status = 'propuesto' and new.day is not null and not new.is_test and not new.cucampo then 'propuesto' else 'open' end;
  new.winner_id := null; new.finalist_id := null; new.closed_at := null;
  new.players := null; new.category := null; new.created_by := me(); new.created_at := now();
  new.cucampo_id := null; new.hasta := null; -- los cubos de un cucampo los abre cucampo_al_dia()
  if new.cucampo then
    if exists (select 1 from cubos where status = 'cucampo' and coalesce(hasta, 'infinity') >= hoy) then
      raise exception 'Ya hay un cucampo armándose'; end if;
    new.status := 'cucampo'; new.day := null; new.is_test := false; new.honor := '{}';
  elsif new.day is not null and not new.is_test then
    if new.day < hoy then raise exception 'Esa fecha ya pasó'; end if;
    if otro_ese_dia(new.id, new.day) then raise exception 'Ya hay un cubo el %', dia_txt(new.day); end if;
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
  if new.status is distinct from old.status and 'propuesto' in (new.status, old.status) and not auto then
    raise exception 'Una propuesta se arma sola cuando la aceptan 5'; end if;
  if new.status = 'propuesto' and new.day is distinct from old.day then raise exception 'Para otro día, hacé otra propuesta'; end if;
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
  -- Un cubo por día: al elegir o cambiar el día, y al reactivar uno cancelado.
  if new.day is not null and not new.is_test and not new.cucampo and new.cucampo_id is null and new.status in ('open', 'confirmed', 'playing')
     and (new.day is distinct from old.day or old.status in ('cancelled', 'closed')) and otro_ese_dia(new.id, new.day) then
    raise exception 'Ya hay otro cubo el %', dia_txt(new.day); end if;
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

-- La propuesta nace completa: con su día para contestar y con quien la hizo ya anotado.
create or replace function after_cubo_propuesto() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(current_setting('cubo.auto', true), '') = '1' then return null; end if;
  insert into cubo_dates (cubo_id, day, start_time, proposed_by) values (new.id, new.day, new.start_time, new.created_by);
  insert into signups (cubo_id, member_id) values (new.id, new.created_by);
  return null;
end $$;
drop trigger if exists cubos_propuesto on cubos;
create trigger cubos_propuesto after insert on cubos for each row when (new.status = 'propuesto') execute function after_cubo_propuesto();

-- El quinto que puede la arma. Si dos aceptan a la vez, el segundo espera al primero y los cuenta a los dos.
create or replace function signup_arma() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform 1 from cubos where id = new.cubo_id and status = 'propuesto' for no key update;
  if found and (select count(*) from signups where cubo_id = new.cubo_id) >= 5 then
    perform set_config('cubo.auto', '1', true);
    update cubos set status = 'open' where id = new.cubo_id and status = 'propuesto';
    perform set_config('cubo.auto', '', true);
  end if;
  return null;
end $$;
drop trigger if exists signups_arma on signups;
create trigger signups_arma after insert on signups for each row execute function signup_arma();

create or replace function guard_cubo_date() returns trigger
language plpgsql security definer set search_path = public as $$
declare st text; campo boolean; dia date;
begin
  select status, cucampo, day into st, campo, dia from cubos where id = new.cubo_id;
  if st in ('closed', 'cancelled') then raise exception 'Ese cubo ya terminó'; end if;
  if st = 'propuesto' and new.day <> dia then raise exception 'Para otro día, hacé otra propuesta'; end if;
  if st in ('open', 'confirmed') and not campo and abs(new.day - dia) > 3 then -- una app sin actualizar: ahí adentro no la vería nadie
    raise exception 'Actualizá la app: otro día ahora se propone aparte'; end if;
  if new.day < (now() at time zone 'America/Argentina/Buenos_Aires')::date then raise exception 'Esa fecha ya pasó'; end if;
  if not campo then new.hasta := null;
  elsif new.hasta is null or new.hasta <= new.day then raise exception 'La salida tiene que ser después de la llegada';
  elsif new.hasta - new.day > 13 then raise exception 'Un cucampo dura como mucho dos semanas'; end if;
  if exists (select 1 from cubo_dates where cubo_id = new.cubo_id and day = new.day and id <> new.id) then
    raise exception '%', case when campo then 'Ya hay una fecha propuesta que empieza ese día' else 'Esa fecha ya está propuesta' end; end if;
  return new;
end $$;

create or replace function guard_cubo_date_del() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from cubos where id = old.cubo_id and day = old.day and status in ('confirmed', 'playing')) then
    raise exception 'Es la fecha del cubo confirmado: para cambiarla, volvé a armado'; end if;
  if exists (select 1 from cubos where id = old.cubo_id and day = old.day and status in ('cucampo', 'propuesto')) then
    raise exception 'Es la fecha elegida: primero tocá Cambiar'; end if;
  return old;
end $$;

-- ---------- Avisos: cada uno lleva a su cubo ----------
create or replace function aviso_cubo() returns trigger
language plpgsql security definer set search_path = public as $$
declare v text; t text; who uuid[]; de text := nicks_de(new.honor); link text := '#cubo/' || new.id;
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
    if coalesce(current_setting('cubo.auto', true), '') = '1' then return null; end if; -- el de cada día del cucampo se abre solo: no hay nada que votar
    if new.status = 'propuesto' then
      perform avisar(activos(new.created_by), 'cubo', case when de is null then '📅' else '🎂' end || ' ¿Podés el ' || dia_txt(new.day) || '?',
        nick_de(new.created_by) || ' propone ' || coalesce('el cucumple de ' || de, 'un cubo') || ': con 5 que puedan, sale', link);
    else
      perform avisar(dest_cubo(new.id, activos(new.created_by)), 'cubo', coalesce('🎂 Cucumple de ' || de, '🎲 Hay cubo propuesto'),
        nick_de(new.created_by) || case when de is null then ' propuso un cubo' else ' lo propuso' end || ': votá fecha y sede', link);
    end if;
  elsif old.status = 'propuesto' and new.status = 'open' then
    select array_agg(member_id) into who from signups where cubo_id = new.id;
    perform avisar(who, 'cubo', '🎲 Sale el ' || dia_txt(new.day), 'Ya son ' || cardinality(who) || ': falta elegir la sede', link);
  elsif new.status = 'confirmed' and old.status is distinct from 'confirmed' and new.cucampo_id is null then
    select name into v from venues where id = new.venue_id;
    t := concat_ws(' · ', case when new.day is not null then dia_txt(new.day) end, nullif(new.start_time, ''), v);
    perform avisar(dest_cubo(new.id, activos()), 'confirmado', coalesce('✅ Confirmado: cucumple de ' || de, '✅ Cubo confirmado'), coalesce(nullif(t, ''), 'Ya está confirmado') || '. ¡Anotate!', link);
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

-- Una fecha más para un cubo que ya está (otro día del mismo finde, o una votación abierta) también avisa.
create or replace function aviso_fecha() returns trigger
language plpgsql security definer set search_path = public as $$
declare c cubos;
begin
  if coalesce(current_setting('cubo.auto', true), '') = '1' then return null; end if;
  select * into c from cubos where id = new.cubo_id;
  if c.cucampo or c.status not in ('open', 'confirmed') or new.day is not distinct from c.day or c.created_at > now() - interval '2 minutes' then return null; end if; -- recién creado ya avisó
  perform avisar(dest_cubo(c.id, activos(new.proposed_by)), 'cubo', '📅 ¿Podés el ' || dia_txt(new.day) || '?',
    nick_de(new.proposed_by) || case when c.day is null then ' suma otra fecha para votar' else ' lo propone en lugar del ' || dia_txt(c.day) end, '#cubo/' || c.id);
  return null;
exception when others then return null;
end $$;
drop trigger if exists cubo_dates_aviso on cubo_dates;
create trigger cubo_dates_aviso after insert on cubo_dates for each row execute function aviso_fecha();

create or replace function avisos_recordatorio() returns void
language plpgsql security definer set search_path = public as $$
declare c record; who uuid[]; hoy date := (now() at time zone 'America/Argentina/Buenos_Aires')::date;
begin
  perform avisos_cumples();
  for c in select x.*, v.name as sede from cubos x left join venues v on v.id = x.venue_id
    where x.status = 'confirmed' and x.day = hoy and x.cucampo_id is null loop
    select array_agg(member_id) into who from signups where cubo_id = c.id and member_id is not null;
    perform avisar(dest_cubo(c.id, coalesce(who, '{}')), 'recordatorio', coalesce('🎂 Hoy es el cucumple de ' || nicks_de(c.honor), '📅 Hoy hay cubo'),
      coalesce(nullif(concat_ws(' · ', nullif(c.start_time, ''), c.sede), ''), 'Hoy se juega'), '#cubo/' || c.id);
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

-- Un cucumple propuesto que no salió no cuenta como festejado.
create or replace function avisos_cumples() returns void
language plpgsql security definer set search_path = public as $$
declare hoy date := (now() at time zone 'America/Argentina/Buenos_Aires')::date; ids uuid[]; txt text;
begin
  select array_agg(m.id order by m.nick) into ids from cumples c join members m on m.id = c.member_id
    where m.status <> 'inactive' and cumple_en(c.dia, c.mes, extract(year from hoy)::int) = hoy;
  if ids is not null then
    perform avisar(ids, 'cumple', '🎂 ¡Feliz cumple!', 'De parte de todo el cubo', '#cubo');
    perform avisar(array(select x from unnest(activos()) x where x <> all(ids)), 'cumple',
      '🎂 Hoy ' || case when cardinality(ids) > 1 then 'cumplen ' else 'cumple ' end || nicks_de(ids), 'Mandale un saludo', '#cubo');
  end if;
  if extract(isodow from hoy) = 1 then
    select array_agg(id order by f, nick), string_agg(nick || ' (' || dia_txt(f) || ')', ', ' order by f, nick) into ids, txt from (
      select m.id, m.nick, f from cumples c join members m on m.id = c.member_id,
        lateral (select hoy + n as f from generate_series(7, 13) n where cumple_en(c.dia, c.mes, extract(year from hoy + n)::int) = hoy + n) d
      where m.status <> 'inactive' and not exists (select 1 from cubos k where m.id = any(k.honor) and k.status <> 'cancelled' and not k.is_test
        and not (k.status = 'propuesto' and k.day < hoy) and abs(coalesce(k.day, k.created_at::date) - f) <= 60)) x;
    if ids is not null then
      perform avisar(array(select x from unnest(activos()) x where x <> all(ids)), 'cumple', '🎂 ¿Armamos el cucumple?',
        case when cardinality(ids) > 1 then 'La semana que viene cumplen ' else 'La semana que viene cumple ' end || txt, '#cubo');
    end if;
  end if;
exception when others then null;
end $$;

-- ---------- Lo que ya estaba cargado ----------
-- Las fechas de otra semana propuestas adentro de un cubo que ya tiene día pasan a ser su propia propuesta, con los que dijeron
-- que podían ya anotados y las demás respuestas donde estaban. Una sola vez, sin avisos.
create or replace function separar_fechas() returns int
language plpgsql security definer set search_path = public as $$
declare d record; nuevo uuid; puede int; hechas int := 0;
begin
  perform set_config('cubo.auto', '1', true);
  for d in select f.id as fecha, f.day as dia, f.start_time as hora, coalesce(f.proposed_by, c.created_by) as por, c.collection, c.clock_mode, c.clock_minutes, c.format, c.pairing_mode, c.rounds from cubo_dates f join cubos c on c.id = f.cubo_id
    where c.status in ('open', 'confirmed') and c.day is not null and not c.is_test and not c.cucampo and c.cucampo_id is null
      and f.day >= (now() at time zone 'America/Argentina/Buenos_Aires')::date and abs(f.day - c.day) > 3 order by f.day loop
    select count(*) into puede from date_votes v join members m on m.id = v.member_id where v.date_id = d.fecha and v.answer = 'si' and m.status <> 'inactive';
    if puede = 0 or otro_ese_dia(null, d.dia) then continue; end if;
    insert into cubos (status, day, start_time, collection, clock_mode, clock_minutes, format, pairing_mode, rounds, created_by)
      values (case when puede >= 5 then 'open' else 'propuesto' end, d.dia, d.hora, d.collection, d.clock_mode, d.clock_minutes, d.format, d.pairing_mode, d.rounds, d.por) returning id into nuevo;
    update cubo_dates set cubo_id = nuevo where id = d.fecha;
    insert into signups (cubo_id, member_id, created_at) select nuevo, m.id, now() + row_number() over (order by m.id <> d.por, m.nick) * interval '1 millisecond'
      from date_votes v join members m on m.id = v.member_id where v.date_id = d.fecha and v.answer = 'si' and m.status <> 'inactive';
    hechas := hechas + 1;
  end loop;
  perform set_config('cubo.auto', '', true);
  return hechas;
end $$;
select separar_fechas();

revoke execute on function otro_ese_dia(uuid, date), limpiar_pruebas(), guard_cubo_insert(), guard_cubo_fields(), after_cubo_propuesto(), signup_arma(), guard_cubo_date(), guard_cubo_date_del(),
  aviso_cubo(), aviso_fecha(), avisos_recordatorio(), avisos_cumples(), separar_fechas() from public, anon, authenticated;
