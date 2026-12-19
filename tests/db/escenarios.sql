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
