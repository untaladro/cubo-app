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
