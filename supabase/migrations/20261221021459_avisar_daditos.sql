-- Daditos: invitar a una mesa por notificación. El juego no se guarda (va de celu a celu);
-- esto solo encola avisos en la cola de siempre (avisos), que respeta lo apagado y el horario de silencio.
-- Anti-spam: como mucho un aviso de Daditos por persona cada 2 minutos, y hasta 30 por vez.
create or replace function avisar_daditos(p_to uuid[], p_mesa text) returns int
language plpgsql security definer set search_path = public as $$
declare dest uuid[]; n int;
begin
  if not is_active() then return 0; end if;
  if coalesce(p_mesa, '') !~ '^dd-[a-z0-9]{4,30}$' then raise exception 'Mesa inválida'; end if;
  select coalesce(array_agg(x), '{}') into dest from (
    select distinct x from unnest(p_to) x
    where x is distinct from me()
      and not exists (select 1 from avisos a where a.member_id = x and a.kind = 'daditos' and a.created_at > now() - interval '2 minutes')
    limit 30) t;
  select count(*) into n from members m
    where m.id = any(dest) and m.status = 'active' and exists (select 1 from push_subs s where s.member_id = m.id);
  perform avisar(dest, 'daditos', '🎲 Daditos', nick_de(me()) || ' te invita a una mesa', '#daditos/' || p_mesa);
  return n;
end $$;
revoke execute on function avisar_daditos(uuid[], text) from public, anon;
grant execute on function avisar_daditos(uuid[], text) to authenticated;
