-- Esquema inicial: lo que se cargó a mano en el SQL Editor antes de usar migraciones (esquema + historial Cucopa 2025/2026).
-- Se puede correr más de una vez: no borra datos.


create extension if not exists pgcrypto;

-- ---------- Miembros ----------
create table if not exists members (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users on delete set null,
  nick text not null,
  status text not null default 'pending' check (status in ('ghost','pending','active','inactive')),
  avatar_url text,
  pay_alias text,
  approved_by uuid references members,
  created_at timestamptz not null default now()
);
create unique index if not exists members_nick_ci on members (lower(nick));
alter table members add column if not exists self_made boolean not null default false;

create or replace function me() returns uuid
language sql stable security definer set search_path = public as $$
  select id from members where user_id = auth.uid()
$$;

create or replace function is_active() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from members where user_id = auth.uid() and status = 'active')
$$;

-- Reclama un apodo (histórico o nuevo) para el usuario logueado.
-- El primer miembro activo del grupo se activa solo; el resto queda pendiente de aprobación.
-- Apodo normalizado: sin acentos, símbolos ni letras repetidas, con reemplazos 0→o, 1/l→i, 3→e, 4→a, 5→s, 7→t, 8→b.
create or replace function norm_nick(s text) returns text language sql immutable as $$
  select regexp_replace(regexp_replace(
    translate(lower(coalesce(s, '')), 'áàäâãéèëêíìïîóòöôõúùüûñç0l1|!34@5$78', 'aaaaaeeeeiiiiooooouuuuncoiiiieaasstb'),
    '[^a-z]', '', 'g'), '(.)\1+', '\1', 'g')
$$;

create or replace function claim_member(p_nick text) returns members
language plpgsql security definer set search_path = public as $$
declare m members; first boolean;
begin
  if auth.uid() is null then raise exception 'no autenticado'; end if;
  select * into m from members where user_id = auth.uid();
  if found then return m; end if;
  select not exists(select 1 from members where status = 'active' and user_id is not null) into first;
  perform set_config('cubo.claim', '1', true);
  select * into m from members where lower(nick) = lower(trim(p_nick));
  if m.id is null then
    if norm_nick(p_nick) = '' or p_nick !~ '[[:alpha:]]' then raise exception 'El apodo tiene que tener letras'; end if;
    if exists(select 1 from members where norm_nick(nick) = norm_nick(p_nick)) then
      raise exception 'Ese apodo se parece demasiado a uno que ya existe'; end if;
  end if;
  if m.id is not null then
    if m.user_id is not null then raise exception 'Ese apodo ya tiene dueño'; end if;
    update members set user_id = auth.uid(), status = case when first then 'active' else 'pending' end
      where id = m.id returning * into m;
  else
    insert into members (user_id, nick, status, self_made)
      values (auth.uid(), trim(p_nick), case when first then 'active' else 'pending' end, true)
      returning * into m;
  end if;
  return m;
end $$;

alter table members add column if not exists avatar jsonb;

-- ---------- Sedes ----------
create table if not exists venues (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_id uuid references members,
  address text,
  notes text,
  created_at timestamptz not null default now()
);

-- ---------- Temporadas (Cucopa) ----------
create table if not exists seasons (
  year int primary key,
  name text,
  prize text,
  prize_url text
);

-- ---------- Cubos ----------
create table if not exists cubos (
  id uuid primary key default gen_random_uuid(),
  title text,
  status text not null default 'open' check (status in ('open','confirmed','playing','closed','cancelled')),
  day date,
  start_time text,
  venue_id uuid references venues,
  collection text,
  clock_mode text not null default 'round' check (clock_mode in ('round','chess')),
  clock_minutes int not null default 40,
  prize text,
  category text check (category in ('cubo','comillas','cupanchito')),
  winner_id uuid references members,
  finalist_id uuid references members,
  players int,
  created_by uuid references members default me(),
  created_at timestamptz not null default now(),
  closed_at timestamptz
);

create table if not exists cubo_dates (
  id uuid primary key default gen_random_uuid(),
  cubo_id uuid not null references cubos on delete cascade,
  day date not null,
  unique (cubo_id, day)
);

create table if not exists date_votes (
  date_id uuid not null references cubo_dates on delete cascade,
  member_id uuid not null references members default me(),
  answer text not null check (answer in ('si','quizas','no')),
  primary key (date_id, member_id)
);

