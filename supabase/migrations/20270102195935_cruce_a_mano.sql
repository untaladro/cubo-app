-- Se jugó un cruce que la app no había sorteado: el Admin o un mod lo carga, con el resultado o sin él.
-- El celu manda qué partidas de la ronda se sacan y cuáles quedan; acá se hace todo junto o nada, y de a uno por draft.
create or replace function poner_cruces(p_draft uuid, p_ronda int, p_sacar uuid[], p_cruces jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare d drafts; n int;
begin
  if not is_active() or not is_boss(null) then raise exception 'Un cruce a mano lo cargan el Admin o los mods'; end if;
  select * into d from drafts where id = p_draft for no key update;
  if d.id is null then raise exception 'No existe ese draft'; end if;
  if d.status <> 'playing' then raise exception 'El draft ya terminó'; end if;
  if p_ronda = d.current_round + 1 then perform next_round(p_draft, d.current_round);
  elsif p_ronda <> d.current_round then raise exception 'La ronda cambió recién: fijate de nuevo'; end if;
  if jsonb_array_length(p_cruces) = 0 or exists (select 1 from jsonb_to_recordset(p_cruces) x(p1 uuid, p2 uuid)
    where x.p1 is null or x.p1 = x.p2 or x.p1 <> all (d.seats) or (x.p2 is not null and x.p2 <> all (d.seats))) then
    raise exception 'Esos dos no están en este draft'; end if;
  delete from matches where id = any (p_sacar) and draft_id = p_draft and round = p_ronda;
  get diagnostics n = row_count;
  if n <> cardinality(p_sacar) then raise exception 'Los cruces cambiaron recién: fijate de nuevo'; end if;
  insert into matches (cubo_id, draft_id, round, p1, p2, kind, label, g1, g2, winner_id, reported_by, p1_ok, p2_ok, seed, live)
    select d.cubo_id, d.id, p_ronda, x.p1, x.p2, x.kind, case when x.kind = 'bajar' then 'Bajar ganador' end, x.g1, x.g2,
      case when x.g1 > x.g2 then x.p1 when x.g2 > x.g1 then x.p2 end, case when x.p2 is not null and x.g1 is not null then me() end,
      x.g1 is not null, x.g1 is not null, upper(substr(md5(random()::text), 1, 4)), '{"la":20,"lb":20,"pa":0,"pb":0,"ga":0,"gb":0}'
    from jsonb_to_recordset(p_cruces) x(p1 uuid, p2 uuid, kind text, g1 int, g2 int);
end $$;
revoke execute on function poner_cruces(uuid, int, uuid[], jsonb) from public, anon;
grant execute on function poner_cruces(uuid, int, uuid[], jsonb) to authenticated;

-- El aviso de "Jugás contra…" no sale para una partida que se carga ya jugada. Y se va el de la firma, que ya no existe.
create or replace function aviso_partida() returns trigger
language plpgsql security definer set search_path = public as $$
declare lbl text;
begin
  if new.is_free or new.cubo_id is null or tg_op <> 'INSERT' or (new.p2 is not null and new.g1 is not null) then return null; end if;
  lbl := case when new.is_final then 'Final' when new.kind = 'bajar' then 'Bajar ganador' else 'Ronda ' || new.round end;
  if new.p2 is null then
    perform avisar(dest_cubo(new.cubo_id, array[new.p1]), 'pairing', '⚔ ' || lbl, 'Pasás directo (bye)', '#torneo');
  else
    perform avisar(dest_cubo(new.cubo_id, array[new.p1]), 'pairing', '⚔ ' || lbl, 'Jugás contra ' || nick_de(new.p2), '#partida/' || new.id);
    perform avisar(dest_cubo(new.cubo_id, array[new.p2]), 'pairing', '⚔ ' || lbl, 'Jugás contra ' || nick_de(new.p1), '#partida/' || new.id);
  end if;
  return null;
exception when others then return null;
end $$;
