-- Fechas y sedes a prueba de balas: se pueden quitar, no quedan elegidas si desaparecen,
-- no se proponen fechas pasadas ni repetidas, y un solo cubo activo a la vez.

-- Quién propuso cada fecha (para poder quitarla). Las viejas quedan sin dueño: las quita el creador, el Admin o un mod.
alter table cubo_dates add column if not exists proposed_by uuid references members on delete set null default me();

-- Un solo cubo activo (en armado, confirmado o en juego) a la vez: evita que dos lo propongan al mismo tiempo.
create unique index if not exists un_cubo_activo on cubos ((true)) where status in ('open', 'confirmed', 'playing');

-- ---------- Fechas ----------
create or replace function guard_cubo_date() returns trigger
language plpgsql security definer set search_path = public as $$
declare st text;
begin
  select status into st from cubos where id = new.cubo_id;
  if st in ('closed', 'cancelled') then raise exception 'Ese cubo ya terminó'; end if;
  if new.day < (now() at time zone 'America/Argentina/Buenos_Aires')::date then raise exception 'Esa fecha ya pasó'; end if;
  if exists (select 1 from cubo_dates where cubo_id = new.cubo_id and day = new.day and id <> new.id) then
    raise exception 'Esa fecha ya está propuesta'; end if;
  return new;
end $$;
drop trigger if exists cubo_dates_guard on cubo_dates;
create trigger cubo_dates_guard before insert or update of day on cubo_dates for each row execute function guard_cubo_date();

-- Quitar la fecha elegida de un cubo confirmado no se puede (primero hay que volver a armado).
create or replace function guard_cubo_date_del() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from cubos where id = old.cubo_id and day = old.day and status in ('confirmed', 'playing')) then
    raise exception 'Es la fecha del cubo confirmado: para cambiarla, volvé a armado'; end if;
  return old;
end $$;
drop trigger if exists cubo_dates_del on cubo_dates;
create trigger cubo_dates_del before delete on cubo_dates for each row execute function guard_cubo_date_del();

-- Si se quita la fecha que estaba elegida, el cubo vuelve a votación.
create or replace function after_cubo_date_del() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update cubos set day = null where id = old.cubo_id and day = old.day and status = 'open';
  return null;
end $$;
drop trigger if exists cubo_dates_gone on cubo_dates;
create trigger cubo_dates_gone after delete on cubo_dates for each row execute function after_cubo_date_del();

-- ---------- Sedes ----------
create or replace function guard_cubo_venue_del() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from cubos where id = old.cubo_id and venue_id = old.venue_id and status in ('confirmed', 'playing')) then
    raise exception 'Es la sede del cubo confirmado: para cambiarla, volvé a armado'; end if;
  return old;
end $$;
drop trigger if exists cubo_venues_del on cubo_venues;
create trigger cubo_venues_del before delete on cubo_venues for each row execute function guard_cubo_venue_del();

-- Si la sede elegida se quita o el dueño avisa que no está disponible, deja de estar elegida
-- (y si el cubo estaba confirmado, vuelve a armado: sin sede no hay cubo).
create or replace function after_cubo_venue_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare v uuid := coalesce(old.venue_id, new.venue_id); cid uuid := coalesce(old.cubo_id, new.cubo_id);
begin
  if tg_op = 'DELETE' or new.state = 'unavailable' then
    update cubos set venue_id = null, status = case when status = 'confirmed' then 'open' else status end
      where id = cid and venue_id = v and status in ('open', 'confirmed');
  end if;
  return null;
end $$;
drop trigger if exists cubo_venues_change on cubo_venues;
create trigger cubo_venues_change after delete or update of state on cubo_venues for each row execute function after_cubo_venue_change();

-- ---------- El cubo ----------
create or replace function guard_cubo_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.day is distinct from old.day and new.day is not null and new.status = 'open'
     and not exists (select 1 from cubo_dates where cubo_id = new.id and day = new.day) then
    raise exception 'Esa fecha no está entre las propuestas'; end if;
  if new.venue_id is distinct from old.venue_id and new.venue_id is not null
     and not exists (select 1 from cubo_venues where cubo_id = new.id and venue_id = new.venue_id and state = 'available') then
    raise exception 'Esa sede no está confirmada como disponible'; end if;
  if new.status = 'confirmed' and old.status = 'open' and (new.day is null or new.venue_id is null) then
    raise exception 'Para confirmar el cubo hace falta fecha y sede'; end if;
  return new;
end $$;
drop trigger if exists cubos_fields on cubos;
create trigger cubos_fields before update on cubos for each row execute function guard_cubo_fields();

-- Al cerrar el cubo se borran las fechas que no se eligieron (y sus votos): queda solo la que se jugó.
create or replace function after_cubo_closed() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'closed' and old.status <> 'closed' then
    delete from cubo_dates where cubo_id = new.id and day is distinct from new.day;
  end if;
  return null;
end $$;
drop trigger if exists cubos_closed on cubos;
create trigger cubos_closed after update of status on cubos for each row execute function after_cubo_closed();

revoke execute on function guard_cubo_date(), guard_cubo_date_del(), after_cubo_date_del(), guard_cubo_venue_del(),
  after_cubo_venue_change(), guard_cubo_fields(), after_cubo_closed() from public, anon, authenticated;