create table if not exists cubo_venues (
  cubo_id uuid not null references cubos on delete cascade,
  venue_id uuid not null references venues on delete cascade,
  proposed_by uuid references members default me(),
  state text not null default 'proposed' check (state in ('proposed','available','unavailable')),
  primary key (cubo_id, venue_id)
);

create table if not exists signups (
  cubo_id uuid not null references cubos on delete cascade,
  member_id uuid not null references members default me(),
  created_at timestamptz not null default now(),
  primary key (cubo_id, member_id)
);
alter table signups add column if not exists alias text;

-- ---------- Torneo ----------
create table if not exists drafts (
  id uuid primary key default gen_random_uuid(),
  cubo_id uuid not null references cubos on delete cascade,
  n int not null,
  rounds int not null default 3,
  pairing_mode text not null default 'random' check (pairing_mode in ('random','seat','elo')),
  seats uuid[],
  status text not null default 'playing' check (status in ('playing','done')),
  round_started_at timestamptz,
  current_round int not null default 0,
  winner_id uuid references members,
  created_at timestamptz not null default now(),
  unique (cubo_id, n)
);

create table if not exists matches (
  id uuid primary key default gen_random_uuid(),
  cubo_id uuid not null references cubos on delete cascade,
  draft_id uuid references drafts on delete cascade,
  round int not null default 1,
  is_final boolean not null default false,
  p1 uuid references members,
  p2 uuid references members,
  g1 int,
  g2 int,
  winner_id uuid references members,
  reported_by uuid references members,
  live jsonb not null default '{"la":20,"lb":20,"pa":0,"pb":0,"ga":0,"gb":0}'::jsonb,
  seed text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists matches_cubo on matches (cubo_id);

-- ---------- Historial importado ----------
create table if not exists hist_results (
  id bigserial primary key,
  season int not null,
  member_id uuid not null references members,
  result text not null check (result in ('ganador','finalista','descalificado','baneo_por_bobo')),
  participants int,
  kind text not null default 'cubo' check (kind in ('cubo','comillas','cupanchito'))
);

-- ---------- Ajustes del grupo ----------
create table if not exists settings (
  key text primary key,
  value jsonb
);

-- ---------- Seguridad: solo miembros activos ven y tocan los datos ----------
do $$
declare t text;
begin
  foreach t in array array['venues','seasons','cubos','cubo_dates','date_votes','cubo_venues','signups','drafts','matches','hist_results','settings'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists active_all on %I', t);
    execute format('create policy active_all on %I for all to authenticated using (is_active()) with check (is_active())', t);
  end loop;
end $$;

alter table members enable row level security;
drop policy if exists members_read on members;
create policy members_read on members for select to authenticated using (true);
drop policy if exists members_update on members;
create policy members_update on members for update to authenticated
  using (is_active() or user_id = auth.uid())
  with check (is_active() or user_id = auth.uid());

-- Un pendiente no puede activarse a sí mismo.
create or replace function guard_member_status() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status and not is_active() and coalesce(current_setting('cubo.claim', true), '') <> '1' then
    raise exception 'Solo un miembro activo puede aprobar';
  end if;
  if new.status = 'active' and old.status <> 'active' then new.approved_by := me(); end if;
  return new;
end $$;
drop trigger if exists members_status on members;
create trigger members_status before update on members for each row execute function guard_member_status();

create or replace function touch_updated() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists matches_touch on matches;
create trigger matches_touch before update on matches for each row execute function touch_updated();

-- ---------- Tiempo real ----------
do $$
declare t text;
begin
  foreach t in array array['members','cubos','cubo_dates','date_votes','cubo_venues','signups','drafts','matches','settings','venues','seasons'] loop
    begin
      execute format('alter publication supabase_realtime add table %I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

-- ---------- Avatares ----------
insert into storage.buckets (id, name, public) values ('avatars','avatars', true)
  on conflict (id) do nothing;
drop policy if exists avatars_read on storage.objects;
create policy avatars_read on storage.objects for select using (bucket_id = 'avatars');
drop policy if exists avatars_write on storage.objects;
create policy avatars_write on storage.objects for insert to authenticated with check (bucket_id = 'avatars' and is_active());
drop policy if exists avatars_update on storage.objects;
create policy avatars_update on storage.objects for update to authenticated using (bucket_id = 'avatars' and is_active());

-- ---------- Datos iniciales ----------
insert into seasons (year, name, prize) values
  (2025, 'IORIOCUP', null),
  (2026, 'IRUCUP', 'Llaverito')
on conflict (year) do nothing;

insert into members (nick, status) values
  ('Ash','ghost'),('Bachi','ghost'),('Breas','ghost'),('Chori','ghost'),('Gashe','ghost'),
  ('Goma','ghost'),('Gugu','ghost'),('Julito','ghost'),('LR','ghost'),('Luggah','ghost'),
  ('Manu','ghost'),('Maxi','ghost'),('Mora','ghost'),('Pedi','ghost'),('Porter','ghost'),
  ('Raka','ghost'),('Taladro','ghost'),('Teta','ghost'),('Turro','ghost')
on conflict do nothing;

-- Cuberos iniciales sacados de las fotos del grupo (solo si el miembro no armó el suyo).
update members m set avatar = v.a from (values
  ('Taladro', '{"hair":0,"hc":1,"skin":0,"beard":1,"eyes":0,"band":0,"shirt":0,"sc":8,"cap":0,"bg":0}'::jsonb),
  ('Raka', '{"hair":0,"hc":0,"skin":0,"beard":1,"eyes":0,"band":0,"shirt":1,"sc":10,"cap":0,"bg":1}'::jsonb),
  ('Teta', '{"hair":0,"hc":0,"skin":1,"beard":2,"eyes":0,"band":0,"shirt":2,"sc":5,"cap":0,"bg":2}'::jsonb),
  ('Porter', '{"hair":1,"hc":1,"skin":1,"beard":2,"eyes":3,"band":0,"shirt":4,"sc":3,"cap":0,"bg":8}'::jsonb),
  ('Turro', '{"hair":4,"hc":1,"skin":1,"beard":2,"eyes":2,"band":0,"shirt":0,"sc":11,"cap":11,"bg":9}'::jsonb),
  ('Ash', '{"hair":3,"hc":1,"skin":0,"beard":1,"eyes":0,"band":0,"shirt":5,"sc":4,"cap":0,"bg":10}'::jsonb),
  ('Gugu', '{"hair":5,"hc":0,"skin":1,"beard":2,"eyes":2,"band":0,"shirt":0,"sc":9,"cap":10,"bg":4}'::jsonb),
  ('Maxi', '{"hair":0,"hc":0,"skin":0,"beard":0,"eyes":1,"band":0,"shirt":2,"sc":10,"cap":0,"bg":8}'::jsonb),
  ('LR', '{"hair":1,"hc":2,"skin":0,"beard":1,"eyes":0,"band":0,"shirt":5,"sc":3,"cap":0,"bg":2}'::jsonb)) as v(n, a) where lower(m.nick) = lower(v.n) and m.avatar is null;

-- ---------- Funciones para la app ----------
-- Lista de apodos para la pantalla de ingreso (visible sin login).
drop function if exists public_nicks();
create or replace function public_nicks() returns table (nick text, claimed boolean, status text, avatar_url text, avatar jsonb)
language sql stable security definer set search_path = public as $$
  select nick, user_id is not null, status, avatar_url, avatar from members where status <> 'inactive' order by lower(nick)
$$;
grant execute on function public_nicks() to anon, authenticated;

-- Suma atómica en el estado en vivo de una partida (vida, veneno, games).
create or replace function live_add(p_match uuid, p_key text, p_delta int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  if not is_active() then raise exception 'no autorizado'; end if;
  update matches set live = jsonb_set(live, array[p_key], to_jsonb(coalesce((live->>p_key)::int, case when p_key in ('la','lb') then 20 else 0 end) + p_delta))
    where id = p_match returning live into r;
  return r;
end $$;

-- Reemplaza una clave del estado en vivo (por ejemplo, el reloj).
create or replace function live_set(p_match uuid, p_key text, p_value jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  if not is_active() then raise exception 'no autorizado'; end if;
  update matches set live = jsonb_set(live, array[p_key], p_value) where id = p_match returning live into r;
  return r;
end $$;

insert into settings (key, value) values ('theme', '"arcade"'), ('admin_nick', '"Raka"')
on conflict (key) do nothing;

-- Un fantasy name no puede imitar el apodo de otro miembro.
create or replace function guard_alias() returns trigger
language plpgsql security definer set search_path = public as $$
declare clash text;
begin
  if new.alias is null or trim(new.alias) = '' then new.alias := null; return new; end if;
  new.alias := trim(new.alias);
  select nick into clash from members where id <> new.member_id and norm_nick(nick) = norm_nick(new.alias) limit 1;
  if clash is not null then raise exception '"%" es el apodo de %: inventá otro nombre', new.alias, clash; end if;
  return new;
end $$;
drop trigger if exists signups_alias on signups;
create trigger signups_alias before insert or update of alias on signups for each row execute function guard_alias();

-- Echar a alguien y liberar su apodo: borra su usuario, el apodo queda LIBRE (o se borra si era trucho y sin datos).
-- Pendientes: cualquier activo. Activos: solo el Admin del cubo o un moderador (settings 'mods').
create or replace function kick_member(p_member uuid) returns text
language plpgsql security definer set search_path = public, auth as $$
declare t members; caller members; admin_id uuid; is_mod boolean;
begin
  select * into caller from members where user_id = auth.uid();
  if caller.id is null or caller.status <> 'active' then raise exception 'Solo un miembro activo puede echar'; end if;
  select * into t from members where id = p_member;
  if t.id is null then raise exception 'No existe ese miembro'; end if;
  if t.id = caller.id then raise exception 'No te podés echar a vos mismo'; end if;
  if t.status = 'active' then
    select coalesce(
      (select winner_id from cubos where status = 'closed' and winner_id is not null order by closed_at desc nulls last limit 1),
      (select m.id from members m where lower(m.nick) = lower((select value #>> '{}' from settings where key = 'admin_nick')))) into admin_id;
    select exists(select 1 from settings, jsonb_array_elements_text(value) n where key = 'mods' and lower(n) = lower(caller.nick)) into is_mod;
    if caller.id is distinct from admin_id and not is_mod then raise exception 'A un miembro activo solo lo puede echar el Admin del cubo o un moderador'; end if;
    if not is_mod and exists(select 1 from settings, jsonb_array_elements_text(value) n where key = 'mods' and lower(n) = lower(t.nick)) then
      raise exception 'A un moderador solo lo puede echar otro moderador'; end if;
  end if;
  perform set_config('cubo.claim', '1', true);
  if t.user_id is not null then delete from auth.users where id = t.user_id; end if;
  if t.self_made then
    begin
      delete from members where id = t.id;
      return 'borrado';
    exception when foreign_key_violation then null;
    end;
  end if;
  update members set user_id = null, status = 'ghost', approved_by = null where id = t.id;
  return 'liberado';
end $$;
grant execute on function kick_member(uuid) to authenticated;

insert into settings (key, value) values ('mods', '["Taladro"]') on conflict (key) do nothing;


-- ---------- Historial ----------
insert into hist_results (season, member_id, result, participants, kind)
select v.season, m.id, v.result, v.participants, v.kind
from (values
  (2025,'Maxi','ganador',11,'cubo'),
  (2025,'Maxi','ganador',7,'cubo'),
  (2025,'Maxi','ganador',10,'cubo'),
  (2025,'Mora','ganador',6,'cubo'),
  (2025,'Taladro','ganador',5,'cupanchito'),
  (2025,'Taladro','ganador',8,'cubo'),
  (2025,'Taladro','ganador',17,'cubo'),
  (2025,'Manu','ganador',10,'cubo'),
  (2025,'Manu','ganador',8,'comillas'),
  (2025,'Chori','ganador',7,'cubo'),
  (2025,'Chori','ganador',9,'cubo'),
  (2025,'Chori','ganador',8,'cubo'),
  (2025,'Porter','ganador',7,'comillas'),
  (2025,'LR','ganador',10,'cubo'),
  (2025,'LR','ganador',8,'cubo'),
  (2025,'LR','ganador',10,'cubo'),
  (2025,'LR','ganador',11,'cubo'),
  (2025,'Pedi','ganador',9,'cubo'),
  (2025,'Pedi','ganador',8,'cubo'),
  (2025,'Pedi','ganador',7,'comillas'),
  (2025,'Luggah','ganador',7,'cubo'),
  (2025,'Luggah','ganador',11,'comillas'),
  (2025,'Raka','ganador',7,'comillas'),
  (2025,'Raka','ganador',9,'cubo'),
  (2025,'Raka','ganador',12,'cubo'),
  (2025,'Ash','ganador',10,'cubo'),
  (2025,'Goma','ganador',7,'cubo'),
  (2025,'Bachi','ganador',6,'cubo'),
  (2025,'Taladro','finalista',11,'cubo'),
  (2025,'Taladro','finalista',10,'cubo'),
  (2025,'Taladro','finalista',8,'cubo'),
  (2025,'Pedi','finalista',6,'cubo'),
  (2025,'Pedi','finalista',7,'cubo'),
  (2025,'Pedi','finalista',8,'cubo'),
  (2025,'Turro','finalista',5,'cupanchito'),
  (2025,'Chori','finalista',10,'cubo'),
  (2025,'Chori','finalista',9,'cubo'),
  (2025,'Chori','finalista',7,'cubo'),
  (2025,'Chori','finalista',11,'comillas'),
  (2025,'Manu','finalista',7,'comillas'),
  (2025,'Manu','finalista',9,'cubo'),
  (2025,'Manu','finalista',7,'cubo'),
  (2025,'Manu','finalista',6,'cubo'),
  (2025,'Porter','finalista',7,'comillas'),
  (2025,'Luggah','finalista',10,'cubo'),
  (2025,'Luggah','finalista',11,'cubo'),
  (2025,'Luggah','finalista',17,'cubo'),
  (2025,'Gugu','finalista',7,'comillas'),
  (2025,'LR','finalista',7,'cubo'),
  (2025,'LR','finalista',10,'cubo'),
  (2025,'Teta','finalista',8,'cubo'),
  (2025,'Teta','finalista',12,'cubo'),
  (2025,'Raka','finalista',10,'cubo'),
  (2025,'Raka','finalista',9,'cubo'),
  (2025,'Ash','finalista',17,'cubo'),
  (2025,'Mora','finalista',8,'cubo'),
  (2026,'Chori','ganador',15,'cubo'),
  (2026,'Chori','ganador',7,'cubo'),
  (2026,'Chori','ganador',8,'cubo'),
  (2026,'Luggah','ganador',12,'cubo'),
  (2026,'Gashe','ganador',7,'cubo'),
  (2026,'Gashe','ganador',9,'cubo'),
  (2026,'Gashe','ganador',11,'comillas'),
  (2026,'Gashe','ganador',9,'cubo'),
  (2026,'Raka','ganador',13,'cubo'),
  (2026,'Raka','ganador',10,'cubo'),
  (2026,'Raka','ganador',7,'comillas'),
  (2026,'Raka','ganador',6,'cubo'),
  (2026,'Raka','ganador',8,'cubo'),
  (2026,'Turro','ganador',10,'cubo'),
  (2026,'LR','ganador',10,'cubo'),
  (2026,'LR','ganador',10,'cubo'),
  (2026,'Taladro','ganador',7,'cubo'),
  (2026,'Breas','ganador',10,'cubo'),
  (2026,'Porter','ganador',7,'cubo'),
  (2026,'LR','finalista',15,'cubo'),
  (2026,'LR','finalista',10,'cubo'),
  (2026,'Turro','finalista',12,'cubo'),
  (2026,'Turro','finalista',9,'cubo'),
  (2026,'Raka','finalista',13,'cubo'),
  (2026,'Raka','finalista',10,'cubo'),
  (2026,'Chori','finalista',7,'cubo'),
  (2026,'Chori','finalista',10,'cubo'),
  (2026,'Chori','finalista',6,'cubo'),
  (2026,'Gashe','finalista',9,'cubo'),
  (2026,'Manu','finalista',10,'cubo'),
  (2026,'Taladro','finalista',7,'cubo'),
  (2026,'Taladro','finalista',10,'cubo'),
  (2026,'Luggah','finalista',7,'cubo'),
  (2026,'Julito','finalista',8,'cubo'),
  (2026,'Julito','finalista',8,'cubo'),
  (2026,'Breas','descalificado',7,'cubo'),
  (2026,'Breas','baneo_por_bobo',8,'cubo')
) as v(season, nick, result, participants, kind)
join members m on lower(m.nick) = lower(v.nick)
where not exists (select 1 from hist_results);
