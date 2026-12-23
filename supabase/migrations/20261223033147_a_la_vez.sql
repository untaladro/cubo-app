-- Varios celus tocando lo mismo en el mismo instante (encontrado en el ensayo con 6 celus a la vez).

-- 1. Dos celus sortean la misma ronda (o arman la misma final) juntos: el segundo espera al primero y ve que ya está.
-- Antes los dos revisaban a la vez, no veían nada y quedaban partidas repetidas.
create or replace function guard_match_insert() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.draft_id is not null then perform 1 from drafts where id = new.draft_id for no key update; end if;
  if new.is_final and new.cubo_id is not null then perform 1 from cubos where id = new.cubo_id for no key update; end if;
  if new.draft_id is not null and exists (
    select 1 from matches m where m.draft_id = new.draft_id and m.round = new.round
      and (m.p1 in (new.p1, new.p2) or m.p2 in (new.p1, new.p2))) then
    raise exception 'Esa ronda ya está sorteada (recargá la página)';
  end if;
  if new.is_final and exists (
    select 1 from matches m where m.cubo_id = new.cubo_id and m.is_final
      and least(m.p1, m.p2) = least(new.p1, new.p2) and greatest(m.p1, m.p2) = greatest(new.p1, new.p2)) then
    raise exception 'Esa final ya está armada (recargá la página)';
  end if;
  return new;
end $$;

-- 2. READY de todos en el mismo instante: de a uno, así siempre hay uno (y solo uno) que se entera de que completó la mesa.
create or replace function marcar_listo(p_cubo uuid, p_member uuid default null, p_pin text default null, p_listo boolean default true) returns jsonb
language plpgsql security definer set search_path = public, extensions, auth as $$
declare c cubos; caller members; target uuid; tu uuid; pin text;
begin
  select * into caller from members where user_id = auth.uid();
  if caller.id is null or caller.status <> 'active' then raise exception 'Solo un miembro activo puede marcar listo'; end if;
  select * into c from cubos where id = p_cubo for no key update;
  if c.id is null then raise exception 'No existe ese cubo'; end if;
  if c.status = 'playing' then raise exception 'El cubo ya arrancó'; end if;
  if not (c.status = 'confirmed' or (c.is_test and c.status = 'open')) then raise exception 'Primero hay que confirmar el cubo'; end if;
  if not listo_abierto(p_cubo) then raise exception 'El listo se marca el día del cubo, desde dos horas antes de que arranque'; end if;
  target := coalesce(p_member, caller.id);
  if not exists (select 1 from signups where cubo_id = p_cubo and member_id = target) then raise exception 'No está anotado en este cubo'; end if;
  if target <> caller.id then
    if p_pin is not null then
      if (select count(*) from pin_tries where member_id = target and at > now() - interval '15 minutes') >= 5 then
        raise exception 'Demasiados PIN errados: esperá 15 minutos o que lo marque en su celu';
      end if;
      pin := case when p_pin ~ '^cubo-[0-9]{4}-' then split_part(p_pin, '-', 2) else p_pin end;
      select user_id into tu from members where id = target;
      if tu is null or not pin_ok(tu, pin) then
        insert into pin_tries (member_id) values (target);
        return jsonb_build_object('res', 'mal');
      end if;
      delete from pin_tries where member_id = target;
    elsif not is_boss(p_cubo) then
      raise exception 'Cada uno se marca en su celu (o con su PIN)';
    end if;
  end if;
  perform set_config('cubo.listo', '1', true);
  update signups set ready_at = case when p_listo then coalesce(ready_at, now()) end where cubo_id = p_cubo and member_id = target;
  perform set_config('cubo.listo', '', true);
  return jsonb_build_object('res', 'ok',
    'listos', (select count(*) from signups where cubo_id = p_cubo and ready_at is not null),
    'total', (select count(*) from signups where cubo_id = p_cubo));
end $$;

-- 3. Deshacer el arranque también borra los READY. Antes quedaban todos marcados y el torneo se volvía a arrancar solo.
create or replace function reset_cubo(p_cubo uuid) returns text
language plpgsql security definer set search_path = public as $$
declare c cubos;
begin
  select * into c from cubos where id = p_cubo;
  if c.id is null then raise exception 'No existe ese cubo'; end if;
  if c.status <> 'playing' then raise exception 'Ese cubo no está en juego'; end if;
  if not is_boss(p_cubo) then raise exception 'Solo quien armó el cubo, el Admin o un moderador pueden deshacer el arranque'; end if;
  perform set_config('cubo.auto', '1', true);
  perform set_config('cubo.listo', '1', true);
  update signups set ready_at = null where cubo_id = p_cubo and ready_at is not null;
  perform set_config('cubo.listo', '', true);
  delete from matches where cubo_id = p_cubo;
  delete from drafts where cubo_id = p_cubo;
  update cubos set status = case when not is_test and day is not null and venue_id is not null then 'confirmed' else 'open' end where id = p_cubo returning * into c;
  perform set_config('cubo.auto', '', true);
  return c.status;
