-- Ingreso con PIN verificado en el servidor (función "entrar"), con bloqueo tras 5 errores en 15 minutos.
-- El PIN se guarda cifrado (bcrypt) en member_pins, que nadie puede leer desde la app.
-- Las contraseñas de Supabase pasan a ser aleatorias: probar PINs directo contra Supabase ya no sirve.
create extension if not exists pgcrypto with schema extensions;

create table if not exists member_pins (
  user_id uuid primary key references auth.users on delete cascade,
  hash text,            -- crypt(pin)
  legacy text           -- contraseña vieja ("cubo-PIN-apodo") cifrada, hasta que la persona vuelva a entrar
);
alter table member_pins enable row level security;
revoke all on member_pins from public, anon, authenticated;

-- Intentos fallidos también por apodo sin dueño (para bloquear igual).
alter table pin_tries add column if not exists nick text;
alter table pin_tries alter column member_id drop not null;

-- ¿Este PIN es el de esta cuenta? (no cuenta intentos; eso lo hacen quienes la llaman)
create or replace function pin_ok(p_user uuid, p_pin text) returns boolean
language plpgsql stable security definer set search_path = public, extensions, auth as $$
declare r member_pins; u auth.users; slug text;
begin
  select * into u from auth.users where id = p_user;
  if u.id is null or p_pin !~ '^[0-9]{4}$' then return false; end if;
  slug := split_part(u.email, '@', 1);
  select * into r from member_pins where user_id = p_user;
  if r.hash is not null then return crypt(p_pin, r.hash) = r.hash; end if;
  if r.legacy is not null then return crypt('cubo-' || p_pin || '-' || slug, r.legacy) = r.legacy; end if;
  return u.encrypted_password is not null and crypt('cubo-' || p_pin || '-' || slug, u.encrypted_password) = u.encrypted_password;
end $$;

create or replace function pin_save(p_user uuid, p_pin text) returns void
language sql security definer set search_path = public, extensions as $$
  insert into member_pins (user_id, hash, legacy) values (p_user, crypt(p_pin, gen_salt('bf')), null)
  on conflict (user_id) do update set hash = excluded.hash, legacy = null
$$;

-- La llama solo la función "entrar" (con la clave de servicio).
-- Devuelve {res: ok|mal|bloqueado|nuevo, user_id, email}.
create or replace function pin_login(p_nick text, p_pin text, p_email text) returns jsonb
language plpgsql security definer set search_path = public, extensions, auth as $$
declare m members; uid uuid; n text := lower(trim(p_nick)); fails int;
begin
  select * into m from members where lower(nick) = n;
  select count(*) into fails from pin_tries
    where at > now() - interval '15 minutes' and (member_id = m.id or lower(nick) = n);
  if fails >= 5 then return jsonb_build_object('res', 'bloqueado'); end if;
  uid := m.user_id;
  if uid is null then select id into uid from auth.users where lower(email) = lower(p_email); end if;
  if uid is null then return jsonb_build_object('res', 'nuevo'); end if;
  if not pin_ok(uid, p_pin) then
    insert into pin_tries (member_id, nick) values (m.id, n);
    return jsonb_build_object('res', 'mal', 'quedan', 4 - fails);
  end if;
  delete from pin_tries where member_id = m.id or lower(nick) = n;
  perform pin_save(uid, p_pin);
  return jsonb_build_object('res', 'ok', 'user_id', uid, 'email', (select email from auth.users where id = uid));
end $$;

revoke execute on function pin_ok(uuid, text), pin_save(uuid, text), pin_login(text, text, text) from public, anon, authenticated;
grant execute on function pin_login(text, text, text), pin_save(uuid, text) to service_role;

-- Firmar por otro con su PIN: mismo control (acepta el PIN solo o el formato viejo "cubo-PIN-apodo").
create or replace function sign_match(p_match uuid, p_member uuid default null, p_pass text default null) returns matches
language plpgsql security definer set search_path = public, extensions, auth as $$
declare m matches; caller members; target uuid; ok boolean := false; admin_id uuid; is_mod boolean; tu uuid; pin text;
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
    pin := case when p_pass ~ '^cubo-[0-9]{4}-' then split_part(p_pass, '-', 2) else p_pass end;
    select user_id into tu from members where id = target;
    ok := tu is not null and pin_ok(tu, pin);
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

-- Las cuentas que ya existen: se guarda su contraseña vieja (cifrada) para reconocer el PIN,
-- y la contraseña de Supabase pasa a ser aleatoria.
insert into member_pins (user_id, legacy)
  select u.id, u.encrypted_password from auth.users u
  where u.encrypted_password is not null and u.encrypted_password <> ''
  on conflict (user_id) do nothing;
update auth.users set encrypted_password = extensions.crypt(encode(extensions.gen_random_bytes(24), 'hex'), extensions.gen_salt('bf'))
  where id in (select user_id from member_pins where legacy is not null);
