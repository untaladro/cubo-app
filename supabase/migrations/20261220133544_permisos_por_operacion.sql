-- Permisos por operación (revisión de seguridad).
-- Antes: casi todas las tablas tenían "active_all" (cualquier activo podía insertar, editar y BORRAR todo).
-- Ahora: leer sigue abierto a los activos; lo delicado (ajustes, copa, borrar cubos/drafts/partidas,
-- editar a otros, gastos y pagos ajenos) queda para quien corresponde o para funciones que lo validan.

-- is_boss se usa en políticas: tiene que poder evaluarse como el usuario (solo devuelve sí/no).
grant execute on function is_boss(uuid) to authenticated;

-- ---------- ajustes y temporadas ----------
drop policy if exists active_all on settings;
create policy settings_read on settings for select to authenticated using (is_active());
create policy settings_write on settings for insert to authenticated with check (is_active() and (key = 'theme' or is_boss(null)));
create policy settings_update on settings for update to authenticated using (is_active() and (key = 'theme' or is_boss(null))) with check (key = 'theme' or is_boss(null));
create policy settings_delete on settings for delete to authenticated using (is_boss(null));

drop policy if exists active_all on seasons;
create policy seasons_read on seasons for select to authenticated using (is_active());
create policy seasons_write on seasons for all to authenticated using (is_boss(null)) with check (is_boss(null));

drop policy if exists active_all on hist_results;
create policy hist_read on hist_results for select to authenticated using (is_active());
create policy hist_write on hist_results for all to authenticated using (is_boss(null)) with check (is_boss(null));

-- ---------- cubos ----------
drop policy if exists active_all on cubos;
create policy cubos_read on cubos for select to authenticated using (is_active());
create policy cubos_insert on cubos for insert to authenticated with check (is_active());
create policy cubos_update on cubos for update to authenticated using (is_active()) with check (is_active());
-- Borrar: el jefe, o quien lo acaba de crear (la app lo deshace si falla el alta).
create policy cubos_delete on cubos for delete to authenticated
  using (is_boss(id) or (created_by = me() and status = 'open' and created_at > now() - interval '10 minutes'));

-- Un cubo nace siempre "en armado", sin ganador ni cierre, y a nombre de quien lo crea.
create or replace function guard_cubo_insert() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if coalesce(current_setting('cubo.auto', true), '') = '1' then return new; end if;
  new.status := 'open'; new.winner_id := null; new.finalist_id := null; new.closed_at := null;
  new.players := null; new.category := null; new.created_by := me(); new.created_at := now();
  return new;
end $$;
drop trigger if exists cubos_insert on cubos;
create trigger cubos_insert before insert on cubos for each row execute function guard_cubo_insert();

-- Borrar un cubo: no si tiene gastos (la plata de otros no se pierde). Las cascadas pasan por cubo.auto.
create or replace function delete_cubo(p_cubo uuid) returns void
language plpgsql security definer set search_path = public as $$
declare c cubos;
begin
  select * into c from cubos where id = p_cubo;
  if c.id is null then raise exception 'No existe ese cubo'; end if;
  if not is_boss(p_cubo) then raise exception 'Solo quien armó el cubo, el Admin o un moderador pueden borrarlo'; end if;
  if not c.is_test and c.status <> 'cancelled' then raise exception 'Un cubo real primero se cancela; después se puede borrar'; end if;
  if not c.is_test and exists (select 1 from expenses where cubo_id = p_cubo) then
    raise exception 'Tiene gastos cargados: dejalo cancelado para que no se pierdan las deudas (o borrá los gastos primero)';
  end if;
  perform set_config('cubo.auto', '1', true);
  delete from cubos where id = p_cubo;
  perform set_config('cubo.auto', '', true);
end $$;
revoke execute on function delete_cubo(uuid) from public, anon;
grant execute on function delete_cubo(uuid) to authenticated;

-- ---------- drafts y partidas ----------
drop policy if exists active_all on drafts;
create policy drafts_read on drafts for select to authenticated using (is_active());
create policy drafts_insert on drafts for insert to authenticated with check (is_active());
create policy drafts_update on drafts for update to authenticated using (is_active()) with check (is_active());
create policy drafts_delete on drafts for delete to authenticated using (is_boss(cubo_id));

-- Partidas: las libres siguen su regla; las de torneo solo las borra el jefe (o reset_cubo / delete_cubo).
create or replace function public.guard_match_del() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if coalesce(current_setting('cubo.auto', true), '') = '1' then return old; end if;
  if old.is_free then
    if old.g1 is null then
      if not coalesce(me() = any (array[old.p1, old.p2, old.created_by]), false) and not is_boss(null) then
        raise exception 'La descartan sus jugadores, quien la creó o un mod';
      end if;
    elsif not coalesce(me() = old.created_by, false) and not is_boss(null) then
      raise exception 'Una partida libre ya jugada la borra quien la creó o un mod';
    end if;
  elsif not is_boss(old.cubo_id) then
    raise exception 'Las partidas del torneo solo las borra quien armó el cubo, el Admin o un mod';
  end if;
  return old;
end $$;

