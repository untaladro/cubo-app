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
\echo '16) Raka firma en el celu de Taladro con PIN equivocado (debe fallar) y después con el bueno'
select p2_ok from sign_match((select id from matches limit 1), (select id from members where nick='Raka'), 'cubo-9999-raka');
select p1_ok, p2_ok from sign_match((select id from matches limit 1), (select id from members where nick='Raka'), 'cubo-1111-raka');
\echo '17) Raka corrige a 1-2: se borran las firmas y queda firmada solo por él'
select as_user(4); update matches set g1 = 1, g2 = 2; select g1, g2, p1_ok, p2_ok from matches;
\echo '18) Cerrar el cubo sin foto del admin (debe fallar) y con foto'
update cubos set status = 'closed' where title='prueba';
insert into cubo_photos (cubo_id, url, kind) select id, 'https://x/y.jpg', 'admin' from cubos where title='prueba';
update cubos set status = 'closed' where title='prueba'; select status from cubos where title='prueba';
\echo '19) Miembros: Gashe y Mora fuera, Chino y Mardia adentro'
reset role; select string_agg(nick, ',' order by nick) from members where nick in ('Gashe','Mora','Ash','Breas','Chino','Mardia');
\echo '20) Un solo cubo activo: el segundo a la vez debe fallar'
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
insert into cubo_photos (cubo_id, url, kind) select id, 'https://x/z.jpg', 'admin' from cubos where title='p2';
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
