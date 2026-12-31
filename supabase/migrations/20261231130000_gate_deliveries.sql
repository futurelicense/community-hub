-- Deliveries at the gate.
--
-- Replaces the free-text "Log delivery entry": the guard records the rider's
-- name, phone and plate (blank when on foot), the company, and the unit it is
-- going to, which must be a unit someone lives in. A rider with a MyVila QR sticker
-- can be scanned instead, which fills in their registered details and refuses
-- suspended, banned or expired riders. Everyone living in the unit is told a
-- delivery is at the gate. The delivery shows as inside until the guard logs it out (or the
-- registered rider scans out), and overstays alert security once.

alter table public.estates
  add column if not exists delivery_max_minutes int not null default 15;
do $$ begin
  alter table public.estates add constraint estates_delivery_max_minutes_check
    check (delivery_max_minutes between 5 and 240);
exception when duplicate_object then null; end $$;

create table if not exists public.gate_deliveries (
  id uuid primary key default gen_random_uuid(),
  estate_id uuid not null references public.estates (id) on delete cascade,
  member_id uuid references public.estate_members (id) on delete set null,
  unit_label text not null check (length(trim(unit_label)) between 1 and 40),
  rider_id uuid references public.estate_riders (id) on delete set null,
  rider_name text not null check (length(trim(rider_name)) between 2 and 120),
  rider_phone text not null check (length(trim(rider_phone)) between 7 and 20),
  plate text check (length(plate) <= 20),
  company text check (length(company) <= 80),
  status text not null default 'inside' check (status in ('inside', 'exited')),
  entered_at timestamptz not null default now(),
  due_at timestamptz not null,
  exited_at timestamptz,
  entry_by uuid references public.estate_members (id) on delete set null,
  exit_by uuid references public.estate_members (id) on delete set null,
  overdue_alerted_at timestamptz
);
create index if not exists idx_gate_deliveries_estate on public.gate_deliveries (estate_id, status, entered_at desc);
create unique index if not exists gate_deliveries_one_inside_per_rider
  on public.gate_deliveries (rider_id) where status = 'inside' and rider_id is not null;
alter table public.gate_deliveries enable row level security;
revoke all on public.gate_deliveries from public, anon, authenticated;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.delivery_label(p_delivery public.gate_deliveries)
returns text language sql stable security definer set search_path = public as $$
  select concat_ws(' · ', p_delivery.rider_name, nullif(p_delivery.company, ''), nullif(p_delivery.plate, ''));
$$;

create or replace function private.close_delivery(p_delivery public.gate_deliveries, p_by uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_unit text := p_delivery.unit_label;
begin
  update public.gate_deliveries set status = 'exited', exited_at = now(), exit_by = p_by where id = p_delivery.id;
  insert into public.entry_logs (estate_id, who, entry_type, unit_label, direction, verified_by)
  values (p_delivery.estate_id, 'Delivery · ' || private.delivery_label(p_delivery), 'delivery', v_unit, 'out', p_by);
  return jsonb_build_object('status', 'ok',
    'message', 'Delivery exit logged after '
      || greatest(1, round(extract(epoch from now() - p_delivery.entered_at) / 60))::int || ' min.',
    'visitor', jsonb_build_object('name', 'Delivery · ' || private.delivery_label(p_delivery),
      'host_unit', v_unit, 'kind', 'delivery', 'direction', 'out'));
end;
$$;

revoke all on all functions in schema private from public, anon, authenticated;

-- Guard looks up a rider's QR before logging a delivery.
create or replace function public.lookup_rider_code(p_code text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '[[:space:]-]', '', 'g'));
  v_rider public.estate_riders%rowtype; v_tz text; v_problem text;
begin
  if coalesce(public.current_member_role()::text, '') not in ('guard', 'manager') then raise exception 'Security staff only'; end if;
  select * into v_rider from public.estate_riders where estate_id = public.current_estate_id() and sticker_code = v_code;
  if not found then
    return jsonb_build_object('status', 'unknown', 'message', 'This QR isn''t a registered rider of this estate. Enter the rider''s details instead.');
  end if;
  select timezone into v_tz from public.estates where id = v_rider.estate_id;
  v_problem := case
    when v_rider.status = 'banned' then 'This rider is banned from the estate.'
    when v_rider.status = 'suspended' then 'This rider is suspended' || coalesce(': ' || nullif(v_rider.status_reason, ''), '') || '.'
    when v_rider.expires_on < (now() at time zone v_tz)::date then 'This rider''s registration has expired.'
    when exists (select 1 from public.gate_deliveries where rider_id = v_rider.id and status = 'inside')
      or exists (select 1 from public.rider_trips where rider_id = v_rider.id and status = 'inside')
      then 'This rider is already inside.'
  end;
  return jsonb_build_object('status', case when v_problem is null then 'ok' else 'denied' end,
    'message', coalesce(v_problem, 'Registered rider verified.'), 'rider', private.rider_public_json(v_rider));
