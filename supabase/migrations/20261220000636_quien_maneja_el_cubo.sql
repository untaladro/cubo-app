-- Volver a armado, cancelar o reactivar un cubo: solo quien lo armó, el Admin del cubo o un moderador.
-- (Que el dueño avise que su casa no está disponible sigue devolviendo el cubo a armado solo.)

create or replace function is_boss(p_cubo uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select me() is not null and (
    exists (select 1 from cubos where id = p_cubo and created_by = me())
    or me() = coalesce(
      (select winner_id from cubos where status = 'closed' and winner_id is not null order by closed_at desc nulls last limit 1),
      (select id from members where lower(nick) = lower((select value #>> '{}' from settings where key = 'admin_nick'))))
    or exists (select 1 from settings, jsonb_array_elements_text(value) n, members m
               where key = 'mods' and m.id = me() and lower(n) = lower(m.nick)));
$$;
revoke execute on function is_boss(uuid) from public, anon, authenticated;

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
  if new.status is distinct from old.status and coalesce(current_setting('cubo.auto', true), '') <> '1'
     and (new.status = 'cancelled' or (new.status = 'open' and old.status in ('confirmed', 'playing', 'cancelled')))
     and not is_boss(new.id) then
    raise exception 'Solo quien armó el cubo, el Admin o un moderador pueden %',
      case when new.status = 'cancelled' then 'cancelarlo' when old.status = 'cancelled' then 'reactivarlo' else 'volverlo a armado' end;
  end if;
  return new;
end $$;

-- El aviso del dueño de la sede devuelve el cubo a armado sin pedir permiso.
create or replace function after_cubo_venue_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare v uuid := coalesce(old.venue_id, new.venue_id); cid uuid := coalesce(old.cubo_id, new.cubo_id);
begin
  if tg_op = 'DELETE' or new.state = 'unavailable' then
    perform set_config('cubo.auto', '1', true);
    update cubos set venue_id = null, status = case when status = 'confirmed' then 'open' else status end
      where id = cid and venue_id = v and status in ('open', 'confirmed');
    perform set_config('cubo.auto', '', true);
  end if;
  return null;
end $$;
revoke execute on function guard_cubo_fields(), after_cubo_venue_change() from public, anon, authenticated;
