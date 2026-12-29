\set ON_ERROR_STOP 0
insert into auth.users values ('00000000-0000-0000-0000-000000000001','taladro'),('00000000-0000-0000-0000-000000000002','bromista'),('00000000-0000-0000-0000-000000000003','trucho'),('00000000-0000-0000-0000-000000000004','raka');
create function as_user(n int) returns void language sql as $$ select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000'||n, false) $$;
grant execute on function as_user(int) to authenticated;
set role authenticated;
\echo '1) Taladro reclama su apodo (primer activo)'
select as_user(1); select nick, status from claim_member('Taladro');
\echo '2) Bromista intenta "Taladr0" (debe fallar)'
select as_user(2); select nick from claim_member('Taladr0');
\echo '3) Bromista intenta "T4LADROOO" (debe fallar)'
select nick from claim_member('T4LADROOO');
\echo '3b) Bromista intenta "!!!" (debe fallar: sin letras)'
select nick from claim_member('!!!');
\echo '4) Bromista reclama Raka (queda pendiente)'
select nick, status from claim_member('Raka');
\echo '5) Bromista pendiente intenta aprobarse solo (debe fallar)'
update members set status='active' where nick='Raka';
select nick, status from members where nick='Raka';
\echo '6) Taladro (moderador) rechaza al bromista: Raka vuelve a quedar libre'
select as_user(1); select kick_member((select id from members where nick='Raka'));
reset role; select nick, status, user_id is null as libre from members where nick='Raka'; select count(*) as bromista_existe from auth.users where email='bromista'; set role authenticated;
\echo '7) Trucho inventa "Nacho" y lo echan: el apodo se borra'
select as_user(3); select nick, status, self_made from claim_member('Nacho');
select as_user(1); select kick_member((select id from members where nick='Nacho')); select count(*) as nacho_existe from members where nick='Nacho';
\echo '8) Raka verdadero reclama su apodo y Taladro lo aprueba'
select as_user(4); select nick, status from claim_member('Raka');
select as_user(1); update members set status='active' where nick='Raka'; select nick, status from members where nick='Raka';
\echo '9) Raka (activo, no admin ni mod) intenta echar a Taladro (debe fallar)'
select as_user(4); select kick_member((select id from members where nick='Taladro'));
\echo '10) Fantasy names en un cubo'
select as_user(1); insert into cubos (title) values ('prueba');
insert into signups (cubo_id, alias) select id, 'R4ka' from cubos where title='prueba';
insert into signups (cubo_id, alias) select id, 'voysinbilletera' from cubos where title='prueba';
select alias from signups;
update signups set alias = 'Raaaka' where member_id = me();
update signups set alias = 'Taladro' where member_id = me(); select alias as propio_apodo_ok from signups;
\echo '11) Gasto con pagador por defecto y lista del asado'
select as_user(1); insert into expenses (cubo_id, amount, concept) select id, 12000, 'Carne' from cubos where title='prueba';
select concept, amount, (payer_id = me()) as pago_yo from expenses;
insert into shop_items (cubo_id, item, qty) select id, 'Carbón', '2 bolsas' from cubos where title='prueba'; select item, qty from shop_items;
\echo '12) Raka guarda su mazo; Taladro lo ve pero no lo puede tocar'
select as_user(4); insert into decks (cube, cards, lands) values ('lsv', '{"Black Lotus","Lightning Bolt"}', '{"R":16}'); select cube, array_length(cards,1) from decks;
select as_user(1); select count(*) as ve_mazos from decks;
update decks set cards = '{}' where cube='lsv'; select array_length(cards,1) as sigue_intacto from decks where cube='lsv';
\echo '13) Sin sesión no se puede echar ni mover vidas (debe fallar)'
reset role; set role anon; select kick_member(gen_random_uuid());
\echo '14) Partida Taladro vs Raka: Taladro carga 2-1 y queda firmada solo por él'
reset role; update auth.users set encrypted_password = crypt('cubo-1111-raka', gen_salt('bf')) where email = 'raka'; set role authenticated;
select as_user(1); insert into matches (cubo_id, p1, p2) select id, (select id from members where nick='Taladro'), (select id from members where nick='Raka') from cubos where title='prueba';
update matches set g1 = 2, g2 = 1 where cubo_id = (select id from cubos where title='prueba'); select g1, g2, p1_ok, p2_ok from matches;
\echo '15) Taladro intenta tildar la firma de Raka a mano (no debe cambiar)'
update matches set p2_ok = true; select p1_ok, p2_ok from matches;
\echo '16) Raka firma en el celu de Taladro con PIN equivocado (vacío: no firma) y después con el bueno'
select p2_ok from sign_match((select id from matches limit 1), (select id from members where nick='Raka'), 'cubo-9999-raka');
select p1_ok, p2_ok from sign_match((select id from matches limit 1), (select id from members where nick='Raka'), 'cubo-1111-raka');
\echo '17) Raka corrige a 1-2: se borran las firmas y queda firmada solo por él'
select as_user(4); update matches set g1 = 1, g2 = 2; select g1, g2, p1_ok, p2_ok from matches;
\echo '18) Cerrar el cubo sin foto del admin (debe fallar) y con foto'
update cubos set status = 'closed' where title='prueba';
insert into cubo_photos (cubo_id, url, kind) select id, 'https://x.supabase.co/storage/v1/object/public/fotos/y.jpg', 'admin' from cubos where title='prueba';
update cubos set status = 'closed' where title='prueba'; select status from cubos where title='prueba';
\echo '19) Miembros: Gashe y Mora fuera, Chino y Mardia adentro'
reset role; select string_agg(nick, ',' order by nick) from members where nick in ('Gashe','Mora','Ash','Breas','Chino','Mardia');
\echo '20) Un solo cubo votando el día: el segundo a la vez debe fallar'
set role authenticated; select as_user(1); insert into cubos (title) values ('p2');
insert into signups (cubo_id, member_id) select c.id, m.id from cubos c, members m where c.title='p2' and m.nick in ('Taladro','Raka','Ash','Breas','LR');
insert into cubos (title) values ('p3');
\echo '21) Fecha pasada y fecha repetida (deben fallar); dos fechas buenas'
insert into cubo_dates (cubo_id, day) select id, current_date - 3 from cubos where title='p2';
insert into cubo_dates (cubo_id, day) select id, current_date + 7 from cubos where title='p2';
insert into cubo_dates (cubo_id, day) select id, current_date + 7 from cubos where title='p2';
insert into cubo_dates (cubo_id, day) select id, current_date + 9 from cubos where title='p2';
select count(*) as fechas, bool_and(proposed_by = me()) as con_dueno from cubo_dates where cubo_id = (select id from cubos where title='p2');
\echo '22) Elegir una fecha que no está propuesta (debe fallar); elegir +7 y quitarla: vuelve a votación'
update cubos set day = current_date + 30 where title='p2';
update cubos set day = current_date + 7 where title='p2';
delete from cubo_dates where day = current_date + 7; select day is null as volvio_a_votar from cubos where title='p2';
\echo '23) Confirmar sin sede (debe fallar)'
update cubos set day = current_date + 9 where title='p2'; update cubos set status = 'confirmed' where title='p2';
\echo '24) Elegir sede no disponible (debe fallar); disponible sí; confirmar'
insert into venues (name) values ('Casa test'); insert into cubo_venues (cubo_id, venue_id) select c.id, v.id from cubos c, venues v where c.title='p2' and v.name='Casa test';
update cubos set venue_id = (select id from venues where name='Casa test') where title='p2';
update cubo_venues set state = 'available'; update cubos set venue_id = (select id from venues where name='Casa test') where title='p2';
update cubos set status = 'confirmed' where title='p2'; select status from cubos where title='p2';
\echo '25) Confirmado: quitar la fecha elegida (debe fallar)'
delete from cubo_dates where day = current_date + 9;
\echo '26) El dueño avisa que no está disponible: sin sede y de vuelta en armado'
update cubo_venues set state = 'unavailable'; select status, venue_id is null as sin_sede from cubos where title='p2';
\echo '27) Cancelado: no deja proponer fechas; reactivarlo funciona'
update cubos set status = 'cancelled' where title='p2';
insert into cubo_dates (cubo_id, day) select id, current_date + 12 from cubos where title='p2';
update cubos set status = 'open' where title='p2'; select status from cubos where title='p2';
\echo '28) Al cerrar quedan solo las fechas jugadas'
insert into cubo_dates (cubo_id, day) select id, current_date + 12 from cubos where title='p2';
update cubo_venues set state = 'available'; update cubos set venue_id = (select id from venues where name='Casa test') where title='p2';
insert into cubo_photos (cubo_id, url, kind) select id, 'https://x.supabase.co/storage/v1/object/public/fotos/z.jpg', 'admin' from cubos where title='p2';
update cubos set status = 'closed' where title='p2'; select count(*) as fechas_que_quedan from cubo_dates where cubo_id = (select id from cubos where title='p2');
\echo '29a) Entra Chori (miembro común) y Taladro lo aprueba'
reset role; insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000005','chori'); set role authenticated;
select as_user(5); select nick from claim_member('Chori'); select as_user(1); update members set status='active' where nick='Chori';
\echo '29) Chori (ni creador, ni Admin, ni mod) no puede cancelar, reactivar ni volver a armado'
select as_user(1); insert into cubos (title) values ('p4');
insert into signups (cubo_id, member_id) select c.id, m.id from cubos c, members m where c.title='p4' and m.nick in ('Taladro','Raka','Ash','Breas','LR');
insert into cubo_dates (cubo_id, day) select id, current_date + 5 from cubos where title='p4';
insert into cubo_venues (cubo_id, venue_id, state) select c.id, v.id, 'available' from cubos c, venues v where c.title='p4' and v.name='Casa test';
update cubos set day = current_date + 5, venue_id = (select id from venues where name='Casa test') where title='p4';
update cubos set status = 'confirmed' where title='p4';
select as_user(5); update cubos set status = 'open' where title='p4';
update cubos set status = 'cancelled' where title='p4'; select status from cubos where title='p4';
\echo '30) Pero si Chori (dueño de la sede) avisa que la sede no está, el cubo vuelve solo a armado'
update cubo_venues set state = 'unavailable' where cubo_id = (select id from cubos where title='p4'); select status, venue_id is null as sin_sede from cubos where title='p4';
\echo '31) Taladro (creador) cancela; Chori no lo puede reactivar; Taladro sí'
select as_user(1); update cubos set status = 'cancelled' where title='p4';
select as_user(5); update cubos set status = 'open' where title='p4'; select status from cubos where title='p4';
select as_user(1); update cubos set status = 'open' where title='p4'; select status from cubos where title='p4';
\echo '32) Arrancar: cubo real p4 en armado (debe fallar), confirmado pero para dentro de 5 días (debe fallar)'
select as_user(1); update cubo_venues set state='available' where cubo_id=(select id from cubos where title='p4'); update cubos set venue_id=(select id from venues where name='Casa test') where title='p4';
update cubos set status='playing' where title='p4';
update cubos set status='confirmed' where title='p4'; update cubos set status='playing' where title='p4'; select status from cubos where title='p4';
\echo '33) Draft en un cubo que no arrancó (debe fallar)'
insert into drafts (cubo_id, n) select id, 1 from cubos where title='p4';
\echo '34) Cubo de prueba: arranca con 2 anotados, el Admin sale de los cubos reales'
update cubos set status='cancelled' where title='p4';
insert into cubos (title, is_test) values ('t1', true);
insert into signups (cubo_id, member_id) select c.id, m.id from cubos c, members m where c.title='t1' and m.nick in ('Taladro','Chori');
select as_user(5); update cubos set status='playing' where title='t1'; select status from cubos where title='t1';
insert into drafts (cubo_id, n) select id, 1 from cubos where title='t1'; insert into matches (cubo_id, draft_id, p1, p2) select c.id, d.id, (select id from members where nick='Taladro'), (select id from members where nick='Chori') from cubos c join drafts d on d.cubo_id=c.id where c.title='t1';
\echo '35) Chori (anotado, no jefe) no puede deshacer el arranque; Taladro sí: sin drafts ni partidas'
select reset_cubo((select id from cubos where title='t1'));
select as_user(1); select reset_cubo((select id from cubos where title='t1')); select (select count(*) from drafts d join cubos c on c.id=d.cubo_id where c.title='t1') drafts, (select count(*) from matches m join cubos c on c.id=m.cubo_id where c.title='t1') partidas;
\echo '36) Cubo real no cancelado no se borra (debe fallar); el de prueba sí; el cancelado también'
select delete_cubo((select id from cubos where title='prueba'));
select delete_cubo((select id from cubos where title='t1')); select delete_cubo((select id from cubos where title='p4')); select string_agg(title, ',' order by title) from cubos;
\echo '37) Cambiar un cubo real a prueba (debe fallar)'
update cubos set is_test = true where title='prueba';
\echo '38) Partida libre Chori vs Raka sin cubo; la crea Chori; Taladro (mod, no juega) la descarta'
select as_user(5); insert into matches (is_free, p1, p2, label) select true, (select id from members where nick='Chori'), (select id from members where nick='Raka'), 'Ronda de perdedores';
select is_free, cubo_id is null as sin_cubo, label, created_by = me() as la_creo from matches where is_free;
select as_user(1); delete from matches where is_free; select count(*) as quedan from matches where is_free;
\echo '39) Partida que no es libre ni de un cubo (debe fallar)'
insert into matches (p1, p2) select (select id from members where nick='Chori'), (select id from members where nick='Raka');
\echo '40) Libre ya jugada (la crea Taladro, Chori vs Taladro): se firma igual; Chori (jugador, no la creó) no la borra (no borra nada); Taladro sí'
select as_user(1); insert into matches (is_free, p1, p2) select true, (select id from members where nick='Chori'), (select id from members where nick='Taladro');
update matches set g1 = 2, g2 = 0 where is_free; select p1_ok, p2_ok from matches where is_free;
select as_user(5); delete from matches where is_free;
select as_user(1); delete from matches where is_free; select count(*) as quedan from matches where is_free;
\echo '41) Chori (activo, no jefe) intenta hacerse mod y cambiar el tema (no cambia nada)'
select as_user(5); insert into settings (key, value) values ('mods', '["Chori"]') on conflict (key) do update set value = excluded.value;
update settings set value = '["Chori"]' where key = 'mods'; select value from settings where key = 'mods';
update settings set value = '"neon"' where key = 'theme'; select value from settings where key = 'theme';
\echo '42) Chori crea un cubo de prueba "ya cerrado y ganado por él": nace en armado, sin ganador y a su nombre'
insert into cubos (title, status, winner_id, closed_at, is_test, created_by) select 'trampa', 'closed', me(), now() + interval '50 years', true, (select id from members where nick='Taladro');
select status, winner_id is null, closed_at is null, created_by = me() from cubos where title='trampa';
\echo '43) Chori borra la copa histórica (no borra nada) y no puede borrar un cubo ajeno'
reset role; insert into hist_results (season, member_id, result, participants, kind) select 2026, id, 'ganador', 10, 'cubo' from members where nick='Taladro'; set role authenticated;
select as_user(5); delete from hist_results; select count(*) as copa_sigue from hist_results;
delete from cubos where title='p2'; select count(*) as p2_sigue from cubos where title='p2';
\echo '44) Chori intenta desactivar a Taladro, cambiarle el apodo y el alias (deben fallar); su propio alias sí'
update members set status='inactive' where nick='Taladro';
update members set nick='Taladro2' where nick='Taladro';
update members set pay_alias='chori.mp' where nick='Taladro';
update members set pay_alias='chori.mp' where nick='Chori'; select nick, pay_alias from members where pay_alias is not null;
\echo '45) Chori le pone una imagen externa a su cubero (debe fallar)'
update members set avatar_url='https://rastreo.example.com/x.png' where nick='Chori';
\echo '46) Un pendiente solo se ve a sí mismo'
reset role; insert into auth.users values ('00000000-0000-0000-0000-000000000006','nuevo', null); set role authenticated;
select as_user(6); select nick, status from claim_member('Luggah'); select count(*) as filas_que_ve from members;
\echo '47) Pagos: Chori no puede deshacer un pago entre Taladro y Raka; Taladro (involucrado) sí'
select as_user(1); insert into settlements (cubo_id, from_id, to_id, amount) select id, me(), (select id from members where nick='Raka'), 100 from cubos where title='p2';
select as_user(5); delete from settlements where amount = 100; select count(*) as pago_sigue from settlements where amount = 100;
select as_user(1); delete from settlements where amount = 100; select count(*) as pago_borrado from settlements where amount = 100;
\echo '48) PIN: 5 errados bloquean; el 6to intento (aunque sea correcto) se frena'
select as_user(1); insert into matches (is_free, p1, p2) select true, me(), (select id from members where nick='Raka');
update matches set g1 = 2, g2 = 0 where is_free;
select count(*) from (select sign_match((select id from matches where is_free), (select id from members where nick='Raka'), 'cubo-000'||g||'-raka') from generate_series(1,5) g) x;
select p2_ok from sign_match((select id from matches where is_free), (select id from members where nick='Raka'), 'cubo-1111-raka');
\echo '49) Un cubo real cancelado con gastos no se borra'
reset role; select set_config('cubo.auto','1',false) x \g /dev/null
update cubos set status='cancelled' where title='p2'; insert into expenses (cubo_id, amount, concept, payer_id) select c.id, 500, 'Hielo', m.id from cubos c, members m where c.title='p2' and m.nick='Raka';
select set_config('cubo.auto','',false) x \g /dev/null
set role authenticated; select as_user(1); select delete_cubo((select id from cubos where title='p2')); select count(*) as p2_sigue from cubos where title='p2';
\echo '50) Formato: por defecto eliminación directa'
select format from cubos where title='trampa';
\echo '51) Sortear la ronda 2 dos veces a la vez: la primera vale (t), la segunda no (f)'
reset role; select set_config('cubo.auto','1',false) x \g /dev/null
update cubos set status='playing', created_by=(select id from members where nick='Taladro') where title='trampa';
insert into signups (cubo_id, member_id) select c.id, m.id from cubos c, members m where c.title='trampa' and m.nick in ('Taladro','Raka') on conflict do nothing;
insert into drafts (cubo_id, n, current_round, seats) select id, 1, 1, array[(select id from members where nick='Chori'), (select id from members where nick='Taladro'), (select id from members where nick='Raka')] from cubos where title='trampa';
insert into matches (cubo_id, draft_id, round, p1, p2, g1, g2, p1_ok, p2_ok) select c.id, d.id, 1, (select id from members where nick='Raka'), (select id from members where nick='Taladro'), 2, 0, true, true from cubos c join drafts d on d.cubo_id=c.id where c.title='trampa';
select set_config('cubo.auto','',false) x \g /dev/null
set role authenticated; select as_user(5);
select next_round((select id from drafts where cubo_id=(select id from cubos where title='trampa')), 1);
select next_round((select id from drafts where cubo_id=(select id from cubos where title='trampa')), 1);
\echo '52) Nadie juega dos partidas en la misma ronda (la segunda debe fallar)'
insert into matches (cubo_id, draft_id, round, p1, p2) select c.id, d.id, 2, (select id from members where nick='Chori'), (select id from members where nick='Taladro') from cubos c join drafts d on d.cubo_id=c.id where c.title='trampa';
insert into matches (cubo_id, draft_id, round, p1, p2) select c.id, d.id, 2, (select id from members where nick='Raka'), (select id from members where nick='Taladro') from cubos c join drafts d on d.cubo_id=c.id where c.title='trampa';
\echo '53) Raka no juega esa partida: si no es el Admin no la puede cargar (cuenta 0 si no es Admin)'
reset role; select current_admin() = (select id from members where nick='Raka') as raka_es_admin; set role authenticated; select as_user(4); update matches set g1=2, g2=0 where round=2 and draft_id is not null; select count(*) filter (where g1 is not null) from matches where round=2 and draft_id is not null;
\echo '54) Cambiar los cruces a mano (debe fallar)'
select as_user(5); update matches set p2=(select id from members where nick='Raka') where round=2 and draft_id is not null;
\echo '55) Chori carga su partida; con el draft cerrado ya no puede corregir'
update matches set g1=2, g2=1 where round=2 and draft_id is not null; select g1, g2 from matches where round=2 and draft_id is not null;
reset role; update drafts set status='done' where cubo_id=(select id from cubos where title='trampa'); set role authenticated; select as_user(5);
update matches set g1=0, g2=2 where round=2 and draft_id is not null;
\echo '56) Chori no puede sacar a Taladro de la lista de anotados; a sí mismo sí'
select as_user(5); insert into signups (cubo_id) select id from cubos where title='trampa';
delete from signups where member_id=(select id from members where nick='Taladro') and cubo_id=(select id from cubos where title='trampa');
delete from signups where member_id=me() and cubo_id=(select id from cubos where title='trampa');
select string_agg(m.nick, ',' order by m.nick) from signups s join members m on m.id=s.member_id join cubos c on c.id=s.cubo_id where c.title='trampa';
\echo '57) Copa: Chori propone CHORICUP; votan sí Chori y Taladro; con un no de Raka no se aprueba'
select as_user(5); insert into season_names (year, name) values (2027, 'CHORICUP') returning name;
insert into season_name_votes (name_id, yes) select id, true from season_names where name='CHORICUP';
select as_user(4); insert into season_name_votes (name_id, yes) select id, false from season_names where name='CHORICUP';
select as_user(1); insert into season_name_votes (name_id, yes) select id, true from season_names where name='CHORICUP';
select count(*) as nombre_puesto from seasons where year=2027 and name='CHORICUP';
\echo '58) Raka cambia a sí: sin votos en contra y mitad de los activos a favor -> se aprueba; ya no se proponen otros'
select as_user(4); update season_name_votes set yes=true where member_id=me();
select name from seasons where year=2027;
select as_user(5); insert into season_names (year, name) values (2027, 'OTRA');
\echo '59) La Copa ya no se cierra a mano (la función no existe: debe fallar)'
select as_user(1); select close_season(2026, me());
\echo '60) Entrar: authenticated no puede llamar pin_login (debe fallar)'
select as_user(1); select pin_login('Raka', '1111', 'raka');
\echo '61) Entrar (servicio): PIN mal -> mal; bien -> ok y queda guardado cifrado; apodo libre -> nuevo'
reset role; delete from pin_tries; set role service_role;
select pin_login('Raka', '9999', 'raka')->>'res' as r1, pin_login('Raka', '1111', 'raka')->>'res' as r2;
reset role; select (select hash is not null from member_pins mp join members m on m.user_id = mp.user_id where m.nick='Raka') as cifrado; set role service_role;
select pin_login('Raka', '1111', 'raka')->>'res' as r3, pin_login('Nadie', '1234', 'nadie')->>'res' as r4;
\echo '62) Cinco PIN mal -> bloqueado aunque después ponga el bueno'
select count(*) from (select pin_login('Raka', '000'||g, 'raka') from generate_series(1,5) g) x;
select pin_login('Raka', '1111', 'raka')->>'res' as r5;
\echo '63) Firmar con PIN usa el PIN guardado (formato viejo y nuevo)'
reset role; delete from pin_tries; set role authenticated; select as_user(1);
select count(*) as firmas from (select sign_match((select id from matches where is_free), (select id from members where nick='Raka'), '1111')) x;
\echo '64) Cubo de prueba olvidado (de hace 2 días): al proponer uno nuevo se borra solo y el nuevo entra'
reset role; delete from cubos where status in ('open', 'confirmed', 'playing');
insert into cubos (title, is_test) values ('olvidado', true); update cubos set created_at = now() - interval '2 days' where title = 'olvidado';
set role authenticated; select as_user(1); insert into cubos (title) values ('nuevo real');
reset role; select string_agg(title, ',' order by title) as activos from cubos where status in ('open', 'confirmed', 'playing');
\echo '65) Avisos: Raka suscribe su celu; Taladro propone cubo real -> a Raka le queda un aviso "cubo" (a Taladro no)'
reset role; delete from cubos where status in ('open', 'confirmed', 'playing'); set role authenticated;
select as_user(4); select push_sub('https://push.example/raka', 'k', 'a', 'test');
select as_user(1); insert into cubos (title) values ('con aviso');
reset role; select string_agg(nick_de(member_id) || ':' || kind, ',') from avisos where sent_at is null;
\echo '66) Nadie lee avisos ni suscripciones ajenas (cuenta 0 y 0)'
set role authenticated; select as_user(1); select (select count(*) from push_subs) as subs_ajenas;
select count(*) from avisos;
\echo '67) Tomar avisos respeta lo apagado: Raka apaga "cubo"; tomar devuelve 0 para él y lo descarta'
select as_user(4); insert into aviso_prefs (off, quiet_from, quiet_to) values ('{cubo}', 0, 0);
reset role; select count(*) as tomados from avisos_tomar(); select count(*) as pendientes from avisos where sent_at is null;
\echo '68) Un aviso nunca frena la app: con la tabla de avisos rota, proponer cubo igual funciona'
alter table avisos rename to avisos_x; delete from cubos where status in ('open', 'confirmed', 'playing'); set role authenticated; select as_user(1); insert into cubos (title) values ('sin avisos') returning title;
reset role; alter table avisos_x rename to avisos;
\echo '69) Tema y fondo: Taladro (Admin) cambia el tema y el fondo; Chori (activo, no jefe) no puede'
reset role; set role authenticated; select as_user(1);
insert into settings (key, value) values ('theme', '"mesa"') on conflict (key) do update set value = excluded.value;
insert into settings (key, value) values ('banner', '{"list":[],"cur":null}') on conflict (key) do update set value = excluded.value;
select as_user(5); update settings set value = '"neon"' where key in ('theme', 'banner');
select string_agg(key || '=' || value::text, ' ' order by key) from settings where key in ('theme', 'banner');
reset role;
\echo '70) Daditos: Taladro invita a Raka y Chori (solo Raka tiene avisos): sale 1 aviso a Raka con link a la mesa'
reset role; delete from avisos; set role authenticated; select as_user(1);
select avisar_daditos(array[(select id from members where nick='Raka'), (select id from members where nick='Chori'), me()], 'dd-abc123') as avisados;
reset role; select (select nick from members where id = member_id) as a, kind, body, url from avisos where kind = 'daditos';
\echo '71) Daditos: invitarlo otra vez enseguida no le manda otro (anti-spam: 1 cada 2 min)'
set role authenticated; select as_user(1); select avisar_daditos(array[(select id from members where nick='Raka')], 'dd-abc123') as avisados;
reset role; select count(*) as avisos_raka from avisos where kind = 'daditos';
\echo '72) Daditos: mesa con nombre raro (falla) y un pendiente no puede avisar (0)'
set role authenticated; select as_user(1); select avisar_daditos(array[(select id from members where nick='Raka')], 'x''); drop table members; --');
select as_user(2); select avisar_daditos(array[(select id from members where nick='Raka')], 'dd-abc123') as pendiente;
\echo '73) Daditos: Raka apaga "daditos": tomar avisos no se lo manda'
reset role; update avisos set created_at = now() - interval '5 minutes'; delete from avisos where sent_at is not null;
set role authenticated; select as_user(4); update aviso_prefs set off = '{daditos}';
select as_user(1); select avisar_daditos(array[(select id from members where nick='Raka')], 'dd-abc123') as avisados;
reset role; select count(*) as tomados from avisos_tomar() where kind = 'daditos';
\echo '74) Listo: cubo confirmado para mañana: Raka no puede marcar listo todavía'
reset role; delete from cubos where status in ('open', 'confirmed', 'playing');
set session_replication_role = replica; -- armado del escenario sin los controles de confirmación
insert into cubos (title, status, day, start_time, created_by) values ('listos', 'confirmed', (now() at time zone 'America/Argentina/Buenos_Aires')::date + 1, '23:59', (select id from members where nick='Taladro'));
insert into signups (cubo_id, member_id) select (select id from cubos where title='listos'), id from members where nick in ('Taladro', 'Raka', 'Chori');
set session_replication_role = origin;
set role authenticated; select as_user(4); select marcar_listo((select id from cubos where title='listos'));
\echo '75) Listo: el día del cubo, a la hora: Raka se marca (1 de 3)'
reset role; set session_replication_role = replica;
update cubos set day = (now() at time zone 'America/Argentina/Buenos_Aires')::date, start_time = to_char(now() at time zone 'America/Argentina/Buenos_Aires', 'HH24:MI') where title = 'listos';
set session_replication_role = origin;
set role authenticated; select as_user(4); select marcar_listo((select id from cubos where title='listos')) ->> 'listos' as listos;
\echo '76) Listo: nadie lo toca a mano (Raka intenta desmarcar/marcar a Chori directo: falla)'
select as_user(4); update signups set ready_at = now() where member_id = (select id from members where nick='Chori');
select as_user(5); update signups set ready_at = null where member_id = (select id from members where nick='Raka');
reset role; select count(*) as listos from signups where ready_at is not null; set role authenticated;
\echo '77) Listo: Chori marca a Raka... no: a Taladro sin PIN (falla); Chori marca a Raka con PIN malo (mal) y bueno (ok)'
select as_user(5); select marcar_listo((select id from cubos where title='listos'), (select id from members where nick='Taladro'));
select as_user(4); select marcar_listo((select id from cubos where title='listos'), p_listo => false) ->> 'listos' as raka_se_desmarca;
select as_user(5); select marcar_listo((select id from cubos where title='listos'), (select id from members where nick='Raka'), '9999') ->> 'res' as pin_malo;
select marcar_listo((select id from cubos where title='listos'), (select id from members where nick='Raka'), '1111') ->> 'res' as pin_bueno;
\echo '78) Listo: Taladro (Admin) marca a Chori sin PIN: 2 de 3'
select as_user(1); select marcar_listo((select id from cubos where title='listos'), (select id from members where nick='Chori')) ->> 'listos' as listos;
\echo '79) Arrancar con los que están: Chori (no jefe) no puede; Taladro sí: queda 2 (Taladro afuera porque no marcó)'
select as_user(5); select arrancar_con_listos((select id from cubos where title='listos'));
select as_user(1); select arrancar_con_listos((select id from cubos where title='listos')) as quedan;
reset role; select string_agg((select nick from members where id = member_id), ',' order by member_id) as anotados from signups where cubo_id = (select id from cubos where title='listos');
\echo '80) Listo: con el cubo en juego ya no se marca'
set session_replication_role = replica; update cubos set status = 'playing' where title = 'listos'; set session_replication_role = origin; set role authenticated; select as_user(4); select marcar_listo((select id from cubos where title='listos'));
reset role;
\echo '81) Listo: dos horas antes: con el arranque en 1 h 30 ya se marca; con el arranque en 3 h todavía no'
reset role; set session_replication_role = replica;
update cubos set status = 'confirmed', start_time = to_char(now() at time zone 'America/Argentina/Buenos_Aires' + interval '90 minutes', 'HH24:MI') where title = 'listos';
set session_replication_role = origin;
select listo_abierto((select id from cubos where title='listos')) as en_hora_y_media;
set session_replication_role = replica;
update cubos set start_time = to_char(now() at time zone 'America/Argentina/Buenos_Aires' + interval '3 hours', 'HH24:MI') where title = 'listos';
set session_replication_role = origin;
select listo_abierto((select id from cubos where title='listos')) or (now() at time zone 'America/Argentina/Buenos_Aires')::time > '21:00' as en_tres_horas_salvo_de_noche;
\echo '82) Pasar el cubo de día (¿Qué día podés?): Chori (no jefe) no puede; Taladro sí: van los que pueden, y la lista de antes queda como votos'
reset role; delete from cubos where status in ('open', 'confirmed', 'playing');
set session_replication_role = replica;
insert into cubos (title, status, day, start_time, created_by) values ('finde', 'confirmed', (now() at time zone 'America/Argentina/Buenos_Aires')::date + 3, '13:00', (select id from members where nick='Taladro'));
insert into cubo_dates (cubo_id, day, start_time) select id, day, '13:00' from cubos where title = 'finde';
insert into signups (cubo_id, member_id) select (select id from cubos where title='finde'), id from members where nick in ('Raka', 'Chori');
set session_replication_role = origin; set role authenticated;
select as_user(5); insert into cubo_dates (cubo_id, day, start_time) select id, day - 1, '13:00' from cubos where title = 'finde';
insert into date_votes (date_id, member_id, answer) select d.id, m.id, 'si' from cubo_dates d join cubos c on c.id = d.cubo_id and d.day = c.day - 1, members m where c.title = 'finde' and m.nick in ('Raka', 'Taladro');
select status, day - (now() at time zone 'America/Argentina/Buenos_Aires')::date as en_dias from cubos where title = 'finde';
update cubos set status = 'open', day = day - 1, start_time = '13:00' where title = 'finde';
select as_user(1); insert into date_votes (date_id, member_id, answer) select d.id, s.member_id, 'si' from cubos c join cubo_dates d on d.cubo_id = c.id and d.day = c.day join signups s on s.cubo_id = c.id where c.title = 'finde' on conflict (date_id, member_id) do update set answer = excluded.answer;
update cubos set status = 'open', day = day - 1, start_time = '13:00' where title = 'finde';
insert into signups (cubo_id, member_id) select c.id, m.id from cubos c, members m where c.title = 'finde' and m.nick in ('Taladro') on conflict (cubo_id, member_id) do update set cubo_id = excluded.cubo_id, member_id = excluded.member_id;
delete from signups where cubo_id = (select id from cubos where title='finde') and member_id = (select id from members where nick='Chori');
select c.status, c.day - (now() at time zone 'America/Argentina/Buenos_Aires')::date as en_dias, (select string_agg(m.nick, ',' order by m.nick) from signups s join members m on m.id = s.member_id where s.cubo_id = c.id) as anotados,
  (select string_agg(m.nick, ',' order by m.nick) from cubo_dates d join date_votes v on v.date_id = d.id join members m on m.id = v.member_id where d.cubo_id = c.id and d.day = c.day + 1) as podian_antes from cubos c where title = 'finde';
