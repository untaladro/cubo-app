-- Un cubo de prueba olvidado no bloquea más: a las 24 horas de creado se ignora,
-- y se borra solo en cuanto alguien propone un cubo nuevo.
create or replace function limpiar_pruebas() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform set_config('cubo.auto', '1', true);
  delete from cubos where is_test and status in ('open', 'confirmed', 'playing') and created_at < now() - interval '24 hours';
  perform set_config('cubo.auto', '', true);
  return new;
end $$;
revoke execute on function limpiar_pruebas() from public, anon, authenticated;
drop trigger if exists limpiar_pruebas on cubos;
create trigger limpiar_pruebas before insert on cubos for each row execute function limpiar_pruebas();