end;
$$;

-- Unit labels compare without case or spaces: "flat 4b" finds "Flat 4B".
create or replace function private.unit_key(p_label text)
returns text language sql immutable as $$
  select upper(regexp_replace(coalesce(p_label, ''), '[[:space:]]', '', 'g'));
$$;
revoke all on function private.unit_key(text) from public, anon, authenticated;

create or replace function public.guard_log_delivery(
  p_unit_label text, p_rider_name text, p_rider_phone text, p_plate text, p_company text, p_rider_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_estate_id uuid := public.current_estate_id(); v_by uuid := public.current_member_id();
  v_lookup jsonb; v_rider_id uuid; v_name text; v_phone text; v_plate text; v_minutes int;
  v_delivery public.gate_deliveries%rowtype; v_unit text; v_first uuid; v_resident record;
begin
  if coalesce(public.current_member_role()::text, '') not in ('guard', 'manager') then raise exception 'Security staff only'; end if;
  select em.unit_label, em.id into v_unit, v_first from public.estate_members em
  where em.estate_id = v_estate_id and em.role = 'resident' and em.status = 'active'
    and private.unit_key(em.unit_label) = private.unit_key(p_unit_label) and private.unit_key(p_unit_label) <> ''
  order by em.created_at limit 1;
  if v_unit is null then
    raise exception 'No one lives in unit "%" yet. Check the unit with the rider.', trim(coalesce(p_unit_label, ''));
  end if;

  if nullif(trim(coalesce(p_rider_code, '')), '') is not null then
    v_lookup := public.lookup_rider_code(p_rider_code);
    if v_lookup->>'status' <> 'ok' then raise exception '%', v_lookup->>'message'; end if;
    v_rider_id := (v_lookup->'rider'->>'id')::uuid;
    v_name := v_lookup->'rider'->>'full_name';
    v_phone := v_lookup->'rider'->>'phone';
    v_plate := v_lookup->'rider'->>'bike_plate';
  else
    v_name := trim(coalesce(p_rider_name, ''));
    v_phone := trim(coalesce(p_rider_phone, ''));
    v_plate := nullif(upper(trim(coalesce(p_plate, ''))), '');
    if length(v_name) < 2 then raise exception 'Enter the rider''s name.'; end if;
    if length(regexp_replace(v_phone, '[^0-9]', '', 'g')) < 7 then raise exception 'Enter the rider''s phone number.'; end if;
    if v_plate is not null and length(v_plate) < 3 then raise exception 'Enter the full plate number, or leave it blank if on foot.'; end if;
  end if;

  select delivery_max_minutes into v_minutes from public.estates where id = v_estate_id;
  insert into public.gate_deliveries (estate_id, member_id, unit_label, rider_id, rider_name, rider_phone, plate, company, due_at, entry_by)
  values (v_estate_id, v_first, v_unit, v_rider_id, v_name, v_phone, v_plate, nullif(trim(coalesce(p_company, '')), ''),
          now() + make_interval(mins => v_minutes), v_by)
  returning * into v_delivery;
  insert into public.entry_logs (estate_id, who, entry_type, unit_label, direction, verified_by)
  values (v_estate_id, 'Delivery · ' || private.delivery_label(v_delivery), 'delivery', v_unit, 'in', v_by);
  for v_resident in
    select em.id from public.estate_members em
    where em.estate_id = v_estate_id and em.role = 'resident' and em.status = 'active'
      and private.unit_key(em.unit_label) = private.unit_key(v_unit)
  loop
    perform public.notify_estate_member(v_resident.id, v_estate_id, 'rider_update',
      'Delivery at the gate for ' || v_unit,
      concat_ws(' · ', v_name, nullif(v_delivery.company, ''), v_plate, v_phone) || '. Tell the gate if you weren''t expecting it.',
      '/app/resident', jsonb_build_object('delivery_id', v_delivery.id));
  end loop;
  return jsonb_build_object('delivery_id', v_delivery.id, 'minutes', v_minutes,
    'message', 'Delivery for ' || v_unit || ' logged. Log it out within ' || v_minutes || ' min.');
end;
$$;

create or replace function public.guard_log_delivery_exit(p_delivery_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_delivery public.gate_deliveries%rowtype;
begin
  if coalesce(public.current_member_role()::text, '') not in ('guard', 'manager') then raise exception 'Security staff only'; end if;
  select * into v_delivery from public.gate_deliveries
  where id = p_delivery_id and estate_id = public.current_estate_id() for update;
  if not found then raise exception 'Delivery not found'; end if;
  if v_delivery.status <> 'inside' then raise exception 'This delivery has already left.'; end if;
  return private.close_delivery(v_delivery, public.current_member_id());
end;
$$;

create or replace function public.deliveries_inside()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if coalesce(public.current_member_role()::text, '') not in ('guard', 'manager') then raise exception 'Security staff only'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', d.id, 'rider_name', d.rider_name, 'rider_phone', d.rider_phone,
      'plate', d.plate, 'company', d.company, 'registered_tag', r.tag_number, 'entered_at', d.entered_at,
      'due_at', d.due_at, 'overdue', d.due_at < now(), 'unit_label', d.unit_label)
      order by d.entered_at)
    from public.gate_deliveries d left join public.estate_riders r on r.id = d.rider_id
    where d.estate_id = public.current_estate_id() and d.status = 'inside'), '[]'::jsonb);
