-- Copa: campeón del año (lo cierra un jefe) y nombre de la edición propuesto y votado por el grupo.

alter table seasons add column if not exists champion_id uuid references members on delete set null;
alter table seasons add column if not exists closed_at timestamptz;

create table if not exists season_names (
  id uuid primary key default gen_random_uuid(),
  year int not null,
  name text not null check (char_length(trim(name)) between 2 and 30),
  proposed_by uuid default me() references members on delete set null,
  created_at timestamptz not null default now(),
  unique (year, name)
);
create table if not exists season_name_votes (
  name_id uuid not null references season_names on delete cascade,
  member_id uuid not null default me() references members on delete cascade,
  yes boolean not null,
  primary key (name_id, member_id)
);
alter table season_names enable row level security;
alter table season_name_votes enable row level security;
create policy sn_read on season_names for select to authenticated using (is_active());
create policy sn_add on season_names for insert to authenticated with check (is_active() and proposed_by = me());
create policy sn_del on season_names for delete to authenticated using (is_active() and (proposed_by = me() or is_boss(null)));
create policy snv_read on season_name_votes for select to authenticated using (is_active());
create policy snv_write on season_name_votes for all to authenticated using (is_active() and member_id = me()) with check (is_active() and member_id = me());

-- No se propone ni se vota si la edición ya tiene nombre.
create or replace function guard_season_name() returns trigger language plpgsql security definer set search_path = public as $$
declare y int;
begin
  if tg_table_name = 'season_names' then y := new.year; else select year into y from season_names where id = new.name_id; end if;
  if exists (select 1 from seasons where year = y and name is not null and trim(name) <> '') then
    raise exception 'Esa edición ya tiene nombre';
  end if;
  return new;
end $$;
drop trigger if exists season_names_guard on season_names;
create trigger season_names_guard before insert on season_names for each row execute function guard_season_name();
drop trigger if exists season_votes_guard on season_name_votes;
create trigger season_votes_guard before insert or update on season_name_votes for each row execute function guard_season_name();

-- Se aprueba cuando nadie votó en contra y votó a favor al menos la mitad de los activos.
create or replace function after_season_vote() returns trigger language plpgsql security definer set search_path = public as $$
declare n season_names; si int; no int; activos int;
begin
  select * into n from season_names where id = new.name_id;
  select count(*) filter (where yes), count(*) filter (where not yes) into si, no from season_name_votes where name_id = new.name_id;
  select count(*) into activos from members where status = 'active';
  if no = 0 and si >= ceil(activos / 2.0) then
    insert into seasons (year, name) values (n.year, n.name)
      on conflict (year) do update set name = excluded.name where seasons.name is null or trim(seasons.name) = '';
  end if;
  return new;
end $$;
drop trigger if exists season_votes_after on season_name_votes;
create trigger season_votes_after after insert or update on season_name_votes for each row execute function after_season_vote();

-- Cerrar la Copa: solo un jefe, una vez, con el campeón (desempate por finales y, si sigue, dado: lo elige la app).
create or replace function close_season(p_year int, p_champion uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_boss(null) then raise exception 'La Copa la cierra el Admin o un moderador'; end if;
  if p_year > extract(year from now() at time zone 'America/Argentina/Buenos_Aires') then raise exception 'Ese año todavía no empezó'; end if;
  if exists (select 1 from seasons where year = p_year and champion_id is not null) then raise exception 'Esa Copa ya está cerrada'; end if;
  insert into seasons (year, champion_id, closed_at) values (p_year, p_champion, now())
    on conflict (year) do update set champion_id = excluded.champion_id, closed_at = excluded.closed_at;
end $$;
revoke execute on function close_season(int, uuid) from public, anon;
grant execute on function close_season(int, uuid) to authenticated;

do $$ begin alter publication supabase_realtime add table season_names; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table season_name_votes; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table seasons; exception when duplicate_object then null; end $$;
