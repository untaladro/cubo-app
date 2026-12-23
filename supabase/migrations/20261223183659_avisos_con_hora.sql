-- La hora del cubo es texto ('13:00') y to_char no la acepta: "Cubo confirmado" no salía nunca y el recordatorio de la
-- mañana del cubo iba a fallar. Mismas funciones, con la hora tal cual.
create or replace function aviso_cubo() returns trigger
language plpgsql security definer set search_path = public as $$
declare v text; t text; who uuid[];
begin
  if tg_op = 'INSERT' then
    perform avisar(dest_cubo(new.id, activos(new.created_by)), 'cubo', '🎲 Hay cubo propuesto',
      nick_de(new.created_by) || ' propuso un cubo: votá fecha y sede', '#cubo');
  elsif new.status = 'confirmed' and old.status is distinct from 'confirmed' then
    select name into v from venues where id = new.venue_id;
    t := concat_ws(' · ', case when new.day is not null then dia_txt(new.day) end, nullif(new.start_time, ''), v);
    perform avisar(dest_cubo(new.id, activos()), 'confirmado', '✅ Cubo confirmado', coalesce(nullif(t, ''), 'Ya está confirmado') || '. ¡Anotate!', '#cubo');
  elsif new.status = 'closed' and old.status is distinct from 'closed' and new.winner_id is not null then
    perform avisar(dest_cubo(new.id, activos()), 'ganador', '🏆 Ganó ' || nick_de(new.winner_id),
      concat_ws(' · ', 'Cubo del ' || dia_txt(coalesce(new.day, current_date)), new.players || ' jugadores'), '#historial/' || new.id);
    if exists (select 1 from expenses where cubo_id = new.id) then
      select array_agg(member_id) into who from signups where cubo_id = new.id and member_id is not null;
      perform avisar(dest_cubo(new.id, coalesce(who, '{}')), 'plata', '💸 Cuentas del cubo', 'Fijate en Gastos si debés o te deben', '#historial/' || new.id);
    end if;
  end if;
  return null;
exception when others then return null;
end $$;

create or replace function avisos_recordatorio() returns void
language plpgsql security definer set search_path = public as $$
declare c record; who uuid[];
begin
  for c in select x.*, v.name as sede from cubos x left join venues v on v.id = x.venue_id
    where x.status = 'confirmed' and x.day = (now() at time zone 'America/Argentina/Buenos_Aires')::date loop
    select array_agg(member_id) into who from signups where cubo_id = c.id and member_id is not null;
    perform avisar(dest_cubo(c.id, coalesce(who, '{}')), 'recordatorio', '📅 Hoy hay cubo',
      coalesce(nullif(concat_ws(' · ', nullif(c.start_time, ''), c.sede), ''), 'Hoy se juega'), '#cubo');
  end loop;
end $$;
