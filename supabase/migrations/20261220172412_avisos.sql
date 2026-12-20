-- Avisos en el celu (Web Push).
-- Cuando pasa algo (cubo propuesto, pairings, firma pendiente...) se encola un aviso por persona en "avisos"
-- y se despierta la función "avisos", que los manda a los celulares suscriptos (push_subs).
-- Cada uno elige qué avisos recibe y su horario de silencio (aviso_prefs). Ningún fallo de avisos frena la app.

-- ---------- tablas ----------
create table if not exists push_subs (
  endpoint text primary key,
  member_id uuid not null references members on delete cascade,
  p256dh text not null, auth text not null, ua text,
  created_at timestamptz not null default now()
);
alter table push_subs enable row level security;
drop policy if exists push_subs_own on push_subs;
create policy push_subs_own on push_subs for select to authenticated using (member_id = me());

create table if not exists aviso_prefs (
  member_id uuid primary key references members on delete cascade default me(),
  off text[] not null default '{}',
  quiet_from int not null default 0 check (quiet_from between 0 and 23),
  quiet_to int not null default 9 check (quiet_to between 0 and 23)
);
alter table aviso_prefs enable row level security;
drop policy if exists aviso_prefs_own on aviso_prefs;
create policy aviso_prefs_own on aviso_prefs for all to authenticated using (member_id = me()) with check (member_id = me());

create table if not exists avisos (
  id bigserial primary key,
  member_id uuid not null references members on delete cascade,
  kind text not null, title text not null, body text, url text,
  created_at timestamptz not null default now(), sent_at timestamptz
);
create index if not exists avisos_pend on avisos (created_at) where sent_at is null;
alter table avisos enable row level security; -- sin políticas: solo las funciones

