-- Visitor gate passes: separate single-use entry and exit codes + QRs

alter table public.visitors
  add column if not exists exit_code text;

create unique index if not exists idx_visitors_estate_exit_code
  on public.visitors (estate_id, exit_code)
  where exit_code is not null;

-- Backfill exit codes for existing invites (UPDATE only — never insert rows)
do $$
declare
  r record;
  v_exit text;
  v_attempt int;
  v_updated int;
begin
  for r in select id, code from public.visitors where exit_code is null loop
    v_updated := 0;
    for v_attempt in 1..24 loop
      v_exit := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
      if v_exit = upper(r.code) then
        continue;
      end if;
      update public.visitors
      set exit_code = v_exit
      where id = r.id
        and exit_code is null;
      get diagnostics v_updated = row_count;
      if v_updated = 1 then
        exit;
      end if;
    end loop;
    if v_updated <> 1 then
      raise warning 'Could not assign exit_code for visitor %', r.id;
    end if;
  end loop;
end $$;

create or replace function public.verify_visitor_code(p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_visitor public.visitors%rowtype;
  v_other public.visitors%rowtype;
  v_sticker public.vehicle_stickers%rowtype;
  v_member_id uuid;
  v_estate_id uuid;
  v_estate_name text;
  v_other_estate_name text;
  v_direction entry_direction;
  v_next_status visitor_status;
  v_entry_id uuid;
  v_normalized text;
  v_resident_name text;
  v_unit text;
  v_code_kind text;
  v_scanned_code text;
begin
  v_normalized := upper(trim(p_code));
  if v_normalized is null or length(v_normalized) < 4 then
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
  select name into v_estate_name from public.estates where id = v_estate_id;

  v_code_kind := null;
  select * into v_visitor
  from public.visitors v
  where v.estate_id = v_estate_id and upper(v.code) = v_normalized;
  if found then
    v_code_kind := 'entry';
    v_scanned_code := v_visitor.code;
  else
    select * into v_visitor
    from public.visitors v
    where v.estate_id = v_estate_id and upper(v.exit_code) = v_normalized;
    if found then
      v_code_kind := 'exit';
      v_scanned_code := v_visitor.exit_code;
    end if;
  end if;

  if v_code_kind is null then
    select * into v_sticker from public.vehicle_stickers vs
    where vs.estate_id = v_estate_id and upper(vs.sticker_code) = v_normalized and vs.status = 'active';
    if found then
      select p.full_name, em.unit_label into v_resident_name, v_unit
      from public.estate_members em
      left join public.profiles p on p.id = em.user_id
      where em.id = v_sticker.member_id;
      insert into public.entry_logs (estate_id, visitor_id, who, entry_type, unit_label, direction, code, verified_by)
      values (
        v_estate_id, null,
        coalesce(v_resident_name, 'Resident') || ' · ' || v_sticker.vehicle_plate,
        'resident', v_unit, 'in', v_sticker.sticker_code, v_member_id
      ) returning id into v_entry_id;
      return jsonb_build_object(
        'status', 'ok', 'message', 'Vehicle sticker verified.',
        'visitor', jsonb_build_object(
          'name', coalesce(v_resident_name, 'Resident'),
          'code', v_sticker.sticker_code,
          'status', 'arrived',
          'host_unit', v_unit,
          'vehicle', v_sticker.vehicle_plate,
          'kind', 'vehicle_sticker'
        )
      );
    end if;

    select v.* into v_other
    from public.visitors v
    where upper(v.code) = v_normalized or upper(v.exit_code) = v_normalized
    order by v.created_at desc
    limit 1;
    if found then
      select name into v_other_estate_name from public.estates where id = v_other.estate_id;
      return jsonb_build_object(
        'status', 'denied',
        'message', format(
          'Code belongs to "%s", not "%s".',
          coalesce(v_other_estate_name, 'another estate'),
          coalesce(v_estate_name, 'your estate')
        )
      );
    end if;
    return jsonb_build_object('status', 'denied', 'message', 'Invalid or unknown code.');
  end if;

  if now() < v_visitor.valid_from then
    return jsonb_build_object('status', 'denied', 'message', 'Invite not yet valid.');
  end if;
  if now() > v_visitor.valid_to then
    return jsonb_build_object('status', 'denied', 'message', 'Invite expired.');
  end if;

  if v_code_kind = 'entry' then
    if v_visitor.status = 'exited' then
      return jsonb_build_object('status', 'denied', 'message', 'Entry code already used. Pass is complete.');
    end if;
    if v_visitor.status = 'arrived' then
      return jsonb_build_object('status', 'denied', 'message', 'Guest is inside. Scan the exit code on their pass to let them leave.');
    end if;
    v_direction := 'in';
    v_next_status := 'arrived';
  else
    if v_visitor.status = 'exited' then
      return jsonb_build_object('status', 'denied', 'message', 'Exit code already used. Pass is complete.');
    end if;
    if v_visitor.status = 'pending' then
      return jsonb_build_object('status', 'denied', 'message', 'Guest must check in with the entry code first.');
    end if;
    v_direction := 'out';
    v_next_status := 'exited';
  end if;

  update public.visitors set status = v_next_status where id = v_visitor.id;

  insert into public.entry_logs (estate_id, visitor_id, who, entry_type, unit_label, direction, code, verified_by)
  select
    v_visitor.estate_id, v_visitor.id, v_visitor.name, 'visitor', em.unit_label, v_direction, v_scanned_code, v_member_id
  from public.estate_members em
  where em.id = v_visitor.host_member_id
  returning id into v_entry_id;

  return jsonb_build_object(
    'status', 'ok',
    'message', case when v_direction = 'in' then 'Entry approved.' else 'Exit logged. Pass is now complete.' end,
    'visitor', jsonb_build_object(
      'id', v_visitor.id,
      'name', v_visitor.name,
      'code', v_scanned_code,
      'status', v_next_status,
      'host_unit', (select unit_label from public.estate_members where id = v_visitor.host_member_id),
      'vehicle', v_visitor.vehicle,
      'kind', 'visitor',
      'direction', v_direction
    )
  );
end;
$$;
