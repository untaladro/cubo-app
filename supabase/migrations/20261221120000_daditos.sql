-- Daditos: juego de dados de mentiras (desconfío). Cada uno ve solo sus dados; la mesa es pública.
-- Reglas: 5 dados por cabeza; se canta "N de X" sobre todos los dados de la mesa; los ases son comodín.
-- Para pasar a ases alcanza con la mitad (redondeando para arriba); para salir de ases, el doble más uno.
-- "¡Desconfío!": se levantan los cubiletes; pierde un dado el que le erró. Gana el último con dados.

create table if not exists daditos (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references members(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  estado text not null default 'espera' check (estado in ('espera', 'jugando', 'fin', 'cancelada')),
  jugadores uuid[] not null default '{}',
  dados int[] not null default '{}',      -- cuántos dados le quedan a cada jugador (mismo orden)
  turno int,                              -- posición (desde 1) del que tiene que cantar
  ronda int not null default 0,
  apuesta_q int, apuesta_v int, apuesta_de int,
  vence timestamptz,                      -- hasta cuándo tiene para jugar el del turno
  ultima jsonb,                           -- lo que se vio al desconfiar: dados de todos, cuenta, quién perdió
  ganador uuid references members(id) on delete set null
);

-- Los dados de cada uno: solo los lee su dueño. Nadie los escribe directo: los tira el servidor.
create table if not exists daditos_dados (
  mesa uuid not null references daditos(id) on delete cascade,
  member_id uuid not null references members(id) on delete cascade,
  ronda int not null,
  dados int[] not null,
  primary key (mesa, member_id)
);

alter table daditos enable row level security;
alter table daditos_dados enable row level security;
drop policy if exists daditos_ver on daditos;
create policy daditos_ver on daditos for select to authenticated using (is_active());
drop policy if exists daditos_mios on daditos_dados;
create policy daditos_mios on daditos_dados for select to authenticated using (member_id = me() and is_active());
revoke insert, update, delete on daditos, daditos_dados from anon, authenticated;
grant select on daditos, daditos_dados to authenticated;
do $$ begin alter publication supabase_realtime add table daditos; exception when duplicate_object then null; end $$;

-- ---------- piezas internas ----------
-- Siguiente jugador que todavía tiene dados, después de la posición i.
create or replace function dd_sig(p_dados int[], i int) returns int language plpgsql immutable as $$
declare n int := cardinality(p_dados); k int; j int;
begin
  for k in 1..n loop j := ((i - 1 + k) % n) + 1; if p_dados[j] > 0 then return j; end if; end loop;
  return null;
end $$;

-- ¿Se puede cantar q de v después de la apuesta (pq de pv)? total = dados en la mesa.
create or replace function dd_valida(pq int, pv int, q int, v int, total int) returns boolean language sql immutable as $$
  select q is not null and v between 1 and 6 and q between 1 and total and case
    when pq is null then v <> 1                          -- no se abre con ases
    when pv <> 1 and v <> 1 then q > pq or (q = pq and v > pv)
    when pv <> 1 and v = 1 then q >= ceil(pq / 2.0)
    when pv = 1 and v = 1 then q > pq
    else q >= pq * 2 + 1 end
$$;

create or replace function dd_tirar(p uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  delete from daditos_dados where mesa = p;
  insert into daditos_dados (mesa, member_id, ronda, dados)
  select d.id, t.j, d.ronda, array(select (1 + floor(random() * 6))::int from generate_series(1, t.n) )
  from daditos d, unnest(d.jugadores, d.dados) as t(j, n) where d.id = p and t.n > 0;
end $$;

create or replace function dd_ronda(p uuid, empieza int) returns void language plpgsql security definer set search_path = public as $$
begin
  update daditos set ronda = ronda + 1, turno = empieza, apuesta_q = null, apuesta_v = null, apuesta_de = null,
    vence = now() + interval '45 seconds', updated_at = now() where id = p;
  perform dd_tirar(p);
end $$;

-- Desconfía el jugador en la posición i: se cuentan los dados y pierde uno el que le erró.
create or replace function dd_desconfiar(p uuid, i int) returns void language plpgsql security definer set search_path = public as $$
declare d daditos; dd int[]; cuenta int; pierde int; vivos int; todos jsonb;
begin
  select * into d from daditos where id = p for update;
  dd := d.dados;
  select coalesce(sum((select count(*) from unnest(x.dados) v where v = d.apuesta_v or v = 1)), 0),
         coalesce(jsonb_object_agg(x.member_id, x.dados), '{}')
    into cuenta, todos from daditos_dados x where x.mesa = p;
  pierde := case when cuenta >= d.apuesta_q then i else d.apuesta_de end;
  dd[pierde] := dd[pierde] - 1;
  select count(*) into vivos from unnest(dd) n where n > 0;
  update daditos set dados = dd, updated_at = now(), ultima = jsonb_build_object(
    'ronda', d.ronda, 'por', d.jugadores[i], 'q', d.apuesta_q, 'v', d.apuesta_v, 'de', d.jugadores[d.apuesta_de],
    'cuenta', cuenta, 'dados', todos, 'perdio', d.jugadores[pierde], 'afuera', dd[pierde] = 0)
  where id = p;
  if vivos <= 1 then
    update daditos set estado = 'fin', turno = null, vence = null, ganador = d.jugadores[dd_sig(dd, cardinality(dd))] where id = p;
    delete from daditos_dados where mesa = p;
  else
    perform dd_ronda(p, case when dd[pierde] > 0 then pierde else dd_sig(dd, pierde) end);
  end if;
end $$;

-- ---------- lo que llama la app ----------
-- Arma una mesa (o devuelve la que ya tenés abierta). De paso limpia mesas abandonadas.
create or replace function daditos_crear() returns uuid language plpgsql security definer set search_path = public as $$
declare r uuid;
begin
  if not is_active() then raise exception 'no autorizado'; end if;
  update daditos set estado = 'cancelada', updated_at = now() where estado in ('espera', 'jugando') and updated_at < now() - interval '6 hours';
  select id into r from daditos where estado in ('espera', 'jugando') and me() = any(jugadores) limit 1;
  if r is not null then return r; end if;
  insert into daditos (created_by, jugadores, dados) values (me(), array[me()], array[5]) returning id into r;
  return r;
end $$;

create or replace function daditos_unirme(p_mesa uuid) returns void language plpgsql security definer set search_path = public as $$
declare d daditos;
begin
  if not is_active() then raise exception 'no autorizado'; end if;
  select * into d from daditos where id = p_mesa for update;
  if d.id is null or d.estado <> 'espera' then raise exception 'Esa mesa ya arrancó o se cerró'; end if;
  if me() = any(d.jugadores) then return; end if;
  if cardinality(d.jugadores) >= 6 then raise exception 'La mesa está llena (6 como máximo)'; end if;
  if exists (select 1 from daditos where estado in ('espera', 'jugando') and me() = any(jugadores)) then
    raise exception 'Ya estás en otra mesa: salí de esa primero'; end if;
  update daditos set jugadores = jugadores || me(), dados = dados || 5, updated_at = now() where id = p_mesa;
end $$;

-- Salir: antes de arrancar te bajás; en juego abandonás (te quedás sin dados y se tira de nuevo).
create or replace function daditos_salir(p_mesa uuid) returns void language plpgsql security definer set search_path = public as $$
declare d daditos; dd int[]; i int; vivos int;
begin
  select * into d from daditos where id = p_mesa for update;
  dd := d.dados;
  i := array_position(d.jugadores, me());
  if d.id is null or i is null then return; end if;
  if d.estado = 'espera' then
    if cardinality(d.jugadores) = 1 then update daditos set estado = 'cancelada', updated_at = now() where id = p_mesa; return; end if;
    update daditos set jugadores = array_remove(jugadores, me()), dados = dados[1:i-1] || dados[i+1:],
      created_by = case when created_by = me() then jugadores[case when i = 1 then 2 else 1 end] else created_by end, updated_at = now()
    where id = p_mesa;
  elsif d.estado = 'jugando' then
    dd[i] := 0;
    select count(*) into vivos from unnest(dd) n where n > 0;
    update daditos set dados = dd, updated_at = now(), ultima = jsonb_build_object('ronda', d.ronda, 'abandono', me()) where id = p_mesa;
    if vivos <= 1 then
      update daditos set estado = 'fin', turno = null, vence = null, ganador = d.jugadores[dd_sig(dd, i)] where id = p_mesa;
      delete from daditos_dados where mesa = p_mesa;
    else perform dd_ronda(p_mesa, dd_sig(dd, i)); end if;
  end if;
end $$;

create or replace function daditos_arrancar(p_mesa uuid) returns void language plpgsql security definer set search_path = public as $$
declare d daditos;
begin
  select * into d from daditos where id = p_mesa for update;
  if d.id is null or d.estado <> 'espera' then raise exception 'Esa mesa ya arrancó o se cerró'; end if;
  if d.created_by <> me() then raise exception 'Arranca el que armó la mesa'; end if;
  if cardinality(d.jugadores) < 2 then raise exception 'Hacen falta al menos 2'; end if;
  update daditos set estado = 'jugando' where id = p_mesa;
  perform dd_ronda(p_mesa, 1 + floor(random() * cardinality(d.jugadores))::int);
end $$;

create or replace function daditos_cantar(p_mesa uuid, p_q int, p_v int) returns void language plpgsql security definer set search_path = public as $$
declare d daditos; i int; total int;
begin
  select * into d from daditos where id = p_mesa for update;
  i := array_position(d.jugadores, me());
  if d.id is null or d.estado <> 'jugando' then raise exception 'La mesa no está en juego'; end if;
  if i is null or d.turno <> i then raise exception 'No es tu turno'; end if;
  select sum(n) into total from unnest(d.dados) n;
  if not dd_valida(d.apuesta_q, d.apuesta_v, p_q, p_v, total) then raise exception 'Esa apuesta no sube la anterior'; end if;
  update daditos set apuesta_q = p_q, apuesta_v = p_v, apuesta_de = i, turno = dd_sig(d.dados, i),
    vence = now() + interval '45 seconds', updated_at = now() where id = p_mesa;
end $$;

create or replace function daditos_desconfio(p_mesa uuid) returns void language plpgsql security definer set search_path = public as $$
declare d daditos; i int;
begin
  select * into d from daditos where id = p_mesa;
  i := array_position(d.jugadores, me());
  if d.id is null or d.estado <> 'jugando' then raise exception 'La mesa no está en juego'; end if;
  if i is null or d.turno <> i then raise exception 'No es tu turno'; end if;
  if d.apuesta_q is null then raise exception 'Todavía nadie cantó nada'; end if;
  perform dd_desconfiar(p_mesa, i);
end $$;

-- Se le acabó el tiempo al del turno: si nadie cantó, canta lo mínimo (uno de dos); si no, desconfía.
-- La llama cualquiera de la mesa; el servidor chequea la hora.
create or replace function daditos_vencido(p_mesa uuid) returns void language plpgsql security definer set search_path = public as $$
declare d daditos;
begin
  select * into d from daditos where id = p_mesa for update;
  if d.id is null or d.estado <> 'jugando' or d.vence > now() or not (me() = any(d.jugadores)) then return; end if;
  if d.apuesta_q is null then
    update daditos set apuesta_q = 1, apuesta_v = 2, apuesta_de = d.turno, turno = dd_sig(d.dados, d.turno),
      vence = now() + interval '45 seconds', updated_at = now() where id = p_mesa;
  else perform dd_desconfiar(p_mesa, d.turno); end if;
end $$;

revoke execute on function dd_sig(int[], int), dd_valida(int, int, int, int, int), dd_tirar(uuid), dd_ronda(uuid, int), dd_desconfiar(uuid, int) from public, anon, authenticated;
revoke execute on function daditos_crear(), daditos_unirme(uuid), daditos_salir(uuid), daditos_arrancar(uuid),
  daditos_cantar(uuid, int, int), daditos_desconfio(uuid), daditos_vencido(uuid) from public, anon;
grant execute on function daditos_crear(), daditos_unirme(uuid), daditos_salir(uuid), daditos_arrancar(uuid),
  daditos_cantar(uuid, int, int), daditos_desconfio(uuid), daditos_vencido(uuid) to authenticated;
