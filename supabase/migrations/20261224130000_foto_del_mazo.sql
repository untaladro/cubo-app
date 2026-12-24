-- Foto del mazo: una por persona y por draft de cada cubo.
-- Va por número de draft y no por drafts.id: si se deshace el arranque, las fotos quedan.
-- cards y lands se completan después, leyendo la foto. "decks" (Mi mazo) sigue igual.
create table if not exists mazos (
  id uuid primary key default gen_random_uuid(),
  cubo_id uuid not null references cubos on delete cascade,
  n int not null check (n between 1 and 20),
  member_id uuid not null references members on delete cascade,
  url text not null,
  mini text,
  cards text[],
  lands jsonb,
  uploaded_by uuid references members on delete set null default me(),
  created_at timestamptz not null default now(),
  unique (cubo_id, n, member_id)
);
alter table mazos enable row level security;

-- La ven todos los activos y cualquiera se la puede sacar a otro. Cambiar una que ya está: el dueño del mazo, quien la subió o el jefe.
-- Nadie la borra: si se cambia, el archivo anterior queda guardado en fotos/mazos/.
drop policy if exists mazos_read on mazos;
create policy mazos_read on mazos for select to authenticated using (is_active());
drop policy if exists mazos_add on mazos;
create policy mazos_add on mazos for insert to authenticated with check (is_active() and uploaded_by = me());
drop policy if exists mazos_edit on mazos;
create policy mazos_edit on mazos for update to authenticated
  using (is_active() and (member_id = me() or uploaded_by = me() or is_boss(cubo_id)))
  with check (is_active() and (member_id = me() or uploaded_by = me() or is_boss(cubo_id)));

do $$ begin alter publication supabase_realtime add table mazos; exception when duplicate_object then null; end $$;
