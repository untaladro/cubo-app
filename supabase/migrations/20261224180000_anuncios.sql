-- Anuncios: el Admin y los mods le mandan un mensaje a todo el grupo.
-- Sale como aviso al celu (respeta lo apagado y el horario de silencio de cada uno) y la app se lo muestra a cada uno hasta que lo cierra.
create table if not exists anuncios (
  id uuid primary key default gen_random_uuid(),
  texto text not null check (char_length(btrim(texto)) between 1 and 280),
  member_id uuid not null references members on delete cascade default me(),
  created_at timestamptz not null default now()
);
alter table anuncios enable row level security;

-- Lo leen todos los activos. Mandar y borrar: solo el Admin y los mods, y cada uno a su nombre. No se editan: se borra y se manda otro.
drop policy if exists anuncios_read on anuncios;
create policy anuncios_read on anuncios for select to authenticated using (is_active());
drop policy if exists anuncios_add on anuncios;
create policy anuncios_add on anuncios for insert to authenticated with check (is_active() and is_boss(null) and member_id = me());
drop policy if exists anuncios_del on anuncios;
create policy anuncios_del on anuncios for delete to authenticated using (is_active() and is_boss(null));

create or replace function aviso_anuncio() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform avisar(activos(new.member_id), 'anuncio', '📣 ' || nick_de(new.member_id), new.texto, '#cubo');
  return null;
exception when others then return null;
end $$;
revoke execute on function aviso_anuncio() from public, anon, authenticated;
drop trigger if exists aviso_anuncio on anuncios;
create trigger aviso_anuncio after insert on anuncios for each row execute function aviso_anuncio();

do $$ begin alter publication supabase_realtime add table anuncios; exception when duplicate_object then null; end $$;
