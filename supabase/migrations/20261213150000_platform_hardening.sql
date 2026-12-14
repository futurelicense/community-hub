-- Platform hardening from the December 2026 end-to-end review.
-- Numbers refer to review findings: privacy (1, 4, 7, 8), notifications (2, 3), service
-- suspension (5), gate (6, 16), orders (10), visitor passes (11), governance (12), minor items.
begin;

alter type public.notification_kind add value if not exists 'security_alert';
alter type public.txn_kind add value if not exists 'adjustment';

-- ---------------------------------------------------------------------------
-- Shared helpers
-- ---------------------------------------------------------------------------

-- Random gate code from an unambiguous 31-character alphabet (no 0/O, 1/I/L).
create or replace function public.random_gate_code(p_length int default 6)
returns text language plpgsql volatile set search_path = public as $$
declare
  v_alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  v_bytes bytea := uuid_send(gen_random_uuid()) || uuid_send(gen_random_uuid());
  v_code text := '';
  i int;
begin
  -- Skip version/variant bytes (6 and 8 of each UUID); the modulo bias over 31 symbols is negligible.
  for i in 0..31 loop
    continue when i % 16 in (6, 8);
    v_code := v_code || substr(v_alphabet, (get_byte(v_bytes, i) % length(v_alphabet)) + 1, 1);
    exit when length(v_code) >= p_length;
  end loop;
  return v_code;
end;
$$;
revoke all on function public.random_gate_code(int) from public, anon, authenticated;

-- (5) True unless the caller is a resident whose levy service is suspended.
create or replace function public.member_service_ok()
returns boolean language sql stable security definer set search_path = public as $$
  select public.current_member_id() is not null
    and not public.is_member_service_suspended(public.current_member_id());
$$;

create or replace function public.governance_enabled()
returns boolean language sql stable security definer set search_path = public as $$
  select public.current_estate_id() is not null
    and public.current_estate_module_enabled('governance');
$$;

-- (12) Separate meeting management from role management.
create or replace function public.can_manage_meetings()
returns boolean language sql stable security definer set search_path = public as $$
  select public.governance_enabled() and (
    public.current_member_role() = 'manager'
    or exists (
      select 1 from public.governance_assignments ga
      join public.governance_roles gr on gr.id = ga.governance_role_id
      where ga.member_id = public.current_member_id() and ga.active
        and gr.estate_id = public.current_estate_id() and gr.can_manage_meetings
    ));
$$;

create or replace function public.can_manage_roles()
returns boolean language sql stable security definer set search_path = public as $$
  select public.governance_enabled() and (
    public.current_member_role() = 'manager'
    or exists (
      select 1 from public.governance_assignments ga
      join public.governance_roles gr on gr.id = ga.governance_role_id
      where ga.member_id = public.current_member_id() and ga.active
        and gr.estate_id = public.current_estate_id() and gr.can_manage_roles
    ));
$$;

create or replace function public.can_manage_governance()
returns boolean language sql stable security definer set search_path = public as $$
  select public.can_manage_meetings() or public.can_manage_roles();
$$;