end;
$$;

create or replace function public.flag_overdue_deliveries()
returns int language plpgsql security definer set search_path = public as $$
declare v_d record; v_staff record; v_count int := 0;
begin
  if coalesce(public.current_member_role()::text, '') not in ('guard', 'manager') then return 0; end if;
  for v_d in
    update public.gate_deliveries d set overdue_alerted_at = now()
    where d.estate_id = public.current_estate_id() and d.status = 'inside'
      and d.due_at < now() and d.overdue_alerted_at is null
    returning d.*
  loop
    for v_staff in
      select em.id, em.role from public.estate_members em
      where em.estate_id = v_d.estate_id and em.status = 'active' and em.role in ('guard', 'manager')
    loop
      perform public.notify_estate_member(v_staff.id, v_d.estate_id, 'security_alert',
        'Delivery rider has overstayed',
        concat_ws(' · ', v_d.rider_name, nullif(v_d.company, ''), nullif(v_d.plate, ''), v_d.rider_phone)
          || ' · for ' || v_d.unit_label || '. Not logged out yet.',
        case when v_staff.role = 'manager' then '/app/manager/riders' else '/app/guard' end,
        jsonb_build_object('delivery_id', v_d.id, 'kind', 'delivery_overstay'));
    end loop;
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

-- The old free-text logger stays for walk-ins and artisans, but can no longer
-- write resident or rider entries that only the gate checks should create.
create or replace function public.log_gate_entry(
  p_who text,
  p_unit_label text,
  p_entry_type entry_type default 'delivery',
  p_direction entry_direction default 'in'
)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if coalesce(public.current_member_role()::text, '') not in ('guard', 'manager') then
    raise exception 'Only security staff can log gate entries';
  end if;
  if p_entry_type::text not in ('delivery', 'artisan', 'visitor') then
    raise exception 'Use the scanner for resident and rider entries.';
  end if;
  if length(trim(coalesce(p_who, ''))) < 2 then raise exception 'Enter who is at the gate.'; end if;
  insert into public.entry_logs (estate_id, who, entry_type, unit_label, direction, verified_by)
  values (public.current_estate_id(), trim(p_who), p_entry_type, nullif(trim(coalesce(p_unit_label, '')), ''),
          p_direction, public.current_member_id())
  returning id into v_id;
  return v_id;
end;
$$;

-- Registered riders scanning out after a delivery.
create or replace function public.verify_gate_code(p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '[[:space:]-]', '', 'g'));
  v_estate_id uuid; v_member_id uuid;
  v_rider public.estate_riders%rowtype; v_trip public.rider_trips%rowtype;
  v_request public.rider_requests%rowtype; v_block text; v_started jsonb; v_call_in boolean;
  v_delivery public.gate_deliveries%rowtype;