create or replace function reset_cubo(p_cubo uuid) returns text
language plpgsql security definer set search_path = public as $$
declare c cubos;
begin
  select * into c from cubos where id = p_cubo;
  if c.id is null then raise exception 'No existe ese cubo'; end if;
  if c.status <> 'playing' then raise exception 'Ese cubo no está en juego'; end if;
  if not is_boss(p_cubo) then raise exception 'Solo quien armó el cubo, el Admin o un moderador pueden deshacer el arranque'; end if;
  perform set_config('cubo.auto', '1', true);
  delete from matches where cubo_id = p_cubo;
  delete from drafts where cubo_id = p_cubo;
  update cubos set status = case when not is_test and day is not null and venue_id is not null then 'confirmed' else 'open' end where id = p_cubo returning * into c;
  perform set_config('cubo.auto', '', true);
  return c.status;
end $$;

-- ---------- gastos y pagos ----------
drop policy if exists active_all on expenses;
create policy expenses_read on expenses for select to authenticated using (is_active());
create policy expenses_insert on expenses for insert to authenticated with check (is_active());
create policy expenses_change on expenses for update to authenticated
  using (is_active() and (created_by = me() or payer_id = me() or is_boss(cubo_id))) with check (is_active());
create policy expenses_delete on expenses for delete to authenticated
  using (is_active() and (created_by = me() or payer_id = me() or is_boss(cubo_id)));

drop policy if exists active_all on settlements;
create policy settle_read on settlements for select to authenticated using (is_active());
create policy settle_insert on settlements for insert to authenticated with check (is_active());
-- Deshacer un pago: los dos involucrados, quien lo anotó o el jefe.
create policy settle_delete on settlements for delete to authenticated
  using (is_active() and (me() in (from_id, to_id, created_by) or is_boss(cubo_id)));

-- ---------- miembros ----------
-- Los datos (alias de cobro incluido) solo los ven los activos; cada uno ve su propia fila.
drop policy if exists members_read on members;
create policy members_read on members for select to authenticated using (is_active() or user_id = auth.uid());

create or replace function guard_member_update() returns trigger language plpgsql security definer set search_path = public as $$
declare mine boolean := old.user_id is not null and old.user_id = auth.uid(); boss boolean := is_boss(null);
begin
  if coalesce(current_setting('cubo.claim', true), '') = '1' then return new; end if;
  if new.user_id is distinct from old.user_id or new.nick is distinct from old.nick or new.self_made is distinct from old.self_made
     or new.created_at is distinct from old.created_at then
    raise exception 'El apodo y la cuenta no se cambian desde acá';
  end if;
  if new.status is distinct from old.status then
    if not is_active() then raise exception 'Solo un miembro activo puede aprobar'; end if;
    if not (old.status = 'pending' and new.status = 'active') and not boss then
      raise exception 'Solo el Admin o un moderador cambian el estado de un miembro';
    end if;
    if new.status = 'active' then new.approved_by := me(); end if;
  elsif new.approved_by is distinct from old.approved_by then
    raise exception 'No se puede cambiar quién aprobó';
  end if;
  if new.pay_alias is distinct from old.pay_alias and not mine and not boss then
    raise exception 'El alias de cobro lo cambia cada uno';
  end if;
  if (new.avatar is distinct from old.avatar or new.avatar_url is distinct from old.avatar_url)
     and not mine and old.user_id is not null and not boss then
    raise exception 'El cubero lo cambia cada uno (o un mod)';
  end if;
  if new.avatar_url is not null and new.avatar_url is distinct from old.avatar_url
     and new.avatar_url not like 'https://%/storage/v1/object/public/avatars/%' then
    raise exception 'La imagen tiene que estar subida a la app';
  end if;
  return new;
end $$;
drop trigger if exists members_status on members;
drop trigger if exists members_update on members;
create trigger members_update before update on members for each row execute function guard_member_update();

-- ---------- fotos ----------
create or replace function guard_photo_url() returns trigger language plpgsql as $$
begin
  if new.url not like 'https://%/storage/v1/object/public/fotos/%' then raise exception 'La foto tiene que estar subida a la app'; end if;
  return new;
end $$;
drop trigger if exists cubo_photos_url on cubo_photos;
create trigger cubo_photos_url before insert or update on cubo_photos for each row execute function guard_photo_url();

update storage.buckets set file_size_limit = 6291456, allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif']
  where id in ('avatars', 'fotos');
drop policy if exists avatars_update on storage.objects;
create policy avatars_update on storage.objects for update to authenticated using (bucket_id = 'avatars' and owner = auth.uid());
drop policy if exists fotos_delete on storage.objects;
create policy fotos_delete on storage.objects for delete to authenticated using (bucket_id = 'fotos' and owner = auth.uid());

-- ---------- PIN: tope de intentos ----------
create table if not exists pin_tries (member_id uuid not null references members on delete cascade, at timestamptz not null default now());
create index if not exists pin_tries_idx on pin_tries (member_id, at);
alter table pin_tries enable row level security; -- sin políticas: solo la función la toca

-- Firma con PIN del rival: 5 errores en 15 minutos bloquean esa cuenta un rato.
-- Un PIN mal devuelve null (sin error) para que el intento quede anotado.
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
    if (select count(*) from pin_tries where member_id = target and at > now() - interval '15 minutes') >= 5 then
      raise exception 'Demasiados PIN errados: esperá 15 minutos o que firme en su celu';
    end if;
    select u.encrypted_password into hash from auth.users u join members x on x.user_id = u.id where x.id = target;
    ok := hash is not null and crypt(p_pass, hash) = hash;
    if not ok then insert into pin_tries (member_id) values (target); return null; end if;
    delete from pin_tries where member_id = target;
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
