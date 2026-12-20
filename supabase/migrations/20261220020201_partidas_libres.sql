-- Partidas libres: ronda de perdedores, revancha o un partido por afuera, con o sin cubo.
-- No pertenecen a ningún cubo ni cuentan para nada; tienen contador, resultado y firmas igual que las del torneo.

alter table matches alter column cubo_id drop not null;
alter table matches add column if not exists is_free boolean not null default false;
alter table matches add column if not exists label text check (label is null or length(label) <= 40);
alter table matches add column if not exists created_by uuid references members on delete set null default me();
do $$ begin
  alter table matches add constraint matches_libre_o_de_cubo check (is_free or cubo_id is not null);
exception when duplicate_object then null; end $$;
create index if not exists matches_libres on matches (created_at) where is_free;

-- Una partida libre la descartan sus jugadores o quien la creó, y solo si todavía no tiene resultado.
create or replace function guard_match_del() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.is_free and coalesce(current_setting('cubo.auto', true), '') <> '1'
     and (old.g1 is not null or not coalesce(me() = any (array[old.p1, old.p2, old.created_by]), false)) then
    raise exception 'La descartan sus jugadores o quien la creó, antes de cargar el resultado';
  end if;
  return old;
end $$;
drop trigger if exists matches_del on matches;
create trigger matches_del before delete on matches for each row execute function guard_match_del();
revoke execute on function guard_match_del() from public, anon, authenticated;
