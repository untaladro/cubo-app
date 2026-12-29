-- Cómo se dividen los gastos. La regla es {"m": modo, "v": {id: valor}}:
--   iguales · dias y noches (en un cucampo, según los que va cada uno) · partes (el que no figura cuenta 1) · porcentaje y montos (los que no figuran se reparten el resto).
-- En "cubos" es la de toda la cuenta (vacío = partes iguales); en "expenses", la de ese gasto (vacío = la de la cuenta).
create or replace function reparto_ok(r jsonb) returns boolean language sql immutable set search_path = pg_catalog as $$
  select case when jsonb_typeof(r) <> 'object' or coalesce(r->>'m', '') not in ('iguales', 'dias', 'noches', 'partes', 'porcentaje', 'montos') or length(r::text) > 6000 then false
    when r->'v' is null then true when jsonb_typeof(r->'v') <> 'object' then false
    else not exists (select 1 from jsonb_each(r->'v') x where x.key !~ '^[0-9a-f-]{36}$' or case when jsonb_typeof(x.value) = 'number' then x.value::text::numeric not between 0 and 100000000 else true end) end
$$;
alter table expenses add column if not exists reparto jsonb;
alter table expenses drop constraint if exists expenses_reparto_check;
alter table expenses add constraint expenses_reparto_check check (reparto is null or reparto_ok(reparto));
alter table cubos add column if not exists reparto jsonb;
alter table cubos drop constraint if exists cubos_reparto_check;
alter table cubos add constraint cubos_reparto_check check (reparto is null or (reparto_ok(reparto) and reparto->>'m' <> 'montos'));

-- La de toda la cuenta le cambia la deuda a todos: la elige el jefe del cubo.
create or replace function guard_reparto() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.reparto is distinct from old.reparto and not is_boss(new.id) then
    raise exception 'Cómo se divide la cuenta lo elige quien armó el cubo, el Admin o un moderador'; end if;
  return new;
end $$;
drop trigger if exists cubos_reparto on cubos;
create trigger cubos_reparto before update of reparto on cubos for each row execute function guard_reparto();
revoke execute on function guard_reparto() from public, anon, authenticated;
