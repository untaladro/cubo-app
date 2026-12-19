-- Día de cubo: horario por fecha propuesta, lista del asado, gastos divididos y mazos del Pool.
-- Más dos ajustes de seguridad que marcó el chequeo de Supabase.

-- Cada fecha propuesta puede tener su propio horario de inicio.
alter table cubo_dates add column if not exists start_time text;

-- ---------- Asado: lista de compras ----------
create table if not exists shop_items (
  id uuid primary key default gen_random_uuid(),
  cubo_id uuid not null references cubos on delete cascade,
  item text not null check (length(trim(item)) between 1 and 60),
  qty text check (qty is null or length(qty) <= 20),
  who uuid references members on delete set null,   -- quién lo lleva
  done boolean not null default false,
  created_by uuid references members default me(),
  created_at timestamptz not null default now()
);
create index if not exists shop_items_cubo on shop_items (cubo_id);

-- ---------- Gastos: cada cubo se salda aparte, en partes iguales ----------
create table if not exists expenses (
  id uuid primary key default gen_random_uuid(),
  cubo_id uuid not null references cubos on delete cascade,
  payer_id uuid not null references members default me(),
  amount numeric(12,2) not null check (amount > 0 and amount < 100000000),
  concept text not null check (length(trim(concept)) between 1 and 60),
  split uuid[],                                      -- null = entre todos los anotados
  created_by uuid references members default me(),
  created_at timestamptz not null default now()
);
create index if not exists expenses_cubo on expenses (cubo_id);

create table if not exists settlements (
  id uuid primary key default gen_random_uuid(),
  cubo_id uuid not null references cubos on delete cascade,
  from_id uuid not null references members,
  to_id uuid not null references members,
  amount numeric(12,2) not null check (amount > 0),
  created_by uuid references members default me(),
  created_at timestamptz not null default now(),
  check (from_id <> to_id)
);
create index if not exists settlements_cubo on settlements (cubo_id);

-- ---------- Pool: el mazo de cada uno ----------
create table if not exists decks (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references members on delete cascade default me(),
  cube text not null,                                -- qué lista de cartas (id del Pool)
  cubo_id uuid references cubos on delete set null,  -- en qué cubo se jugó, si corresponde
  cards text[] not null default '{}',                -- nombres de las cartas elegidas
  lands jsonb not null default '{}'::jsonb,          -- tierras básicas: {"W":7,"R":8}
  updated_at timestamptz not null default now(),
  unique (member_id, cube)
);
drop trigger if exists decks_touch on decks;
create trigger decks_touch before update on decks for each row execute function touch_updated();

-- ---------- Permisos ----------
do $$
declare t text;
begin
  foreach t in array array['shop_items','expenses','settlements'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists active_all on %I', t);
    execute format('create policy active_all on %I for all to authenticated using (is_active()) with check (is_active())', t);
  end loop;
end $$;

-- Los mazos los ven todos los activos; cada uno toca solo el suyo.
alter table decks enable row level security;
drop policy if exists decks_read on decks;
create policy decks_read on decks for select to authenticated using (is_active());
drop policy if exists decks_write on decks;
create policy decks_write on decks for all to authenticated using (is_active() and member_id = me()) with check (is_active() and member_id = me());

-- ---------- Tiempo real ----------
do $$
declare t text;
begin
  foreach t in array array['shop_items','expenses','settlements'] loop
    begin
      execute format('alter publication supabase_realtime add table %I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

-- ---------- Seguridad (chequeo de Supabase) ----------
-- search_path fijo en las funciones que no lo tenían.
alter function norm_nick(text) set search_path = public;
alter function touch_updated() set search_path = public;

-- Sin sesión solo hace falta la lista de apodos de la pantalla de ingreso.
revoke execute on function claim_member(text), kick_member(uuid), live_add(uuid, text, int), live_set(uuid, text, jsonb), is_active(), me() from public, anon;
grant execute on function claim_member(text), kick_member(uuid), live_add(uuid, text, int), live_set(uuid, text, jsonb), is_active(), me() to authenticated;
-- Las funciones de trigger no se llaman a mano.
revoke execute on function guard_alias(), guard_member_status() from public, anon, authenticated;
