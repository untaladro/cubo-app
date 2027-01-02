#!/bin/bash
# Dos celus haciendo lo mismo en el mismo instante: dos sesiones de verdad, la segunda llega con la primera sin terminar.
# Uso: bash tests/db/carreras.sh "-h CARPETA -p 5498 -U postgres -d cubo"   (lo llama correr.sh)
q() { psql $C -q -tA -v ON_ERROR_STOP=1 -c "$1" 2>&1; }
C="$1"; mal=0; dice() { if [ "$2" = "$3" ]; then echo "ok · $1"; else echo "FALLA · $1: esperaba $3 y dio $2"; mal=1; fi; }
U() { echo "aaaaaaaa-0000-0000-0000-00000000000$1"; }
q "begin; set local session_replication_role = replica;
  delete from matches; delete from drafts; delete from signups; delete from cubos;
  insert into auth.users (id) select ('aaaaaaaa-0000-0000-0000-00000000000' || g)::uuid from generate_series(1, 4) g;
  insert into members (id, user_id, nick, status) select ('aaaaaaaa-0000-0000-0000-00000000000' || g)::uuid, ('aaaaaaaa-0000-0000-0000-00000000000' || g)::uuid, 'Carrera ' || g, 'active' from generate_series(1, 4) g;
  insert into cubos (id, status, is_test, created_by) values ('$(U 9)', 'open', true, '$(U 1)');
  insert into signups (cubo_id, member_id) select '$(U 9)', ('aaaaaaaa-0000-0000-0000-00000000000' || g)::uuid from generate_series(1, 4) g; commit"

# READY: de los dos últimos, uno solo se entera de que completó la mesa.
q "begin; set local session_replication_role = replica; update signups set ready_at = now() where member_id in ('$(U 1)', '$(U 2)'); commit"
listo() { q "begin; select set_config('request.jwt.claim.sub', '$(U $1)', true); select 'listos=' || (marcar_listo('$(U 9)') ->> 'listos'); select pg_sleep(1); commit" | grep listos=; }
r=$( (listo 3 & sleep .3; listo 4; wait) | grep -c "listos=4"); dice "READY a la vez: lo completa uno solo" "$r" 1

# Sortear: el segundo encuentra la ronda ya sorteada.
q "begin; set local session_replication_role = replica; update cubos set status = 'playing'; insert into drafts (id, cubo_id, n, rounds, pairing_mode, seats, current_round) select '$(U 8)', '$(U 9)', 1, 2, 'random', array_agg(member_id), 1 from signups; commit"
sortea() { q "begin; insert into matches (cubo_id, draft_id, round, p1, p2) values ('$(U 9)', '$(U 8)', 1, '$(U $1)', '$(U $2)'), ('$(U 9)', '$(U 8)', 1, '$(U $3)', '$(U $4)'); select pg_sleep(1); commit"; }
(sortea 1 2 3 4 & sleep .3; sortea 1 3 2 4; wait) >/dev/null; dice "sortear a la vez: no se duplican los cruces" "$(q 'select count(*) from matches')" 2

# La final: igual.
final() { q "begin; insert into matches (cubo_id, round, is_final, p1, p2) values ('$(U 9)', 0, true, '$(U 1)', '$(U 2)'); select pg_sleep(1); commit"; }
(final & sleep .3; final; wait) >/dev/null; dice "armar la final a la vez: queda una" "$(q 'select count(*) from matches where is_final')" 1

# La ronda siguiente no se sortea si falta un resultado; con los resultados cargados sale, sin firmas. Las apps viejas siguen pudiendo firmar.
como="select set_config('request.jwt.claim.sub', '$(U 1)', true)"
r=$(q "begin; $como; select next_round('$(U 8)', 1); commit" | grep -c "Falta el resultado"); dice "no se sortea con partidas sin terminar" "$r" 1
q "begin; set local session_replication_role = replica; update matches set g1 = 2, g2 = 1, p2_ok = true where not is_final; commit"
M=$(q "select id from matches where not is_final and p1 = '$(U 1)'")
r=$(q "begin; $como; select p1_ok from sign_match('$M', p_g1 => 2, p_g2 => 0); commit" | grep -c "El resultado cambió a 2-1"); dice "no se firma un resultado que cambió" "$r" 1
r=$(q "begin; $como; select 'firma=' || p1_ok from sign_match('$M', p_g1 => 2, p_g2 => 1); commit" | grep -c "firma=true"); dice "el que se ve, sí" "$r" 1
r=$(q "begin; $como; select 'firma=' || p1_ok from sign_match('$M'); commit" | grep -c "firma=true"); dice "la app vieja (sin mandar el resultado) sigue firmando" "$r" 1

