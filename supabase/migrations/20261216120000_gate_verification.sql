-- Normalize legacy codes and serialize gate transitions under concurrent scans.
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
  v_normalized text := upper(regexp_replace(coalesce(p_code, ''), '[[:space:]-]', '', 'g'));
  v_resident_name text;
  v_code_kind text;
  v_scanned_code text;
begin
  if v_normalized !~ '^[A-Z0-9]{6}$' then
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
  where v.estate_id = v_estate_id and upper(v.code) = v_normalized for update;
  if found then
    v_code_kind := 'entry'; v_scanned_code := v_visitor.code;
  else
    select * into v_visitor from public.visitors v
    where v.estate_id = v_estate_id and upper(v.exit_code) = v_normalized for update;
    if found then v_code_kind := 'exit'; v_scanned_code := v_visitor.exit_code; end if;
  end if;

  if v_code_kind is null then
    select * into v_sticker from public.vehicle_stickers vs
    where vs.estate_id = v_estate_id and upper(vs.sticker_code) = v_normalized and vs.status = 'active' for update;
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
