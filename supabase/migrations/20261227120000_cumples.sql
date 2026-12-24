-- Cumpleaños y cucumple.
-- "cumples" guarda solo día y mes (sin año), aparte de "members": esa la puede leer cualquiera que entre, aunque no esté aprobado.
-- "cubos.honor" es a quién se festeja en ese cubo (el cucumple). Vacío = un cubo común.
create table if not exists cumples (
  member_id uuid primary key references members on delete cascade default me(),
  dia int not null, mes int not null check (mes between 1 and 12),
  check (dia between 1 and (array[31,29,31,30,31,30,31,31,30,31,30,31])[mes])
);
alter table cumples enable row level security;
-- Los ven los activos. Cada uno carga el suyo; el Admin y los mods, el de cualquiera (también de quien todavía no entró).
drop policy if exists cumples_read on cumples;
create policy cumples_read on cumples for select to authenticated using (is_active());
drop policy if exists cumples_add on cumples;
create policy cumples_add on cumples for insert to authenticated with check (is_active() and (member_id = me() or is_boss(null)));
drop policy if exists cumples_upd on cumples;
create policy cumples_upd on cumples for update to authenticated using (is_active() and (member_id = me() or is_boss(null))) with check (member_id = me() or is_boss(null));
drop policy if exists cumples_del on cumples;
create policy cumples_del on cumples for delete to authenticated using (is_active() and (member_id = me() or is_boss(null)));

alter table cubos add column if not exists honor uuid[] not null default '{}';

-- El día que cae ese año. El 29/2, en los años que no lo tienen, se festeja el 28 (igual que en js/logic.js).
create or replace function cumple_en(p_dia int, p_mes int, p_anio int) returns date language sql immutable as $$
  select least(make_date(p_anio, p_mes, 1) + p_dia - 1, (make_date(p_anio, p_mes, 1) + interval '1 month - 1 day')::date)
$$;
-- 'Ana', 'Ana y Beto', 'Ana, Beto y Caro'
create or replace function nicks_de(p uuid[]) returns text language sql stable security definer set search_path = public as $$
  select case when count(*) < 2 then max(nick) else string_agg(nick, ', ' order by n) filter (where n < c) || ' y ' || max(nick) filter (where n = c) end
  from (select m.nick, row_number() over (order by o) as n, count(*) over () as c from unnest(p) with ordinality u(id, o) join members m on m.id = u.id) x
$$;

-- El día del cumple: a quien cumple y a los demás. Y los lunes, los que cumplen la semana que viene y todavía no tienen cucumple.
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
        and abs(coalesce(k.day, k.created_at::date) - f) <= 60)) x;
    if ids is not null then
      perform avisar(array(select x from unnest(activos()) x where x <> all(ids)), 'cumple', '🎂 ¿Armamos el cucumple?',
        case when cardinality(ids) > 1 then 'La semana que viene cumplen ' else 'La semana que viene cumple ' end || txt, '#cubo');
    end if;
  end if;
exception when others then null;
end $$;

-- Los avisos del cubo dicen que es un cucumple y de quién.
create or replace function aviso_cubo() returns trigger
language plpgsql security definer set search_path = public as $$
declare v text; t text; who uuid[]; de text := nicks_de(new.honor);
begin
  if tg_op = 'INSERT' then
    perform avisar(dest_cubo(new.id, activos(new.created_by)), 'cubo', coalesce('🎂 Cucumple de ' || de, '🎲 Hay cubo propuesto'),
      nick_de(new.created_by) || case when de is null then ' propuso un cubo' else ' lo propuso' end || ': votá fecha y sede', '#cubo');
  elsif new.status = 'confirmed' and old.status is distinct from 'confirmed' then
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

-- La misma tarea de las 9 de la mañana: cumpleaños y recordatorio del cubo.
create or replace function avisos_recordatorio() returns void
language plpgsql security definer set search_path = public as $$
declare c record; who uuid[];
begin
  perform avisos_cumples();
  for c in select x.*, v.name as sede from cubos x left join venues v on v.id = x.venue_id
    where x.status = 'confirmed' and x.day = (now() at time zone 'America/Argentina/Buenos_Aires')::date loop
    select array_agg(member_id) into who from signups where cubo_id = c.id and member_id is not null;
    perform avisar(dest_cubo(c.id, coalesce(who, '{}')), 'recordatorio', coalesce('🎂 Hoy es el cucumple de ' || nicks_de(c.honor), '📅 Hoy hay cubo'),
      coalesce(nullif(concat_ws(' · ', nullif(c.start_time, ''), c.sede), ''), 'Hoy se juega'), '#cubo');
  end loop;
end $$;
revoke execute on function nicks_de(uuid[]), avisos_cumples(), avisos_recordatorio(), aviso_cubo() from public, anon, authenticated;