reset role;
\echo '83) Avisos con hora: al confirmarse sale "Cubo confirmado" y a la mañana del cubo el recordatorio (los dos con 13:00)'
set session_replication_role = replica;
delete from avisos; update cubos set status = 'open', venue_id = (select id from venues limit 1) where title = 'finde';
insert into signups (cubo_id, member_id) select (select id from cubos where title = 'finde'), id from members where status = 'active' on conflict do nothing;
set session_replication_role = origin; select set_config('cubo.auto', '1', false);
update cubos set status = 'confirmed' where title = 'finde' and status = 'open'; update cubos set status = 'confirmed' where title = 'finde' and status = 'open';
select count(*) > 0 as sale, count(*) = count(distinct member_id) as uno_por_persona, bool_and(body like '%13:00%Anotate%') as con_hora from avisos where kind = 'confirmado';
set session_replication_role = replica; update cubos set day = (now() at time zone 'America/Argentina/Buenos_Aires')::date where title = 'finde'; set session_replication_role = origin;
select avisos_recordatorio(); select count(*) > 0 as sale, bool_and(body like '13:00%') as con_hora from avisos where kind = 'recordatorio';
\echo '84) Llegar tarde: Chori (no jefe) se suma al draft en juego; con la lista vieja o la ronda ya sorteada no escribe nada'
update cubos set status = 'playing' where title = 'finde'; select set_config('cubo.auto', '', false);
insert into drafts (cubo_id, n, rounds, seats, current_round) select c.id, 1, 2, array(select id from members where nick in ('Raka', 'Taladro') order by nick), 1 from cubos c where c.title = 'finde';
set role authenticated; select as_user(5);
with v as (select id, seats from drafts where cubo_id = (select id from cubos where title = 'finde')), a as (update drafts d set seats = v.seats || me() from v where d.id = v.id and d.status = 'playing' and d.current_round = 1 and d.seats = v.seats::text::uuid[] returning 1) select count(*) as entra from a;
with a as (update drafts set seats = '{}' where cubo_id = (select id from cubos where title = 'finde') and current_round = 1 and seats = array(select id from members where nick in ('Raka', 'Taladro') order by nick) returning 1) select count(*) as con_la_lista_vieja from a;
with a as (update drafts set seats = '{}' where cubo_id = (select id from cubos where title = 'finde') and current_round = 0 returning 1) select count(*) as con_otra_ronda from a;
reset role; select string_agg(m.nick, ',' order by o) as juegan from drafts d, unnest(d.seats) with ordinality u(id, o) join members m on m.id = u.id where d.cubo_id = (select id from cubos where title = 'finde');
\echo '85) Foto del mazo: Chori se la saca a Raka; Taladro (mod) y Raka la cambian; otro no puede; nadie la borra; queda si se deshace el arranque'
set role authenticated; select as_user(5);
insert into mazos (cubo_id, n, member_id, url) select c.id, 1, m.id, 'u1' from cubos c, members m where c.title = 'finde' and m.nick = 'Raka';
select m.nick as de, u.nick as la_saco, z.url from mazos z join members m on m.id = z.member_id join members u on u.id = z.uploaded_by;
select as_user(4); insert into mazos (cubo_id, n, member_id, url, uploaded_by) select cubo_id, n, member_id, 'u2', me() from mazos on conflict (cubo_id, n, member_id) do update set url = excluded.url, uploaded_by = excluded.uploaded_by;
select z.url, u.nick as la_saco from mazos z join members u on u.id = z.uploaded_by;
select as_user(5); with a as (update mazos set url = 'pisada' returning 1) select count(*) as chori_ya_no_puede from a;
insert into mazos (cubo_id, n, member_id, url, uploaded_by) select cubo_id, n, member_id, 'pisada', me() from mazos on conflict (cubo_id, n, member_id) do update set url = excluded.url;
insert into mazos (cubo_id, n, member_id, url, uploaded_by) select cubo_id, 2, member_id, 'x', member_id from mazos;
with b as (delete from mazos returning 1) select count(*) as borradas from b;
select as_user(1); update mazos set url = 'u3'; select reset_cubo((select id from cubos where title = 'finde')); select count(*) as drafts from drafts where cubo_id = (select id from cubos where title = 'finde');
select url as sigue from mazos; reset role; set role anon; select count(*) as sin_entrar from mazos; reset role;
\echo '86) Anuncios: lo manda Taladro (mod) y le llega a Raka; Chori lo lee pero no puede mandar, borrar ni cambiar; nadie firma por otro; sin entrar no se ve'
reset role; delete from avisos; delete from aviso_prefs; set role authenticated; select as_user(1);
insert into anuncios (texto) values ('Se corre a las 14'); insert into anuncios (texto) values ('   ');
insert into anuncios (texto, member_id) select 'trucho', id from members where nick = 'Raka';
reset role; select string_agg(nick_de(member_id) || ':' || title || ':' || body, ',') as avisos from avisos where kind = 'anuncio';
set role authenticated; select as_user(5); insert into anuncios (texto) values ('de Chori');
with a as (update anuncios set texto = 'pisado' returning 1) select count(*) as cambiados from a; with a as (delete from anuncios returning 1) select count(*) as borrados from a;
select texto as lee_chori from anuncios; reset role; set role anon; select count(*) as sin_entrar from anuncios; reset role;
set role authenticated; select as_user(4); with a as (delete from anuncios returning 1) select count(*) as borra_el_admin from a; reset role;
\echo '87) Cumpleaños: Chori carga el suyo pero no el de otro; Taladro (mod) carga el de Raka; 31/2 no existe; un pendiente no los ve'
set role authenticated; select as_user(5); insert into cumples (dia, mes) values (1, 1); insert into cumples (member_id, dia, mes) select id, 2, 2 from members where nick = 'Raka';
insert into cumples (dia, mes) values (3, 3) on conflict (member_id) do update set dia = 3, mes = 3; update cumples set dia = 31, mes = 2; select dia, mes from cumples;
select as_user(1); insert into cumples (member_id, dia, mes) select id, 29, 2 from members where nick = 'Raka'; select count(*) as cargados from cumples;
select as_user(5); with a as (update cumples set dia = 9 where member_id <> me() returning 1) select count(*) as pisa_a_otro from a; with a as (delete from cumples where member_id <> me() returning 1) select count(*) as borra_a_otro from a;
select as_user(1); update members set status = 'pending' where nick = 'Chori'; select as_user(5); select count(*) as ve_el_pendiente from cumples;
select as_user(1); update members set status = 'active' where nick = 'Chori'; set role anon; select count(*) as sin_entrar from cumples; reset role;
select cumple_en(29, 2, 2027) as sin_29, cumple_en(29, 2, 2028) as con_29;
\echo '88) Avisos de cumpleaños: hoy cumple Chori; le llega distinto que a los demás'
create or replace function hoy_ar() returns date language sql as $$ select (now() at time zone 'America/Argentina/Buenos_Aires')::date $$;
insert into push_subs (endpoint, member_id, p256dh, auth) select 'cu-' || nick, id, 'x', 'x' from members where status = 'active' on conflict do nothing;
delete from cumples; delete from avisos; insert into cumples (member_id, dia, mes) select id, extract(day from hoy_ar()), extract(month from hoy_ar()) from members where nick = 'Chori';
select avisos_cumples(); select (select count(*) from avisos where title = '🎂 ¡Feliz cumple!') as a_chori, count(*) > 0 as a_los_demas, bool_and(nick_de(member_id) <> 'Chori') as no_a_el from avisos where title = '🎂 Hoy cumple Chori';
\echo '89) Los lunes, quién cumple la semana que viene; si ya tiene cucumple, no'
delete from avisos; delete from cumples; insert into cumples (member_id, dia, mes) select id, extract(day from f), extract(month from f) from members, lateral (select hoy_ar() + case nick when 'Chori' then 7 else 9 end as f) x where nick in ('Chori', 'Raka');
create function lunes() returns text language plpgsql as $$ begin delete from avisos; execute replace(pg_get_functiondef('avisos_cumples()'::regprocedure), 'extract(isodow from hoy) = 1', 'true'); perform avisos_cumples(); return (select max(body) from avisos where title = '🎂 ¿Armamos el cucumple?'); end $$;
select lunes() = 'La semana que viene cumplen Chori (' || dia_txt(hoy_ar() + 7) || '), Raka (' || dia_txt(hoy_ar() + 9) || ')' as los_dos;
select count(*) as a_ellos from avisos where nick_de(member_id) in ('Chori', 'Raka');
select as_user(1); update cubos set status = 'cancelled' where status in ('open', 'confirmed', 'playing'); delete from avisos; set role authenticated;
insert into cubos (title, honor) select 'cucu', array(select id from members where nick in ('Chori', 'Raka') order by nick); reset role;
select distinct title, body from avisos where kind = 'cubo'; select lunes() is null as ya_tienen; select nicks_de('{}') is null as nadie;
\echo '90) Cucampo: Chori lo propone con otro cubo en armado; no hay dos a la vez; las fechas van de un día a otro'
reset role; delete from avisos; delete from aviso_prefs; update cubos set status = 'cancelled' where status in ('open', 'confirmed', 'playing'); set role authenticated; select as_user(5);
insert into cubos (title) values ('comun'); insert into cubos (title, cucampo, status, day, is_test) values ('campo', true, 'closed', '2020-01-01', true);
select status, day is null as sin_dia, not is_test as real from cubos where title = 'campo'; insert into cubos (title, cucampo) values ('campo 2', true);
insert into cubo_dates (cubo_id, day, hasta) select id, hoy_ar() + 3, hoy_ar() + 3 from cubos where title = 'campo'; insert into cubo_dates (cubo_id, day) select id, hoy_ar() + 3 from cubos where title = 'campo';
insert into cubo_dates (cubo_id, day, hasta) select id, hoy_ar() + 3, hoy_ar() + 30 from cubos where title = 'campo';
insert into cubo_dates (cubo_id, day, hasta) select id, hoy_ar() + 3, hoy_ar() + 5 from cubos where title = 'campo'; insert into cubo_dates (cubo_id, day, hasta) select id, hoy_ar() + 3, hoy_ar() + 6 from cubos where title = 'campo';
insert into cubo_dates (cubo_id, day, hasta) select id, hoy_ar() + 3, hoy_ar() + 5 from cubos where title = 'comun'; select count(*) filter (where hasta is not null) as con_salida, count(*) as fechas from cubo_dates where cubo_id in (select id from cubos where title in ('comun', 'campo'));
update cubos set day = hoy_ar() + 3, hasta = hoy_ar() + 4 where title = 'campo'; update cubos set day = hoy_ar() + 3, hasta = hoy_ar() + 5 where title = 'campo';
delete from cubo_dates where cubo_id = (select id from cubos where title = 'campo'); update cubos set status = 'confirmed' where title = 'campo'; update cubos set cucampo_id = (select id from cubos where title = 'campo') where title = 'comun';
reset role; select title, body from avisos where kind in ('cubo', 'confirmado') group by 1, 2 order by 1; select rango_txt('2027-01-15', '2027-01-17') as junto, rango_txt('2027-01-30', '2027-02-01') as cruza;
\echo '91) Antes de que empiece no abre nada; el día que arranca abre el cubo de hoy con los que van hoy, y una sola vez'
update venues set owner_id = null; set role authenticated; insert into cubo_venues (cubo_id, venue_id, state) select c.id, v.id, 'available' from cubos c, (select id from venues limit 1) v where c.title = 'campo';
update cubos set venue_id = (select id from venues limit 1) where title = 'campo'; select cucampo_al_dia((select id from cubos where title = 'campo')) is null as todavia_no; reset role;
set session_replication_role = replica; delete from signups where cubo_id = (select id from cubos where title = 'campo'); update cubos set day = hoy_ar(), hasta = hoy_ar() + 1 where title = 'campo';
insert into signups (cubo_id, member_id, dias) select c.id, m.id, case m.nick when 'Raka' then array[hoy_ar() + 1] when 'Ash' then array[hoy_ar() - 9] end from cubos c, members m where c.title = 'campo' and m.nick in ('Raka', 'Ash', 'Chori', 'Taladro'); set session_replication_role = origin;
delete from avisos; set role authenticated; select as_user(1); select cucampo_al_dia((select id from cubos where title = 'campo')) is not null as abrio; select cucampo_al_dia((select id from cubos where title = 'campo')) is null as no_repite; reset role;
create function del_campo() returns table (dia int, estado text, van text) language sql as $$ select c.day - hoy_ar(), c.status, (select string_agg(nick, ',' order by nick) from signups s join members m on m.id = s.member_id where s.cubo_id = c.id) from cubos c where cucampo_id = (select id from cubos where title = 'campo') order by c.day, c.created_at $$;
select * from del_campo(); select count(*) as avisos_de_mas, (select status from cubos where title = 'comun') as el_comun_sigue from avisos; select venue_id is not null as misma_sede, nick_de(created_by) as jefe from cubos where cucampo_id is not null;
\echo '92) Ya arrancó: la fecha no cambia. Al cerrar el de hoy se abre el de mañana, con los que van mañana'
set role authenticated; select as_user(5); update cubos set day = null where title = 'campo'; reset role;
set session_replication_role = replica; update cubos set status = 'closed', winner_id = (select id from members where nick = 'Raka'), closed_at = now() where cucampo_id is not null; set session_replication_role = origin;
set role authenticated; select cucampo_al_dia((select id from cubos where title = 'campo')) is not null as abrio; reset role; select * from del_campo();
\echo '93) El que no se jugó no molesta al día siguiente ni cuando el cucampo ya terminó; sin sede también se deshace el arranque'
set session_replication_role = replica; update cubos set day = day - 1 where cucampo_id is not null; update cubos set day = day - 1, hasta = hasta where title = 'campo'; update cubos set day = day - 1 where cucampo_id is not null and status = 'confirmed'; set session_replication_role = origin;
set role authenticated; select cucampo_al_dia((select id from cubos where title = 'campo')) is not null as abrio_hoy; reset role; select * from del_campo();
set session_replication_role = replica; update cubos set status = 'playing', venue_id = null where cucampo_id is not null and status = 'confirmed'; set session_replication_role = origin; set role authenticated; select reset_cubo((select id from cubos where cucampo_id is not null and status = 'playing')); reset role;
set session_replication_role = replica; update cubos set day = day - 5, hasta = hasta - 5 where title = 'campo' or cucampo_id is not null; update cubos set hasta = hoy_ar() - 1 where title = 'campo'; set session_replication_role = origin;
set role authenticated; select cucampo_al_dia((select id from cubos where title = 'campo')) is null as ya_termino; reset role; select estado, count(*) from del_campo() group by 1 order by 1;
\echo '94) Avisos: el día que arranca y, si hubo gastos, el día después de volver; ya se puede proponer otro'
delete from avisos; insert into expenses (cubo_id, payer_id, amount, concept) select c.id, m.id, 100, 'casa' from cubos c, members m where c.title = 'campo' and m.nick = 'Raka'; select avisos_recordatorio(); select distinct title, url like '#historial/%' as al_registro from avisos where kind in ('plata', 'recordatorio');
set role authenticated; select as_user(4); insert into cubos (title, cucampo) values ('campo 3', true); insert into signups (cubo_id) select id from cubos where title = 'campo 3'; reset role;
set session_replication_role = replica; update cubos set day = hoy_ar(), hasta = hoy_ar() + 2 where title = 'campo 3'; set session_replication_role = origin; delete from avisos; select avisos_recordatorio(); select title, body = rango_txt(hoy_ar(), hoy_ar() + 2) as cuando, nick_de(member_id) as a from avisos where kind = 'recordatorio';
\echo '95) Cancelar el cucampo: solo el jefe; cancela el cubo del día sin arrancar; se reactiva; un pendiente no puede abrir nada'
set role authenticated; select cucampo_al_dia((select id from cubos where title = 'campo 3')) is not null as abrio; select as_user(5); update cubos set status = 'cancelled' where title = 'campo 3';
select as_user(4); update cubos set status = 'cancelled' where title = 'campo 3'; select status, count(*) from cubos where title = 'campo 3' or cucampo_id = (select id from cubos where title = 'campo 3') group by 1;
select as_user(5); update cubos set status = 'cucampo' where title = 'campo 3'; select as_user(4); update cubos set status = 'cucampo' where title = 'campo 3'; select status from cubos where title = 'campo 3';
select as_user(1); update members set status = 'pending' where nick = 'Chori'; select as_user(5); select cucampo_al_dia((select id from cubos limit 1)); select as_user(1); update members set status = 'active' where nick = 'Chori'; reset role; set role anon; select cucampo_al_dia(null); reset role;
\echo '96) Cómo se dividen los gastos: el de cada gasto lo pone quien lo carga; el de la cuenta, solo el jefe; nada con forma rara'
set role authenticated; select as_user(5); select is_boss(id) as jefe from cubos where title = 'campo 3'; update cubos set reparto = '{"m":"dias"}' where title = 'campo 3';
select as_user(4); update cubos set reparto = '{"m":"montos"}' where title = 'campo 3'; update cubos set reparto = '{"m":"dias"}' where title = 'campo 3'; select reparto from cubos where title = 'campo 3';
select as_user(5); insert into expenses (cubo_id, amount, concept, reparto) select id, 900, 'vino', jsonb_build_object('m', 'partes', 'v', jsonb_build_object(me(), 2.5)) from cubos where title = 'campo 3'; select reparto->>'m' as modo, reparto->'v'->>(me()::text) as mio from expenses where concept = 'vino';
insert into expenses (cubo_id, amount, concept, reparto) select id, 900, 'x', r::jsonb from cubos, unnest(array['{"m":"nada"}']) r where title = 'campo 3'; insert into expenses (cubo_id, amount, concept, reparto) select id, 900, 'x', '{"m":"partes","v":{"yo":2}}' from cubos where title = 'campo 3';
insert into expenses (cubo_id, amount, concept, reparto) select id, 900, 'x', jsonb_build_object('m', 'partes', 'v', jsonb_build_object(me(), -1)) from cubos where title = 'campo 3'; insert into expenses (cubo_id, amount, concept, reparto) select id, 900, 'x', '[]' from cubos where title = 'campo 3'; insert into expenses (cubo_id, amount, concept, reparto) select id, 900, 'x', jsonb_build_object('m', 'partes', 'v', jsonb_build_object(me(), 'a')) from cubos where title = 'campo 3'; select count(*) as raros from expenses where concept = 'x'; reset role;
\echo '97) Proponer otro día con un cubo armado: nace con su fecha y quien lo propone; avisa a los demás; uno por día; el que ya pasó no'
reset role; insert into auth.users select ('00000000-0000-0000-0000-00000000000' || n)::uuid, 'p' || n from generate_series(7, 9) n on conflict do nothing;
set session_replication_role = replica; delete from date_votes; delete from cubo_dates; delete from signups; delete from cubos where status in ('open', 'confirmed', 'playing', 'cucampo'); delete from avisos; delete from aviso_prefs;
insert into members (user_id, nick, status) select ('00000000-0000-0000-0000-00000000000' || n)::uuid, 'Probador ' || chr(58 + n), 'active' from generate_series(7, 9) n on conflict do nothing;
insert into cubos (title, status, day, start_time, honor, created_by) select 'cucu9', 'open', hoy_ar() + 11, '13:00', array[id], id from members where nick = 'Raka'; insert into cubo_dates (cubo_id, day) select id, day from cubos where title = 'cucu9';
insert into signups (cubo_id, member_id) select c.id, m.id from cubos c, members m where c.title = 'cucu9' and m.nick in ('Raka', 'Taladro'); set session_replication_role = origin;
set role authenticated; select as_user(5); insert into cubos (title, status, day, start_time) values ('antes', 'propuesto', hoy_ar() + 4, '14:00');
insert into cubos (title, status, day) values ('repetido', 'propuesto', hoy_ar() + 4); insert into cubos (title, status, day) values ('viejo', 'propuesto', hoy_ar() - 1); insert into cubos (title, status) values ('sin dia', 'propuesto'); select title, status from cubos where title in ('sin dia', 'repetido', 'viejo'); delete from cubos where title = 'sin dia';
reset role; select c.status, nick_de(c.created_by) as por, (select string_agg(nick_de(member_id), ',') from signups where cubo_id = c.id) as pueden, (select count(*) from cubo_dates where cubo_id = c.id and day = c.day and start_time = '14:00') as fecha from cubos c where title = 'antes'; set role authenticated;
\echo '98) Una propuesta no se arma, confirma ni cambia de día a mano; ni se le suma otro día'
update cubos set status = 'open' where title = 'antes'; update cubos set status = 'confirmed' where title = 'antes'; update cubos set day = day + 1 where title = 'antes'; insert into cubo_dates (cubo_id, day) select id, day + 1 from cubos where title = 'antes';
delete from cubo_dates where cubo_id = (select id from cubos where title = 'antes'); update cubos set status = 'propuesto' where title = 'cucu9'; select title, status from cubos where title in ('antes', 'cucu9') order by 1;
insert into date_votes (date_id, member_id, answer) select d.id, me(), 'quizas' from cubo_dates d join cubos c on c.id = d.cubo_id where c.title = 'antes'; reset role;
select title = '📅 ¿Podés el ' || dia_txt(hoy_ar() + 4) || '?' as titulo, body, url = '#cubo/' || (select id from cubos where title = 'antes') as link, bool_or(nick_de(member_id) = 'Chori') as a_quien_propone from avisos where body like '%propone%' group by 1, 2, 3; delete from avisos;
\echo '99) Al quinto se arma sola y les avisa a los 5; el otro cubo sigue igual; si uno se baja, no vuelve atrás'
set role authenticated; select as_user(4); insert into signups (cubo_id) select id from cubos where title = 'antes'; insert into signups (cubo_id, member_id) select c.id, m.id from cubos c, members m where c.title = 'antes' and m.nick in ('Probador A', 'Probador B'); select status from cubos where title = 'antes';
select as_user(1); insert into signups (cubo_id) select id from cubos where title = 'antes'; select title, status, day - hoy_ar() as en_dias, (select count(*) from signups where cubo_id = c.id) as van from cubos c where title in ('antes', 'cucu9') order by day;
reset role; select title = '🎲 Sale el ' || dia_txt(hoy_ar() + 4) as titulo, body, count(*) > 0 as sale, bool_and(member_id in (select member_id from signups where cubo_id = (select id from cubos where title = 'antes'))) as solo_a_ellos from avisos group by 1, 2;
set role authenticated; select as_user(1); delete from signups where cubo_id = (select id from cubos where title = 'antes') and member_id = me(); select status from cubos where title = 'antes'; insert into signups (cubo_id) select id from cubos where title = 'antes';
\echo '100) Los dos se confirman y juegan por separado; no se pueden poner el mismo día ni reactivar sobre otro'
update venues set owner_id = null; insert into cubo_venues (cubo_id, venue_id, state) select c.id, (select id from venues limit 1), 'available' from cubos c where c.title in ('antes', 'cucu9'); update cubos set venue_id = (select id from venues limit 1) where title in ('antes', 'cucu9');
update cubos set status = 'confirmed' where title = 'antes'; insert into signups (cubo_id, member_id) select c.id, m.id from cubos c, members m where c.title = 'cucu9' and m.nick like 'Probador%' on conflict do nothing; update cubos set status = 'confirmed' where title = 'cucu9'; select title, status from cubos where title in ('antes', 'cucu9') order by day;
insert into cubo_dates (cubo_id, day) select id, hoy_ar() + 4 from cubos where title = 'cucu9'; -- app sin actualizar: otro día, lejos, adentro del mismo cubo
update cubos set status = 'open', day = null where title = 'cucu9'; insert into cubo_dates (cubo_id, day) select id, hoy_ar() + 4 from cubos where title = 'cucu9'; update cubos set day = hoy_ar() + 4 where title = 'cucu9'; update cubos set status = 'confirmed', day = hoy_ar() + 11 where title = 'cucu9'; update cubos set status = 'cancelled' where title = 'antes'; insert into cubos (title, status, day) values ('encima', 'propuesto', hoy_ar() + 4); update cubos set status = 'open' where title = 'antes';
select title, status from cubos where title in ('antes', 'cucu9', 'encima') order by title; delete from cubos where title = 'encima'; select count(*) as encima from cubos where title = 'encima'; update cubos set status = 'open' where title = 'antes'; select status from cubos where title = 'antes';
\echo '101) Quitar una propuesta: quien la hizo, el Admin o un mod; otro no'
select as_user(5); insert into cubos (title, status, day) values ('mia', 'propuesto', hoy_ar() + 18); select as_user(7); delete from cubos where title = 'mia'; select count(*) as sigue from cubos where title = 'mia'; select as_user(5); delete from cubos where title = 'mia'; select count(*) as quedan from cubos where title = 'mia';
\echo '102) Lo ya cargado: la fecha de otra semana adentro de un cubo pasa a ser su propuesta, con los que podían; la del mismo finde y la que nadie puede quedan'
reset role; set session_replication_role = replica; delete from cubos where title = 'antes'; delete from avisos; update cubos set status = 'open' where title = 'cucu9'; delete from cubo_dates where day <> hoy_ar() + 11; delete from date_votes;
insert into cubo_dates (cubo_id, day, start_time, proposed_by) select c.id, hoy_ar() + n, '13:00', (select id from members where nick = 'Chori') from cubos c, unnest(array[4, 12, 25, 32]) n where c.title = 'cucu9';
insert into date_votes (date_id, member_id, answer) select d.id, m.id, case m.nick when 'Taladro' then 'quizas' else 'si' end from cubo_dates d, members m where d.day in (hoy_ar() + 4, hoy_ar() + 12) and m.nick in ('Raka', 'Chori', 'Taladro');
insert into date_votes (date_id, member_id, answer) select d.id, m.id, 'si' from cubo_dates d, members m where d.day = hoy_ar() + 32 and (m.nick in ('Raka', 'Chori') or m.nick like 'Probador%'); set session_replication_role = origin;
select separar_fechas() as separadas; select separar_fechas() as otra_vez; select count(*) as avisos from avisos;
select c.day - hoy_ar() as en_dias, c.status, nick_de(c.created_by) as por, (select string_agg(nick_de(member_id), ',' order by created_at) from signups where cubo_id = c.id) as pueden, (select count(*) from date_votes v join cubo_dates d on d.id = v.date_id where d.cubo_id = c.id) as respuestas, (select string_agg((day - hoy_ar())::text, ',' order by day) from cubo_dates where cubo_id = c.id) as fechas from cubos c where status in ('propuesto', 'open', 'confirmed') and day is not null order by day;
set role authenticated; select as_user(5); select separar_fechas(); reset role;
\echo '103) Otro día del mismo finde, o una fecha más para votar: le avisa a todos menos a quien la propuso; el día del propio cubo y un cubo recién creado, no'
delete from avisos; set session_replication_role = replica; delete from cubo_dates where day = hoy_ar() + 12; update cubos set created_at = now() - interval '1 day' where title = 'cucu9'; set session_replication_role = origin;
set role authenticated; select as_user(5); insert into cubo_dates (cubo_id, day) select id, day + 1 from cubos where title = 'cucu9'; reset role;
select title = '📅 ¿Podés el ' || dia_txt(hoy_ar() + 12) || '?' as titulo, body = 'Chori lo propone en lugar del ' || dia_txt(hoy_ar() + 11) as lugar, url = '#cubo/' || (select id from cubos where title = 'cucu9') as link, bool_or(nick_de(member_id) = 'Chori') as a_quien_propone, count(*) || ' de ' || cardinality(activos()) as a_todos from avisos group by 1, 2, 3; delete from avisos;
delete from cubo_dates where day = hoy_ar() + 11 and cubo_id = (select id from cubos where title = 'cucu9'); delete from avisos; update cubos set status = 'open', day = null where title = 'cucu9'; set role authenticated; select as_user(5);
insert into cubo_dates (cubo_id, day) select id, hoy_ar() + 40 from cubos where title = 'cucu9'; reset role; select distinct body from avisos; delete from avisos;
set role authenticated; insert into cubos (title, status, day) values ('fresca', 'propuesto', hoy_ar() + 45); insert into cubos (title, is_test) values ('prueba9', true); insert into cubo_dates (cubo_id, day) select id, hoy_ar() + 41 from cubos where title = 'prueba9'; reset role; select title like '%Podés%' as podes, count(*), count(distinct member_id) from avisos group by 1;