begin
  v_estate_id := public.current_estate_id();
  v_member_id := public.current_member_id();
  if v_member_id is null or public.current_member_role() not in ('guard', 'manager') then
    return public.verify_visitor_code(p_code);
  end if;
  select * into v_rider from public.estate_riders where estate_id = v_estate_id and sticker_code = v_code for update;
  if not found then return public.verify_visitor_code(p_code); end if;

  -- Leaving: always allowed, even for a rider suspended while inside.
  select * into v_trip from public.rider_trips where rider_id = v_rider.id and status = 'inside' for update;
  if found then
    update public.rider_trips set status = 'exited', exited_at = now(), exit_by = v_member_id where id = v_trip.id;
    insert into public.entry_logs (estate_id, who, entry_type, unit_label, direction, code, verified_by)
    values (v_estate_id, 'Rider ' || v_rider.tag_number || ' · ' || v_rider.full_name, 'rider',
            (select unit_label from public.estate_members where id = v_trip.member_id), 'out', v_rider.sticker_code, v_member_id);
    return jsonb_build_object('status', 'ok',
      'message', 'Rider ' || v_rider.tag_number || ' exit logged after '
        || greatest(1, round(extract(epoch from now() - v_trip.entered_at) / 60))::int || ' min.',
      'visitor', jsonb_build_object('name', 'Rider ' || v_rider.tag_number || ' · ' || v_rider.full_name,
        'host_unit', (select unit_label from public.estate_members where id = v_trip.member_id),
        'kind', 'rider', 'direction', 'out'),
      'rider', private.rider_public_json(v_rider));
  end if;

  -- A registered rider leaving after a delivery.
  select * into v_delivery from public.gate_deliveries
  where rider_id = v_rider.id and status = 'inside' for update;
  if found then
    return private.close_delivery(v_delivery, v_member_id)
      || jsonb_build_object('rider', private.rider_public_json(v_rider));
  end if;

  v_block := private.rider_entry_block(v_rider);
  if v_block is not null then
    return jsonb_build_object('status', 'denied', 'message', v_block, 'rider', private.rider_public_json(v_rider));
  end if;

  select riders_enabled and rider_call_in_enabled into v_call_in from public.estates where id = v_estate_id;

  -- A resident inside asked for this rider, or for any registered rider.
  if v_call_in then
    select * into v_request from public.rider_requests
    where estate_id = v_estate_id and source = 'resident' and status = 'approved' and expires_at > now()
      and (rider_id = v_rider.id or rider_id is null)
    order by (rider_id is null), created_at limit 1 for update skip locked;
    if found then
      update public.rider_requests set status = 'used', decided_at = now(), rider_id = v_rider.id where id = v_request.id;
      v_started := private.start_rider_trip(v_rider, v_request.member_id, 'called', v_request.id, v_member_id);
      perform public.notify_estate_member(v_request.member_id, v_estate_id, 'rider_update',
        'Rider ' || v_rider.tag_number || ' is on the way',
        v_rider.full_name || ' entered the estate for your request.', '/app/riders',
        jsonb_build_object('request_id', v_request.id, 'rider_id', v_rider.id));
      return jsonb_build_object('status', 'ok',
        'message', 'Entry approved: requested by ' || coalesce(private.member_label(v_request.member_id), 'a resident')
          || '. Must leave within ' || (v_started->>'minutes') || ' min.',
        'visitor', jsonb_build_object('name', 'Rider ' || v_rider.tag_number || ' · ' || v_rider.full_name,
          'host_unit', (select unit_label from public.estate_members where id = v_request.member_id),
          'kind', 'rider', 'direction', 'in'),
        'rider', private.rider_public_json(v_rider));
    end if;
  end if;

  return jsonb_build_object('status', 'rider_needs_reason',
    'message', case when v_call_in
      then 'No resident has asked for this rider. Confirm the resident on the bike, or ask a resident.'
      else 'Bikes come in only with a resident on board. Confirm who the resident is.' end,
    'rider', private.rider_public_json(v_rider),
    'call_in_enabled', v_call_in);
end;
$$;


revoke all on function public.lookup_rider_code(text) from public, anon;
revoke all on function public.guard_log_delivery(text, text, text, text, text, text) from public, anon;
revoke all on function public.guard_log_delivery_exit(uuid) from public, anon;
revoke all on function public.deliveries_inside() from public, anon;
revoke all on function public.flag_overdue_deliveries() from public, anon;
revoke all on function public.log_gate_entry(text, text, entry_type, entry_direction) from public, anon;
revoke all on function public.verify_gate_code(text) from public, anon;
grant execute on function public.lookup_rider_code(text) to authenticated;
grant execute on function public.guard_log_delivery(text, text, text, text, text, text) to authenticated;
grant execute on function public.guard_log_delivery_exit(uuid) to authenticated;
grant execute on function public.deliveries_inside() to authenticated;
grant execute on function public.flag_overdue_deliveries() to authenticated;
grant execute on function public.log_gate_entry(text, text, entry_type, entry_direction) to authenticated;
grant execute on function public.verify_gate_code(text) to authenticated;
