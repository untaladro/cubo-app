-- Partidas libres: antes del resultado las descartan sus jugadores, quien la creó o un mod;
-- ya jugadas, las borra quien la creó o un mod (un jugador solo no puede borrar una derrota).
create or replace function public.guard_match_del() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if old.is_free and coalesce(current_setting('cubo.auto', true), '') <> '1' then
    if old.g1 is null then
      if not coalesce(me() = any (array[old.p1, old.p2, old.created_by]), false) and not is_boss(null) then
        raise exception 'La descartan sus jugadores, quien la creó o un mod';
      end if;
    elsif not coalesce(me() = old.created_by, false) and not is_boss(null) then
      raise exception 'Una partida libre ya jugada la borra quien la creó o un mod';
    end if;
  end if;
  return old;
end $$;