end $$;

-- 4. Se firma el resultado que uno está viendo: si el rival lo corrigió justo antes, avisa en vez de firmar el nuevo.
-- La app manda p_g1 y p_g2. Las versiones viejas de la app no los mandan y siguen firmando como hasta ahora.
drop function if exists sign_match(uuid, uuid, text);
create or replace function sign_match(p_match uuid, p_member uuid default null, p_pass text default null, p_g1 int default null, p_g2 int default null) returns matches
language plpgsql security definer set search_path = public, extensions, auth as $$
declare m matches; caller members; target uuid; ok boolean := false; admin_id uuid; is_mod boolean; tu uuid; pin text;
begin
  select * into caller from members where user_id = auth.uid();
  if caller.id is null or caller.status <> 'active' then raise exception 'Solo un miembro activo puede firmar'; end if;
  select * into m from matches where id = p_match for no key update;
  if m.id is null then raise exception 'No existe esa partida'; end if;
  if m.g1 is null then raise exception 'Primero hay que cargar el resultado'; end if;
  if (p_g1 is not null and p_g1 <> m.g1) or (p_g2 is not null and p_g2 <> m.g2) then
    raise exception 'El resultado cambió a %-%: miralo antes de firmar', m.g1, m.g2;
  end if;
  target := coalesce(p_member, caller.id);
  if target not in (m.p1, coalesce(m.p2, m.p1)) then raise exception 'Esa persona no juega esta partida'; end if;
  if target = caller.id then ok := true;
  elsif p_pass is not null then
    if (select count(*) from pin_tries where member_id = target and at > now() - interval '15 minutes') >= 5 then
      raise exception 'Demasiados PIN errados: esperá 15 minutos o que firme en su celu';
    end if;
    pin := case when p_pass ~ '^cubo-[0-9]{4}-' then split_part(p_pass, '-', 2) else p_pass end;
    select user_id into tu from members where id = target;
    ok := tu is not null and pin_ok(tu, pin);
    if not ok then insert into pin_tries (member_id) values (target); return null; end if;
    delete from pin_tries where member_id = target;
  else
    admin_id := current_admin();
    select exists(select 1 from settings, jsonb_array_elements_text(value) n where key = 'mods' and lower(n) = lower(caller.nick)) into is_mod;
    ok := caller.id = admin_id or is_mod;
    if not ok then raise exception 'Tiene que firmar el otro jugador (en su celu o con su PIN)'; end if;
  end if;
  perform set_config('cubo.sign', '1', true);
  update matches set p1_ok = p1_ok or target = p1, p2_ok = p2_ok or target = p2 where id = p_match returning * into m;
  return m;
end $$;
revoke execute on function sign_match(uuid, uuid, text, int, int) from public, anon;
grant execute on function sign_match(uuid, uuid, text, int, int) to authenticated;

-- 5. No se sortea la ronda siguiente si falta jugar o firmar una partida. La app ya no muestra el botón en ese caso,
-- pero a un celu desactualizado le podía faltar una partida, y sorteaba igual.
create or replace function next_round(p_draft uuid, p_expected int) returns boolean
language plpgsql security definer set search_path = public as $$
declare d drafts; ok boolean;
begin
  select * into d from drafts where id = p_draft for no key update;
  if d.id is null then raise exception 'No existe ese draft'; end if;
  if not is_active() then raise exception 'Solo miembros activos'; end if;
  if d.status <> 'playing' then raise exception 'El draft ya terminó'; end if;
  if d.current_round = p_expected then
    if not exists (select 1 from matches where draft_id = p_draft and round = p_expected) then
      raise exception 'La ronda % todavía no tiene cruces', p_expected;
    end if;
    if exists (select 1 from matches where draft_id = p_draft and round = p_expected and p2 is not null and (g1 is null or not p1_ok or not p2_ok)) then
      raise exception 'Falta jugar o firmar una partida de esta ronda';
    end if;
  end if;
  update drafts set current_round = p_expected + 1, round_started_at = now()
    where id = p_draft and current_round = p_expected and status = 'playing';
  get diagnostics ok = row_count;
  return ok;
end $$;