# Un cruce a mano: solo el Admin o un mod, todo junto o nada, y sin aviso para el que ya se jugó.
pone() { q "begin; select set_config('request.jwt.claim.sub', '$(U $1)', true); select poner_cruces('$(U 8)', $2, $3, '$4'); commit"; }
X() { echo "{\"p1\":\"$(U $1)\",\"p2\":$([ "$2" = 0 ] && echo null || echo "\"$(U $2)\""),\"kind\":$3,\"g1\":$4,\"g2\":$5}"; }
ronda() { q "select string_agg(right(p1::text, 1) || coalesce(right(p2::text, 1), '-') || coalesce(g1 || ':' || g2, '') || case when p1_ok and p2_ok then '*' else '' end, ' ' order by p1) from matches where draft_id = '$(U 8)' and round = $1"; }
r=$(pone 2 2 "'{}'" "[$(X 1 3 null 2 0)]" | grep -c "el Admin o los mods"); dice "quien no manda no carga un cruce" "$r" 1
q "insert into settings (key, value) values ('mods', '[\"Carrera 1\"]') on conflict (key) do update set value = excluded.value" >/dev/null
q "begin; set local session_replication_role = replica; update matches set g1 = null, g2 = null, p1_ok = false, p2_ok = false where draft_id = '$(U 8)' and p1 = '$(U 1)'; commit"
r=$(pone 1 2 "'{}'" "[$(X 1 3 null 2 0)]" | grep -c "Falta el resultado"); dice "no abre la ronda que sigue si falta un resultado" "$r" 1
todos="(select array_agg(id) from matches where draft_id = '$(U 8)' and round = 1)"; antes=$(ronda 1)
r=$(pone 1 1 "$todos" "[$(X 1 1 null 2 0)]" | grep -c "no están en este draft"); dice "nadie juega contra sí mismo" "$r" 1
r=$(pone 1 1 "$todos" "[$(X 1 3 null 2 0),$(X 3 4 null null null)]" | grep -c "ya está sorteada"); dice "nadie queda dos veces en la ronda" "$r" 1
dice "y si falla, los cruces quedan como estaban" "$(ronda 1)" "$antes"
q "create or replace function avisar(p_to uuid[], p_kind text, p_title text, p_body text, p_url text) returns void language plpgsql as \$\$ begin insert into llamadas values (p_body); end \$\$; create table llamadas (que text)" >/dev/null
pone 1 1 "$todos" "[$(X 1 3 null 2 0),$(X 4 2 null null null)]" >/dev/null; dice "1 le ganó a 3, y 4 juega con 2" "$(ronda 1)" "132:0* 42"
dice "avisa solo el que falta jugar" "$(q 'select count(*) from llamadas')" 2
r=$(pone 1 1 "$todos[1:1] || gen_random_uuid()" "[$(X 1 2 null 2 0)]" | grep -c "cambiaron recién"); dice "si otro los tocó en el medio, no los pisa" "$r" 1
q "begin; $como; update matches set g1 = 0, g2 = 2 where draft_id = '$(U 8)' and g1 is null; commit" >/dev/null
pone 1 2 "'{}'" "[$(X 1 2 null 2 1)]" >/dev/null; dice "abre la ronda 2 con el cruce cargado" "$(ronda 2) r$(q "select current_round from drafts where id = '$(U 8)'")" "122:1* r2"
dice "el ganador queda anotado" "$(q "select right(winner_id::text, 1) || right(reported_by::text, 1) from matches where draft_id = '$(U 8)' and round = 2")" 11

# Deshacer el arranque borra los READY.
q "begin; $como; select reset_cubo('$(U 9)'); commit" >/dev/null; dice "deshacer el arranque borra los READY" "$(q 'select count(*) from signups where ready_at is not null')" 0

# Cucampo: dos celus abren el cubo del día a la vez.
q "begin; set local session_replication_role = replica; delete from signups; delete from cubos; insert into cubos (id, cucampo, status, day, hasta, created_by) select '$(U 7)', true, 'cucampo', d, d + 1, '$(U 1)' from (select (now() at time zone 'America/Argentina/Buenos_Aires')::date as d) x; insert into signups (cubo_id, member_id) values ('$(U 7)', '$(U 1)'), ('$(U 7)', '$(U 2)'); commit"
abre() { q "begin; $como; select 'abrio=' || (cucampo_al_dia('$(U 7)') is not null); select pg_sleep(1); commit" | grep abrio=; }
r=$( (abre & sleep .3; abre; wait) | sort | tr '\n' ' '); dice "el cubo del día se abre una sola vez" "$r" "abrio=false abrio=true "
dice "con los anotados del cucampo" "$(q "select count(*) || ' ' || count(distinct cubo_id) from signups where cubo_id <> '$(U 7)'")" "2 1"

# Propuesta: el cuarto y el quinto dicen "Puedo" en el mismo instante. Se arma igual.
q "begin; set local session_replication_role = replica; delete from signups; delete from cubos; insert into members (id, nick, status) values ('$(U 5)', 'Carrera 5', 'active');
  insert into cubos (id, status, day, created_by) values ('$(U 6)', 'propuesto', (now() at time zone 'America/Argentina/Buenos_Aires')::date + 4, '$(U 1)'); insert into signups (cubo_id, member_id) values ('$(U 6)', '$(U 1)'), ('$(U 6)', '$(U 2)'), ('$(U 6)', '$(U 3)'); commit"
puedo() { q "begin; $como; insert into signups (cubo_id, member_id) values ('$(U 6)', '$(U $1)'); select pg_sleep(1); commit"; }
(puedo 4 & sleep .3; puedo 5; wait) >/dev/null; dice "el cuarto y el quinto a la vez: se arma" "$(q "select status || ' ' || (select count(*) from signups) from cubos")" "open 5"
exit $mal
