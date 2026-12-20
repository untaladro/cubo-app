-- Las partidas libres no dejan registro: son solo el contador de vidas.
-- Cada vez que se arma una nueva, se borran las libres de más de un día (terminadas o abandonadas).
create or replace function public.limpiar_libres() returns trigger
language plpgsql security definer set search_path to 'public' as $$
begin
  perform set_config('cubo.auto', '1', true);
  delete from matches where is_free and created_at < now() - interval '1 day';
  perform set_config('cubo.auto', '', true);
  return null;
end $$;
revoke execute on function public.limpiar_libres() from public, anon, authenticated;

drop trigger if exists limpiar_libres on matches;
create trigger limpiar_libres after insert on matches
  for each row when (new.is_free) execute function public.limpiar_libres();
