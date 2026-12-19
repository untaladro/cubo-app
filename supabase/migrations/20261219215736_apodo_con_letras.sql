-- Un apodo tiene que tener al menos una letra de verdad: "!!!" pasaba porque norm_nick convierte ! en i.
create or replace function claim_member(p_nick text) returns members
language plpgsql security definer set search_path = public as $$
declare m members; first boolean;
begin
  if auth.uid() is null then raise exception 'no autenticado'; end if;
  select * into m from members where user_id = auth.uid();
  if found then return m; end if;
  select not exists(select 1 from members where status = 'active' and user_id is not null) into first;
  perform set_config('cubo.claim', '1', true);
  select * into m from members where lower(nick) = lower(trim(p_nick));
  if m.id is null then
    if norm_nick(p_nick) = '' or p_nick !~ '[[:alpha:]]' then raise exception 'El apodo tiene que tener letras'; end if;
    if exists(select 1 from members where norm_nick(nick) = norm_nick(p_nick)) then
      raise exception 'Ese apodo se parece demasiado a uno que ya existe'; end if;
  end if;
  if m.id is not null then
    if m.user_id is not null then raise exception 'Ese apodo ya tiene dueño'; end if;
    update members set user_id = auth.uid(), status = case when first then 'active' else 'pending' end
      where id = m.id returning * into m;
  else
    insert into members (user_id, nick, status, self_made)
      values (auth.uid(), trim(p_nick), case when first then 'active' else 'pending' end, true)
      returning * into m;
  end if;
  return m;
end $$;
