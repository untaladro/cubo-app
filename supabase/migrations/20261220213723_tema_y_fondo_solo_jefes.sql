-- Tema y fondo de arriba: los cambian solo el Admin del cubo y los mods (antes el tema lo podía cambiar cualquiera).
drop policy if exists settings_write on settings;
create policy settings_write on settings for insert to authenticated with check (is_active() and is_boss(null));
drop policy if exists settings_update on settings;
create policy settings_update on settings for update to authenticated using (is_active() and is_boss(null)) with check (is_boss(null));

-- Las imágenes de fondo las puede borrar cualquier Admin o mod, no solo quien las subió.
drop policy if exists fotos_delete on storage.objects;
create policy fotos_delete on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and (owner = auth.uid() or (name like 'fondos/%' and is_boss(null))));