create or replace function public.can_access_committee_channel(p_channel_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.governance_enabled() and exists (
    select 1 from public.committee_channels cc
    where cc.id = p_channel_id
      and cc.estate_id = public.current_estate_id()
      and (
        public.current_member_role() = 'manager'
        or cc.governance_role_id is null
        or exists (
          select 1 from public.governance_assignments ga
          where ga.governance_role_id = cc.governance_role_id
            and ga.member_id = public.current_member_id() and ga.active
        )
      )
  );
$$;

-- ---------------------------------------------------------------------------
-- (2) Internal notification functions are not client-callable
-- ---------------------------------------------------------------------------
revoke execute on function public.notify_estate_member(uuid, uuid, public.notification_kind, text, text, text, jsonb) from public, anon, authenticated;
revoke execute on function public.notify_meeting_scheduled(uuid) from public, anon, authenticated;
revoke execute on function public.process_meeting_reminders() from public, anon, authenticated;
revoke execute on function public.ensure_discussion_channels_for_estate(uuid) from public, anon, authenticated;
revoke execute on function public.resolve_complaint_route(uuid, text, text) from public, anon, authenticated;

-- Members may only mark their notifications read.
drop policy if exists "notifications_update_own" on public.estate_notifications;
revoke insert, update, delete on public.estate_notifications from public, anon, authenticated;
grant update (read_at) on public.estate_notifications to authenticated;
create policy "notifications_update_own" on public.estate_notifications for update
  using (member_id = public.current_member_id())
  with check (member_id = public.current_member_id());

-- ---------------------------------------------------------------------------
-- (1, 11) Visitor passes: host or staff only; created server-side
-- ---------------------------------------------------------------------------
drop policy if exists "visitors_select_estate" on public.visitors;
drop policy if exists "visitors_insert_resident" on public.visitors;
drop policy if exists "visitors_update_staff" on public.visitors;
revoke insert, update, delete on public.visitors from public, anon, authenticated;
create policy "visitors_select_host_or_staff" on public.visitors for select
  using (
    estate_id = public.current_estate_id()
    and (host_member_id = public.current_member_id() or public.is_estate_staff())
  );

create or replace function public.create_visitor_pass(
  p_name text, p_phone text, p_vehicle text, p_valid_from timestamptz, p_valid_to timestamptz
)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_member_id uuid := public.current_member_id();
  v_estate_id uuid := public.current_estate_id();
  v_name text := trim(coalesce(p_name, ''));
  v_phone text := trim(coalesce(p_phone, ''));
  v_vehicle text := nullif(trim(coalesce(p_vehicle, '')), '');
  v_code text;
  v_exit text;
  v_row public.visitors%rowtype;
  v_attempt int;
begin
  if v_member_id is null or public.current_member_role() is distinct from 'resident' then
    raise exception 'Only residents can create visitor passes';
  end if;
  if not public.member_service_ok() then
    raise exception 'Your estate service is suspended. Pay outstanding levies to create visitor passes.';
  end if;
  if v_name = '' or length(v_name) > 120 then raise exception 'Enter the visitor''s name'; end if;
  if v_phone = '' or length(v_phone) > 32 then raise exception 'Enter the visitor''s phone number'; end if;
  if v_vehicle is not null and length(v_vehicle) > 40 then raise exception 'Vehicle details are too long'; end if;
  if p_valid_from is null or p_valid_to is null or p_valid_to <= p_valid_from then
    raise exception 'The pass must end after it starts';
  end if;
  if p_valid_from < now() - interval '1 hour' then raise exception 'The pass cannot start in the past'; end if;
  if p_valid_from > now() + interval '90 days' then raise exception 'The pass can start at most 90 days ahead'; end if;
  if p_valid_to - p_valid_from > interval '7 days' then raise exception 'A visitor pass can last at most 7 days'; end if;

  for v_attempt in 1..10 loop
    v_code := public.random_gate_code(6);
    v_exit := public.random_gate_code(6);
    continue when v_code = v_exit
      or exists (select 1 from public.visitors where estate_id = v_estate_id
                 and (code in (v_code, v_exit) or exit_code in (v_code, v_exit)))
      or exists (select 1 from public.vehicle_stickers where estate_id = v_estate_id
                 and upper(sticker_code) in (v_code, v_exit));
    begin
      insert into public.visitors (estate_id, host_member_id, name, phone, vehicle, code, exit_code,
                                   valid_from, valid_to, status)
      values (v_estate_id, v_member_id, v_name, v_phone, v_vehicle, v_code, v_exit,
              p_valid_from, p_valid_to, 'pending')
      returning * into v_row;
      return to_jsonb(v_row);
    exception when unique_violation then
      null;
    end;
  end loop;
  raise exception 'Could not generate unique visitor codes, please try again';
end;
$$;
revoke all on function public.create_visitor_pass(text, text, text, timestamptz, timestamptz) from public, anon;
grant execute on function public.create_visitor_pass(text, text, text, timestamptz, timestamptz) to authenticated;

-- ---------------------------------------------------------------------------
-- (3, 4) Incidents: reporter or staff only; panic alerts notify all guards and managers
-- ---------------------------------------------------------------------------
drop policy if exists "incidents_select_estate" on public.security_incidents;
drop policy if exists "incidents_insert_member" on public.security_incidents;
drop policy if exists "incidents_update_staff" on public.security_incidents;
revoke insert, update, delete on public.security_incidents from public, anon, authenticated;
create policy "incidents_select_reporter_or_staff" on public.security_incidents for select
  using (
    estate_id = public.current_estate_id()
    and (reported_by = public.current_member_id() or public.is_estate_staff())
  );

create or replace function public.notify_security_staff(p_incident_id uuid)
returns int language plpgsql security definer set search_path = public as $$
declare
  v_incident public.security_incidents%rowtype;
  v_reporter text;
  v_title text;
  v_body text;
  v_staff record;
  v_count int := 0;
begin
  select * into v_incident from public.security_incidents where id = p_incident_id;
  if not found then return 0; end if;

  select coalesce(nullif(p.full_name, ''), 'A resident') || coalesce(' · ' || nullif(em.unit_label, '—'), '')
  into v_reporter
  from public.estate_members em left join public.profiles p on p.id = em.user_id
  where em.id = v_incident.reported_by;

  v_title := case when v_incident.incident_type = 'panic'
    then 'PANIC ALERT: ' || coalesce(v_reporter, 'resident')
    else 'Security incident: ' || v_incident.title end;
  v_body := concat_ws(' · ',
    case when v_incident.incident_type = 'panic' then nullif(v_incident.description, '') else coalesce(v_reporter, 'Member') end,
    nullif(v_incident.location, ''),
    case when v_incident.latitude is not null then 'GPS shared' end);

  for v_staff in
    select em.id, em.role from public.estate_members em
    where em.estate_id = v_incident.estate_id and em.status = 'active'
      and em.role in ('guard', 'manager') and em.id <> v_incident.reported_by
  loop
    perform public.notify_estate_member(
      v_staff.id, v_incident.estate_id, 'security_alert', v_title, coalesce(nullif(v_body, ''), v_incident.title),
      case when v_staff.role = 'manager' then '/app/manager/operations' else '/app/security' end,
      jsonb_build_object('incident_id', v_incident.id, 'incident_type', v_incident.incident_type,
                         'severity', v_incident.severity));
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;
revoke all on function public.notify_security_staff(uuid) from public, anon, authenticated;

create or replace function public.report_security_incident(
  p_incident_type incident_type, p_title text, p_description text default null, p_location text default null,
  p_latitude double precision default null, p_longitude double precision default null
)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_member_id uuid := public.current_member_id();
  v_estate_id uuid := public.current_estate_id();
  v_id uuid;
begin
  -- Panic alerts are never blocked by levy suspension.
  if v_member_id is null then raise exception 'Not authenticated or no estate membership'; end if;
  if p_latitude is not null and (p_latitude < -90 or p_latitude > 90) then raise exception 'Invalid latitude'; end if;
  if p_longitude is not null and (p_longitude < -180 or p_longitude > 180) then raise exception 'Invalid longitude'; end if;

  insert into public.security_incidents (
    estate_id, reported_by, incident_type, severity, title, description, location, latitude, longitude
  ) values (
    v_estate_id, v_member_id, p_incident_type,
    case when p_incident_type = 'panic' then 'critical' else 'normal' end,
    left(coalesce(nullif(trim(p_title), ''), case when p_incident_type = 'panic' then 'PANIC ALERT' else 'Security incident' end), 200),
    left(p_description, 2000), left(p_location, 300), p_latitude, p_longitude
  ) returning id into v_id;

  perform public.notify_security_staff(v_id);
  return v_id;
end;
$$;

-- The 4-argument overload made shorter calls ambiguous; the 6-argument version covers it.
drop function if exists public.report_security_incident(incident_type, text, text, text);

-- ---------------------------------------------------------------------------
-- (5) Levy service suspension enforced in the database (wallet and panic stay available)
-- ---------------------------------------------------------------------------
drop policy if exists "bookings_insert" on public.artisan_bookings;
create policy "bookings_insert" on public.artisan_bookings for insert
  with check (
    member_id = public.current_member_id() and estate_id = public.current_estate_id()
    and public.current_estate_module_enabled('artisans') and public.member_service_ok()
  );

drop policy if exists "cart_all_own" on public.cart_items;
create policy "cart_select_own" on public.cart_items for select
  using (member_id = public.current_member_id());
create policy "cart_delete_own" on public.cart_items for delete
  using (member_id = public.current_member_id());
create policy "cart_insert_own" on public.cart_items for insert
  with check (member_id = public.current_member_id()
    and public.current_estate_module_enabled('marketplace') and public.member_service_ok());
create policy "cart_update_own" on public.cart_items for update
  using (member_id = public.current_member_id())
  with check (member_id = public.current_member_id()
    and public.current_estate_module_enabled('marketplace') and public.member_service_ok());

create or replace function public.can_post_discussion_channel(p_channel_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.member_service_ok() and exists (
    select 1 from public.discussion_channels c
    where c.id = p_channel_id
      and c.estate_id = public.current_estate_id()
      and public.is_discussions_enabled()
      and (
        (c.post_policy = 'all_members' and public.current_member_role() in ('resident', 'manager', 'guard'))
        or (c.post_policy = 'managers_only' and public.current_member_role() = 'manager')
      )
  );
$$;

drop policy if exists "messages_insert_channel" on public.committee_messages;
create policy "messages_insert_channel" on public.committee_messages for insert
  with check (member_id = public.current_member_id()
    and public.can_access_committee_channel(channel_id) and public.member_service_ok());

-- checkout_cart: marketplace purchases need active service.
do $$
declare v_src text;
begin
  select pg_get_functiondef('public.checkout_cart()'::regprocedure) into v_src;
  if position('member_service_ok' in v_src) = 0 then
    v_src := replace(v_src,
      'if not public.current_estate_module_enabled(''marketplace'') then',
      'if not public.member_service_ok() then raise exception ''Your estate service is suspended. Pay outstanding levies to use the marketplace.''; end if;
  if not public.current_estate_module_enabled(''marketplace'') then');
    if position('member_service_ok' in v_src) = 0 then raise exception 'checkout_cart patch did not apply'; end if;
    execute v_src;
  end if;
end $$;

-- Governance module switch enforced for reads, not just in the app.
drop policy if exists "committee_channels_select_estate" on public.committee_channels;
drop policy if exists "channels_select_estate" on public.committee_channels;
create policy "channels_select_estate" on public.committee_channels for select
  using (estate_id = public.current_estate_id() and public.governance_enabled());
drop policy if exists "channels_manage" on public.committee_channels;
create policy "channels_manage" on public.committee_channels for all
  using (estate_id = public.current_estate_id() and public.can_manage_roles())
  with check (estate_id = public.current_estate_id() and public.can_manage_roles());

drop policy if exists "meetings_select_estate" on public.estate_meetings;
create policy "meetings_select_estate" on public.estate_meetings for select
  using (estate_id = public.current_estate_id() and public.governance_enabled());
drop policy if exists "meetings_manage" on public.estate_meetings;
create policy "meetings_manage" on public.estate_meetings for all
  using (estate_id = public.current_estate_id() and public.can_manage_meetings())
  with check (estate_id = public.current_estate_id() and public.can_manage_meetings());

drop policy if exists "governance_roles_select_estate" on public.governance_roles;
create policy "governance_roles_select_estate" on public.governance_roles for select
  using (estate_id = public.current_estate_id() and public.governance_enabled());
drop policy if exists "governance_roles_manage" on public.governance_roles;
create policy "governance_roles_manage" on public.governance_roles for all
  using (estate_id = public.current_estate_id() and public.can_manage_roles())
  with check (estate_id = public.current_estate_id() and public.can_manage_roles());

drop policy if exists "governance_assignments_select_estate" on public.governance_assignments;
create policy "governance_assignments_select_estate" on public.governance_assignments for select
  using (public.governance_enabled() and exists (
    select 1 from public.governance_roles gr
    where gr.id = governance_assignments.governance_role_id and gr.estate_id = public.current_estate_id()));
drop policy if exists "governance_assignments_manage" on public.governance_assignments;
create policy "governance_assignments_manage" on public.governance_assignments for all
  using (public.can_manage_roles() and exists (
    select 1 from public.governance_roles gr
    where gr.id = governance_assignments.governance_role_id and gr.estate_id = public.current_estate_id()))
  with check (public.can_manage_roles() and exists (
    select 1 from public.governance_roles gr
    where gr.id = governance_assignments.governance_role_id and gr.estate_id = public.current_estate_id()));

drop policy if exists "action_items_select_estate" on public.meeting_action_items;
create policy "action_items_select_estate" on public.meeting_action_items for select
  using (estate_id = public.current_estate_id() and public.governance_enabled());
drop policy if exists "action_items_insert_manage" on public.meeting_action_items;
create policy "action_items_insert_manage" on public.meeting_action_items for insert
  with check (estate_id = public.current_estate_id() and public.can_manage_meetings());
drop policy if exists "action_items_delete_manage" on public.meeting_action_items;
create policy "action_items_delete_manage" on public.meeting_action_items for delete
  using (estate_id = public.current_estate_id() and public.can_manage_meetings());
drop policy if exists "action_items_update" on public.meeting_action_items;
create policy "action_items_update" on public.meeting_action_items for update
  using (estate_id = public.current_estate_id() and public.governance_enabled()
    and (public.can_manage_meetings() or assignee_member_id = public.current_member_id()))
  with check (estate_id = public.current_estate_id());

drop policy if exists "agenda_select" on public.meeting_agenda_items;
create policy "agenda_select" on public.meeting_agenda_items for select
  using (public.governance_enabled() and exists (
    select 1 from public.estate_meetings m
    where m.id = meeting_agenda_items.meeting_id and m.estate_id = public.current_estate_id()));
drop policy if exists "agenda_manage" on public.meeting_agenda_items;
create policy "agenda_manage" on public.meeting_agenda_items for all
  using (public.can_manage_meetings() and exists (
    select 1 from public.estate_meetings m
    where m.id = meeting_agenda_items.meeting_id and m.estate_id = public.current_estate_id()))
  with check (public.can_manage_meetings() and exists (
    select 1 from public.estate_meetings m
    where m.id = meeting_agenda_items.meeting_id and m.estate_id = public.current_estate_id()));

drop policy if exists "minutes_select" on public.meeting_minutes;
create policy "minutes_select" on public.meeting_minutes for select
  using (public.governance_enabled() and exists (
    select 1 from public.estate_meetings m
    where m.id = meeting_minutes.meeting_id and m.estate_id = public.current_estate_id()));
drop policy if exists "minutes_manage" on public.meeting_minutes;
create policy "minutes_manage" on public.meeting_minutes for all
  using (public.can_manage_meetings() and exists (
    select 1 from public.estate_meetings m
    where m.id = meeting_minutes.meeting_id and m.estate_id = public.current_estate_id()))
  with check (public.can_manage_meetings() and exists (
    select 1 from public.estate_meetings m
    where m.id = meeting_minutes.meeting_id and m.estate_id = public.current_estate_id()));

-- ---------------------------------------------------------------------------
-- (6, 16, minor) Gate verification
-- ---------------------------------------------------------------------------
create or replace function public.verify_visitor_code(p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_visitor public.visitors%rowtype;
  v_sticker public.vehicle_stickers%rowtype;
  v_host public.estate_members%rowtype;
  v_member_id uuid;
  v_estate_id uuid;
  v_direction entry_direction;
  v_last_direction entry_direction;
  v_next_status visitor_status;
  v_normalized text := upper(trim(coalesce(p_code, '')));
  v_resident_name text;
  v_code_kind text;
  v_scanned_code text;
begin
  if length(v_normalized) < 4 then
    return jsonb_build_object('status', 'denied', 'message', 'Enter a valid 6-character gate code.');
  end if;

  v_member_id := public.current_member_id();
  if v_member_id is null then
    return jsonb_build_object('status', 'denied', 'message', 'Not authenticated.');
  end if;
  if public.current_member_role() not in ('guard', 'manager') then
    return jsonb_build_object('status', 'denied', 'message', 'Only security staff can verify codes.');
  end if;
  v_estate_id := public.current_estate_id();

  select * into v_visitor from public.visitors v
  where v.estate_id = v_estate_id and upper(v.code) = v_normalized;
  if found then
    v_code_kind := 'entry'; v_scanned_code := v_visitor.code;
  else
    select * into v_visitor from public.visitors v
    where v.estate_id = v_estate_id and upper(v.exit_code) = v_normalized;
    if found then v_code_kind := 'exit'; v_scanned_code := v_visitor.exit_code; end if;
  end if;

  if v_code_kind is null then
    select * into v_sticker from public.vehicle_stickers vs
    where vs.estate_id = v_estate_id and upper(vs.sticker_code) = v_normalized and vs.status = 'active';
    if not found then
      -- (16) Never reveal whether a code exists in another estate.
      return jsonb_build_object('status', 'denied', 'message', 'Invalid or unknown code.');
    end if;

    select * into v_host from public.estate_members where id = v_sticker.member_id;
    if not found or v_host.status <> 'active' or v_host.estate_id <> v_estate_id then
      return jsonb_build_object('status', 'denied',
        'message', 'This sticker''s resident is suspended. Contact the estate office.');
    end if;
    select p.full_name into v_resident_name from public.profiles p where p.id = v_host.user_id;

    -- Alternate in/out for the same sticker within 24 hours; default to in.
    select el.direction into v_last_direction from public.entry_logs el
    where el.estate_id = v_estate_id and el.code = v_sticker.sticker_code and el.at > now() - interval '24 hours'
    order by el.at desc limit 1;
    v_direction := case when v_last_direction = 'in' then 'out'::entry_direction else 'in'::entry_direction end;

    insert into public.entry_logs (estate_id, visitor_id, who, entry_type, unit_label, direction, code, verified_by)
    values (v_estate_id, null, coalesce(v_resident_name, 'Resident') || ' · ' || v_sticker.vehicle_plate,
            'resident', v_host.unit_label, v_direction, v_sticker.sticker_code, v_member_id);
    return jsonb_build_object(
      'status', 'ok',
      'message', case when v_direction = 'in' then 'Vehicle sticker verified: entry.' else 'Vehicle sticker verified: exit.' end,
      'visitor', jsonb_build_object(
        'name', coalesce(v_resident_name, 'Resident'), 'code', v_sticker.sticker_code,
        'status', case when v_direction = 'in' then 'arrived' else 'exited' end,
        'host_unit', v_host.unit_label, 'vehicle', v_sticker.vehicle_plate,
        'kind', 'vehicle_sticker', 'direction', v_direction));
  end if;

  -- (6) For entry, the host must still be an active member with current service.
  -- Exits are never blocked, so a guest already inside can always leave.
  select * into v_host from public.estate_members where id = v_visitor.host_member_id;
  if v_code_kind = 'entry' and (not found or v_host.status <> 'active') then
    return jsonb_build_object('status', 'denied', 'message', 'The host''s access is suspended. Contact the estate office.');
  end if;
  if v_code_kind = 'entry' and public.is_member_service_suspended(v_host.id) then
    return jsonb_build_object('status', 'denied', 'message', 'The host''s estate service is suspended for unpaid levies.');
  end if;

  if now() < v_visitor.valid_from then
    return jsonb_build_object('status', 'denied', 'message', 'Invite not yet valid.');
  end if;
  -- Exits are always allowed so a guest is never trapped inside after the pass ends.
  if v_code_kind = 'entry' and now() > v_visitor.valid_to then
    return jsonb_build_object('status', 'denied', 'message', 'Invite expired.');
  end if;

  if v_code_kind = 'entry' then
    if v_visitor.status = 'exited' then
      return jsonb_build_object('status', 'denied', 'message', 'Entry code already used. Pass is complete.');
    end if;
    if v_visitor.status = 'arrived' then
      return jsonb_build_object('status', 'denied', 'message', 'Guest is inside. Scan the exit code on their pass to let them leave.');
    end if;
    v_direction := 'in'; v_next_status := 'arrived';
  else
    if v_visitor.status = 'exited' then
      return jsonb_build_object('status', 'denied', 'message', 'Exit code already used. Pass is complete.');
    end if;
    if v_visitor.status = 'pending' then
      return jsonb_build_object('status', 'denied', 'message', 'Guest must check in with the entry code first.');
    end if;
    v_direction := 'out'; v_next_status := 'exited';
  end if;

  update public.visitors set status = v_next_status where id = v_visitor.id;
  insert into public.entry_logs (estate_id, visitor_id, who, entry_type, unit_label, direction, code, verified_by)
  values (v_visitor.estate_id, v_visitor.id, v_visitor.name, 'visitor', v_host.unit_label, v_direction, v_scanned_code, v_member_id);

  return jsonb_build_object(
    'status', 'ok',
    'message', case when v_direction = 'in' then 'Entry approved.' else 'Exit logged. Pass is now complete.' end,
    'visitor', jsonb_build_object(
      'id', v_visitor.id, 'name', v_visitor.name, 'code', v_scanned_code, 'status', v_next_status,
      'host_unit', v_host.unit_label, 'vehicle', v_visitor.vehicle, 'kind', 'visitor', 'direction', v_direction));
end;
$$;

-- ---------------------------------------------------------------------------
-- (7) Household details and phone numbers are not readable by other members
-- ---------------------------------------------------------------------------
revoke select on public.estate_members from anon, authenticated;
grant select (id, estate_id, user_id, role, unit_label, status, created_at, service_active_until)
  on public.estate_members to authenticated;

revoke select on public.profiles from anon, authenticated;
grant select (id, full_name, avatar_url, created_at, is_platform_admin) on public.profiles to authenticated;

create or replace function public.get_my_profile()
returns jsonb language sql stable security definer set search_path = public as $$
  select to_jsonb(p) from public.profiles p where p.id = auth.uid();
$$;
revoke all on function public.get_my_profile() from public, anon;
grant execute on function public.get_my_profile() to authenticated;

-- ---------------------------------------------------------------------------
-- (8, minor) Live locations: managers and platform admins only; written via RPC only
-- ---------------------------------------------------------------------------
drop policy if exists "member_location_select_staff" on public.member_location_latest;
drop policy if exists "member_location_upsert_own" on public.member_location_latest;
revoke insert, update, delete on public.member_location_latest from public, anon, authenticated;
create policy "member_location_select_manager" on public.member_location_latest for select
  using (
    public.is_platform_admin()
    or (estate_id = public.current_estate_id() and public.current_member_role() = 'manager')
  );

-- ---------------------------------------------------------------------------
-- (10) Orders are written only by checkout and the external-order mirror
-- ---------------------------------------------------------------------------
drop policy if exists "orders_insert_own" on public.orders;
revoke insert, update, delete on public.orders from public, anon, authenticated;

create or replace function public.record_external_order(
  p_source text, p_external_order_id text, p_label text, p_total numeric,
  p_status text default null, p_metadata jsonb default '{}'
)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_member_id uuid := public.current_member_id();
  v_estate_id uuid := public.current_estate_id();
  v_external text := trim(coalesce(p_external_order_id, ''));
  v_status text := case
    when lower(coalesce(p_status, '')) in ('completed', 'delivered', 'paid') then 'completed'
    when lower(coalesce(p_status, '')) in ('cancelled', 'canceled', 'failed') then 'cancelled'
    else 'placed' end;
  v_id uuid;
begin
  if v_member_id is null then raise exception 'No active estate membership'; end if;
  if p_source not in ('oya_buy', 'oya_eat', 'oya_med', 'oya_wash', 'oya_glow') then
    raise exception 'Unknown order source';
  end if;
  if v_external = '' or length(v_external) > 100 then raise exception 'Invalid external order id'; end if;
  if p_total is null or p_total < 0 or p_total > 100000000 then raise exception 'Invalid order total'; end if;
  if pg_column_size(coalesce(p_metadata, '{}')) > 16384 then raise exception 'Order details are too large'; end if;

  insert into public.orders (estate_id, member_id, source, external_order_id, label, total, status, metadata)
  values (v_estate_id, v_member_id, p_source, v_external, left(coalesce(nullif(trim(p_label), ''), p_source), 200),
          round(p_total, 2), v_status, coalesce(p_metadata, '{}'))
  on conflict (member_id, source, external_order_id) where external_order_id is not null
  do update set label = excluded.label, total = excluded.total, status = excluded.status,
                metadata = excluded.metadata
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.record_external_order(text, text, text, numeric, text, jsonb) from public, anon;
grant execute on function public.record_external_order(text, text, text, numeric, text, jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- Minor: complaints private to reporter and handlers; changed only via RPCs
-- ---------------------------------------------------------------------------
drop policy if exists "complaints_select_estate" on public.complaints;
drop policy if exists "complaints_update_handler" on public.complaints;
drop policy if exists "complaints_update_manager" on public.complaints;
drop policy if exists "complaints_insert_member" on public.complaints;
drop policy if exists "complaints_insert_own" on public.complaints;
revoke insert, update, delete on public.complaints from public, anon, authenticated;
create policy "complaints_select_own_or_handler" on public.complaints for select
  using (
    estate_id = public.current_estate_id()
    and (member_id = public.current_member_id() or public.can_handle_complaint(id))
  );

-- Minor: admin wallet adjustments are labelled as adjustments in the ledger.
do $$
declare v_src text;
begin
  select pg_get_functiondef('public.platform_wallet_adjust(uuid,numeric,text)'::regprocedure) into v_src;
  v_src := replace(v_src, '''Platform adjustment''), p_amount, ''topup'')', '''Platform adjustment''), p_amount, ''adjustment'')');
  if position('''adjustment'')' in v_src) = 0 then raise exception 'platform_wallet_adjust patch did not apply'; end if;
  execute v_src;
end $$;

commit;
