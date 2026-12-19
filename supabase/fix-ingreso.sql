-- Arreglo: permite reclamar un apodo de la lista (Taladro, Raka…) la primera vez.
-- Pegar en Supabase → SQL Editor → Run.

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
  if found then
    if m.user_id is not null then raise exception 'Ese apodo ya tiene dueño'; end if;
    update members set user_id = auth.uid(), status = case when first then 'active' else 'pending' end
      where id = m.id returning * into m;
  else
    insert into members (user_id, nick, status)
      values (auth.uid(), trim(p_nick), case when first then 'active' else 'pending' end)
      returning * into m;
  end if;
  return m;
end $$;

create or replace function guard_member_status() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status and not is_active() and coalesce(current_setting('cubo.claim', true), '') <> '1' then
    raise exception 'Solo un miembro activo puede aprobar';
  end if;
  if new.status = 'active' and old.status <> 'active' then new.approved_by := me(); end if;
  return new;
end $$;
