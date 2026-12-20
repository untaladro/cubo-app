-- La Copa ya no se cierra a mano: el campeón se calcula solo al pasar a enero (sin dado).
-- Se borran la función de cierre manual y los campos que guardaban ese cierre (estaban vacíos).
drop function if exists close_season(int, uuid);
alter table seasons drop column if exists champion_id;
alter table seasons drop column if exists closed_at;
