-- Formato del torneo: eliminación directa por defecto (suizo opcional al proponer el cubo).
-- Rondas sorteadas una sola vez aunque toquen dos celulares; resultados solo de los que juegan o del jefe.

alter table cubos add column if not exists format text not null default 'elim' check (format in ('elim', 'suizo'));
alter table drafts add column if not exists dropped uuid[] not null default '{}';
-- Bajar ganador: el eliminado que se ofrece queda marcado en la partida.
alter table matches add column if not exists kind text check (kind in ('bye', 'bajar', 'final', 'triangular'));

-- Pasar de ronda: solo una vez (el primero que toca gana; el resto recibe false) y con la hora del servidor.
create or replace function next_round(p_draft uuid, p_expected int) returns boolean
language plpgsql security definer set search_path = public as $$
declare d drafts; ok boolean;
begin
  select * into d from drafts where id = p_draft;
  if d.id is null then raise exception 'No existe ese draft'; end if;
  if not is_active() then raise exception 'Solo miembros activos'; end if;
  if d.status <> 'playing' then raise exception 'El draft ya terminó'; end if;
  update drafts set current_round = p_expected + 1, round_started_at = now()
    where id = p_draft and current_round = p_expected and status = 'playing';
  get diagnostics ok = row_count;
  return ok;
end $$;
revoke execute on function next_round(uuid, int) from public, anon;
grant execute on function next_round(uuid, int) to authenticated;

-- Nadie juega dos partidas en la misma ronda de un draft (excepto quien baja: ya está eliminado y juega una).
create or replace function guard_match_insert() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.draft_id is not null and exists (
    select 1 from matches m where m.draft_id = new.draft_id and m.round = new.round
      and (m.p1 in (new.p1, new.p2) or m.p2 in (new.p1, new.p2))) then
    raise exception 'Esa ronda ya está sorteada (recargá la página)';
  end if;
  if new.is_final and exists (
    select 1 from matches m where m.cubo_id = new.cubo_id and m.is_final
      and least(m.p1, m.p2) = least(new.p1, new.p2) and greatest(m.p1, m.p2) = greatest(new.p1, new.p2)) then
    raise exception 'Esa final ya está armada (recargá la página)';
  end if;
  return new;
end $$;
drop trigger if exists matches_insert on matches;
create trigger matches_insert before insert on matches for each row execute function guard_match_insert();

-- Cargar o corregir un resultado: los que juegan, quien creó la libre, o el jefe del cubo.
-- Con el draft cerrado, solo el jefe.
create or replace function guard_match_result() returns trigger language plpgsql security definer set search_path = public as $$
declare dstatus text;
begin
  if coalesce(current_setting('cubo.sign', true), '') = '1' or coalesce(current_setting('cubo.auto', true), '') = '1' then return new; end if;
  if new.p1 is distinct from old.p1 or new.p2 is distinct from old.p2 or new.cubo_id is distinct from old.cubo_id
     or new.draft_id is distinct from old.draft_id or new.round is distinct from old.round or new.is_final is distinct from old.is_final then
    raise exception 'Los cruces no se cambian a mano';
  end if;
  if new.g1 is distinct from old.g1 or new.g2 is distinct from old.g2 or new.winner_id is distinct from old.winner_id then
    if not (me() in (old.p1, old.p2) or (old.is_free and me() = old.created_by) or (old.cubo_id is not null and is_boss(old.cubo_id)) or (old.is_free and is_boss(null))) then
      raise exception 'El resultado lo cargan los que juegan (o quien armó el cubo, el Admin o un mod)';
    end if;
    select status into dstatus from drafts where id = old.draft_id;
    if dstatus = 'done' and not is_boss(old.cubo_id) then
      raise exception 'Ese draft ya se cerró: lo corrige quien armó el cubo, el Admin o un mod';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists matches_result on matches;
create trigger matches_result before update on matches for each row execute function guard_match_result();

-- Anotados: cada uno se baja solo; a otros los saca el jefe.
drop policy if exists active_all on signups;
create policy signups_read on signups for select to authenticated using (is_active());
create policy signups_insert on signups for insert to authenticated with check (is_active());
create policy signups_update on signups for update to authenticated using (is_active() and (member_id = me() or is_boss(cubo_id))) with check (is_active());
create policy signups_delete on signups for delete to authenticated using (is_active() and (member_id = me() or is_boss(cubo_id)));

-- Partidas: la política genérica pasa a ser por operación (los triggers hacen el resto).
drop policy if exists active_all on matches;
create policy matches_read on matches for select to authenticated using (is_active());
create policy matches_insert on matches for insert to authenticated with check (is_active());
create policy matches_update on matches for update to authenticated using (is_active()) with check (is_active());
create policy matches_delete on matches for delete to authenticated using (is_active());