-- ---------- suscribirse desde el celu ----------
create or replace function push_sub(p_endpoint text, p_p256dh text, p_auth text, p_ua text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if me() is null then raise exception 'Entrá primero'; end if;
  insert into push_subs (endpoint, member_id, p256dh, auth, ua) values (p_endpoint, me(), p_p256dh, p_auth, left(p_ua, 200))
  on conflict (endpoint) do update set member_id = me(), p256dh = excluded.p256dh, auth = excluded.auth, ua = excluded.ua;
end $$;
create or replace function push_unsub(p_endpoint text) returns void
language sql security definer set search_path = public as $$
  delete from push_subs where endpoint = p_endpoint and member_id = me()
$$;

-- ---------- encolar y despachar ----------
create or replace function avisos_despachar() returns void
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_net') then
    perform net.http_post(url := 'https://adezgrzimwbwcecuekkt.supabase.co/functions/v1/avisos',
      body := '{}'::jsonb, headers := '{"Content-Type": "application/json"}'::jsonb);
  end if;
exception when others then null;
end $$;

-- Encola para quienes estén activos y tengan algún celu suscripto.
create or replace function avisar(p_to uuid[], p_kind text, p_title text, p_body text, p_url text) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into avisos (member_id, kind, title, body, url)
    select m.id, p_kind, p_title, p_body, p_url from members m
    where m.id = any(p_to) and m.status = 'active' and exists (select 1 from push_subs s where s.member_id = m.id);
  if found then perform avisos_despachar(); end if;
exception when others then null;
end $$;

create or replace function activos(p_menos uuid default null) returns uuid[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(id), '{}') from members where status = 'active' and id is distinct from p_menos
$$;
-- Un cubo de prueba solo le avisa a quien lo creó (para probar sin molestar a nadie).
create or replace function dest_cubo(p_cubo uuid, p_ids uuid[]) returns uuid[]
language sql stable security definer set search_path = public as $$
  select case when c.is_test then array(select x from unnest(p_ids) x where x = c.created_by) else p_ids end from cubos c where c.id = p_cubo
$$;
create or replace function dia_txt(d date) returns text language sql immutable as $$
  select (array['dom','lun','mar','mié','jue','vie','sáb'])[extract(dow from d)::int + 1] || ' ' || extract(day from d) || '/' || extract(month from d)
$$;
create or replace function nick_de(p uuid) returns text language sql stable security definer set search_path = public as $$
  select coalesce((select nick from members where id = p), 'Alguien')
$$;

-- La llama la función "avisos": toma los pendientes (fuera del horario de silencio de cada uno) y los marca enviados.
create or replace function avisos_tomar() returns setof avisos
language plpgsql security definer set search_path = public as $$
declare h int := extract(hour from now() at time zone 'America/Argentina/Buenos_Aires');
begin
  delete from avisos where sent_at < now() - interval '7 days';
  update avisos a set sent_at = now() where a.sent_at is null and (a.created_at < now() - interval '24 hours'
    or (a.kind <> 'prueba' and exists (select 1 from aviso_prefs p where p.member_id = a.member_id and a.kind = any(p.off))));
  return query update avisos a set sent_at = now() where a.id in (
    select x.id from avisos x left join aviso_prefs p on p.member_id = x.member_id
    where x.sent_at is null and (x.kind = 'prueba' or not (
      case when coalesce(p.quiet_from, 0) = coalesce(p.quiet_to, 9) then false
           when coalesce(p.quiet_from, 0) < coalesce(p.quiet_to, 9) then h >= coalesce(p.quiet_from, 0) and h < coalesce(p.quiet_to, 9)
           else h >= coalesce(p.quiet_from, 0) or h < coalesce(p.quiet_to, 9) end))
    for update of x skip locked) returning a.*;
end $$;

-- ---------- eventos ----------
create or replace function aviso_cubo() returns trigger
language plpgsql security definer set search_path = public as $$
declare v text; t text; who uuid[];
begin
  if tg_op = 'INSERT' then
    perform avisar(dest_cubo(new.id, activos(new.created_by)), 'cubo', '🎲 Hay cubo propuesto',
      nick_de(new.created_by) || ' propuso un cubo: votá fecha y sede', '#cubo');
  elsif new.status = 'confirmed' and old.status is distinct from 'confirmed' then
    select name into v from venues where id = new.venue_id;
    t := concat_ws(' · ', case when new.day is not null then dia_txt(new.day) end, to_char(new.start_time, 'HH24:MI'), v);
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
drop trigger if exists aviso_cubo on cubos;
create trigger aviso_cubo after insert or update of status on cubos for each row execute function aviso_cubo();

create or replace function aviso_partida() returns trigger
language plpgsql security definer set search_path = public as $$
declare lbl text; rep uuid; quien uuid;
begin
  if new.is_free or new.cubo_id is null then return null; end if;
  if tg_op = 'INSERT' then
    lbl := case when new.is_final then 'Final' when new.kind = 'bajar' then 'Bajar ganador' else 'Ronda ' || new.round end;
    if new.p2 is null then
      perform avisar(dest_cubo(new.cubo_id, array[new.p1]), 'pairing', '⚔ ' || lbl, 'Pasás directo (bye)', '#torneo');
    else
      perform avisar(dest_cubo(new.cubo_id, array[new.p1]), 'pairing', '⚔ ' || lbl, 'Jugás contra ' || nick_de(new.p2), '#partida/' || new.id);
      perform avisar(dest_cubo(new.cubo_id, array[new.p2]), 'pairing', '⚔ ' || lbl, 'Jugás contra ' || nick_de(new.p1), '#partida/' || new.id);
    end if;
  elsif old.g1 is null and new.g1 is not null and new.p2 is not null then
    rep := new.reported_by;
    for quien in select x from unnest(array[new.p1, new.p2]) x where x is distinct from rep loop
      if (quien = new.p1 and not coalesce(new.p1_ok, false)) or (quien = new.p2 and not coalesce(new.p2_ok, false)) then
        perform avisar(dest_cubo(new.cubo_id, array[quien]), 'firma', '✍ Falta tu firma',
          nick_de(coalesce(rep, case when quien = new.p1 then new.p2 else new.p1 end)) || ' cargó ' || new.g1 || '-' || new.g2 || ': confirmalo', '#torneo');
      end if;
    end loop;
  end if;
  return null;
exception when others then return null;
end $$;
drop trigger if exists aviso_partida on matches;
create trigger aviso_partida after insert or update of g1 on matches for each row execute function aviso_partida();

create or replace function aviso_pago() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform avisar(dest_cubo(new.cubo_id, array(select x from unnest(array[new.from_id, new.to_id]) x where x is distinct from new.created_by)), 'plata',
    '💸 Pago anotado', nick_de(new.from_id) || ' le pasó $' || to_char(new.amount, 'FM999G999G999') || ' a ' || nick_de(new.to_id), '#cubo');
  return null;
exception when others then return null;
end $$;
drop trigger if exists aviso_pago on settlements;
create trigger aviso_pago after insert on settlements for each row execute function aviso_pago();

create or replace function aviso_alta() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'pending' and (tg_op = 'INSERT' or old.status is distinct from 'pending') then
    perform avisar(activos(), 'aprobar', '👋 ' || new.nick || ' quiere entrar', 'Si lo conocés, aprobalo en Gente', '#gente');
  end if;
  return null;
exception when others then return null;
end $$;
drop trigger if exists aviso_alta on members;
create trigger aviso_alta after insert or update of status on members for each row execute function aviso_alta();

create or replace function aviso_copa() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform avisar(activos(new.proposed_by), 'copa', '🏆 Nombre de la Copa ' || new.year, nick_de(new.proposed_by) || ' propuso ' || new.name || ': votá', '#copa');
  return null;
exception when others then return null;
end $$;
drop trigger if exists aviso_copa on season_names;
create trigger aviso_copa after insert on season_names for each row execute function aviso_copa();

-- Invitación a partida libre (las libres no pasan por la base; el celu avisa con esto). Una por minuto por rival.
create or replace function avisar_libre(p_to uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_active() or p_to = me() then return; end if;
  if exists (select 1 from avisos where member_id = p_to and kind = 'libre' and created_at > now() - interval '1 minute') then return; end if;
  perform avisar(array[p_to], 'libre', '⚔ Partida libre', nick_de(me()) || ' te armó una partida libre', '#torneo');
end $$;

-- Botón "Probar" de Ajustes: llega aunque sea horario de silencio.
create or replace function avisar_prueba() returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if me() is null then return false; end if;
  if not exists (select 1 from push_subs where member_id = me()) then return false; end if;
  insert into avisos (member_id, kind, title, body, url) values (me(), 'prueba', '🔔 Prueba', 'Los avisos andan en este celu', '#cfg');
  perform avisos_despachar();
  return true;
end $$;

-- Recordatorio a la mañana del día del cubo, para los anotados.
create or replace function avisos_recordatorio() returns void
language plpgsql security definer set search_path = public as $$
declare c record; who uuid[];
begin
  for c in select x.*, v.name as sede from cubos x left join venues v on v.id = x.venue_id
    where x.status = 'confirmed' and x.day = (now() at time zone 'America/Argentina/Buenos_Aires')::date loop
    select array_agg(member_id) into who from signups where cubo_id = c.id and member_id is not null;
    perform avisar(dest_cubo(c.id, coalesce(who, '{}')), 'recordatorio', '📅 Hoy hay cubo',
      coalesce(nullif(concat_ws(' · ', to_char(c.start_time, 'HH24:MI'), c.sede), ''), 'Hoy se juega'), '#cubo');
  end loop;
end $$;

-- ---------- permisos ----------
revoke execute on function avisos_despachar(), avisar(uuid[], text, text, text, text), activos(uuid), dest_cubo(uuid, uuid[]),
  nick_de(uuid), avisos_tomar(), avisos_recordatorio(), aviso_cubo(), aviso_partida(), aviso_pago(), aviso_alta(), aviso_copa()
  from public, anon, authenticated;
grant execute on function avisos_tomar() to service_role;
revoke execute on function push_sub(text, text, text, text), push_unsub(text), avisar_libre(uuid), avisar_prueba() from public, anon;
grant execute on function push_sub(text, text, text, text), push_unsub(text), avisar_libre(uuid), avisar_prueba() to authenticated;
grant select, insert, update, delete on aviso_prefs to authenticated;
grant select on push_subs to authenticated;

-- ---------- envío y tareas programadas (solo donde estén las extensiones) ----------
do $$ begin
  if exists (select 1 from pg_available_extensions where name = 'pg_net') then create extension if not exists pg_net; end if;
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.unschedule(jobid) from cron.job where jobname in ('avisos-pendientes', 'avisos-recordatorio');
    -- Cada 5 minutos: manda lo que quedó esperando (por ejemplo, el horario de silencio).
    perform cron.schedule('avisos-pendientes', '*/5 * * * *', 'select avisos_despachar() where exists (select 1 from avisos where sent_at is null)');
    -- 9:00 de Argentina (12:00 UTC): recordatorio del día del cubo.
    perform cron.schedule('avisos-recordatorio', '0 12 * * *', 'select avisos_recordatorio()');
  end if;
end $$;
