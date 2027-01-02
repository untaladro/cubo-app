-- Un resultado vale apenas se carga: ya no hace falta que firmen los dos.
-- p1_ok y p2_ok quedan porque las apps sin actualizar las leen: todo resultado cargado les figura firmado (y nadie recibe "Falta tu firma").
create or replace function guard_match_sign() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.p1_ok := new.g1 is not null; new.p2_ok := new.p1_ok;
  return new;
end $$;

create or replace function next_round(p_draft uuid, p_expected int) returns boolean
language plpgsql security definer set search_path = public as $$
declare d drafts; ok boolean;
begin
  select * into d from drafts where id = p_draft for no key update;
  if d.id is null then raise exception 'No existe ese draft'; end if;
  if not is_active() then raise exception 'Solo miembros activos'; end if;
  if d.status <> 'playing' then raise exception 'El draft ya terminó'; end if;
  if d.current_round = p_expected then
    if not exists (select 1 from matches where draft_id = p_draft and round = p_expected) then
      raise exception 'La ronda % todavía no tiene cruces', p_expected;
    end if;
    if exists (select 1 from matches where draft_id = p_draft and round = p_expected and p2 is not null and g1 is null) then
      raise exception 'Falta el resultado de una partida de esta ronda';
    end if;
  end if;
  update drafts set current_round = p_expected + 1, round_started_at = now()
    where id = p_draft and current_round = p_expected and status = 'playing';
  get diagnostics ok = row_count;
  return ok;
end $$;

-- Los que estaban esperando una firma.
update matches set p1_ok = true, p2_ok = true where g1 is not null and not (p1_ok and p2_ok);
