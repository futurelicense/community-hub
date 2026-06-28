-- Clearer visitor verify errors when code exists on another estate.
-- Prefer most recently joined membership for current_estate_id() (multi-estate users).

create or replace function public.current_member_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select em.id
  from public.estate_members em
  where em.user_id = auth.uid() and em.status = 'active'
  order by em.created_at desc nulls last
  limit 1;
$$;

create or replace function public.current_estate_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select em.estate_id
  from public.estate_members em
  where em.user_id = auth.uid() and em.status = 'active'
  order by em.created_at desc nulls last
  limit 1;
$$;

create or replace function public.current_member_role()
returns member_role
language sql
stable
security definer
set search_path = public
as $$
  select em.role
  from public.estate_members em
  where em.user_id = auth.uid() and em.status = 'active'
  order by em.created_at desc nulls last
  limit 1;
$$;

create or replace function public.verify_visitor_code(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_visitor public.visitors%rowtype;
  v_other public.visitors%rowtype;
  v_member_id uuid;
  v_estate_id uuid;
  v_estate_name text;
  v_other_estate_name text;
  v_direction entry_direction;
  v_next_status visitor_status;
  v_entry_id uuid;
  v_normalized text;
begin
  v_normalized := upper(trim(p_code));
  if v_normalized is null or length(v_normalized) < 4 then
    return jsonb_build_object('status', 'denied', 'message', 'Enter a valid 6-character visitor code.');
  end if;

  v_member_id := public.current_member_id();
  if v_member_id is null then
    return jsonb_build_object('status', 'denied', 'message', 'Not authenticated or no estate membership.');
  end if;

  if public.current_member_role() not in ('guard', 'manager') then
    return jsonb_build_object('status', 'denied', 'message', 'Only security staff can verify codes.');
  end if;

  v_estate_id := public.current_estate_id();
  select name into v_estate_name from public.estates where id = v_estate_id;

  select * into v_visitor
  from public.visitors v
  where v.estate_id = v_estate_id
    and upper(v.code) = v_normalized;

  if not found then
    select v.* into v_other
    from public.visitors v
    where upper(v.code) = v_normalized
    order by v.created_at desc
    limit 1;

    if found then
      select name into v_other_estate_name from public.estates where id = v_other.estate_id;
      return jsonb_build_object(
        'status', 'denied',
        'message',
        format(
          'This code belongs to "%s". You are scanning for "%s". The resident and guard must be on the same estate (same slug at onboarding).',
          coalesce(v_other_estate_name, 'another estate'),
          coalesce(v_estate_name, 'your estate')
        )
      );
    end if;

    return jsonb_build_object(
      'status', 'denied',
      'message', 'Invalid or unknown code. Double-check the 6 characters or ask the resident to regenerate the invite.'
    );
  end if;

  if v_visitor.status = 'exited' then
    return jsonb_build_object('status', 'denied', 'message', 'Code already used (visitor exited).');
  end if;

  if now() < v_visitor.valid_from then
    return jsonb_build_object('status', 'denied', 'message', 'Invite not yet valid.');
  end if;

  if now() > v_visitor.valid_to then
    return jsonb_build_object('status', 'denied', 'message', 'Invite has expired.');
  end if;

  if v_visitor.status = 'pending' then
    v_direction := 'in';
    v_next_status := 'arrived';
  else
    v_direction := 'out';
    v_next_status := 'exited';
  end if;

  update public.visitors set status = v_next_status where id = v_visitor.id;

  insert into public.entry_logs (estate_id, visitor_id, who, entry_type, unit_label, direction, code, verified_by)
  select
    v_visitor.estate_id,
    v_visitor.id,
    v_visitor.name,
    'visitor',
    em.unit_label,
    v_direction,
    v_visitor.code,
    v_member_id
  from public.estate_members em
  where em.id = v_visitor.host_member_id
  returning id into v_entry_id;

  return jsonb_build_object(
    'status', 'ok',
    'message', case when v_direction = 'in' then 'Entry approved.' else 'Exit logged.' end,
    'visitor', jsonb_build_object(
      'id', v_visitor.id,
      'name', v_visitor.name,
      'code', v_visitor.code,
      'status', v_next_status,
      'host_unit', (select unit_label from public.estate_members where id = v_visitor.host_member_id)
    )
  );
end;
$$;

-- Demo guard invite for Verdant Heights (join as Security at onboarding)
do $$
declare v_estate_id uuid;
begin
  select id into v_estate_id from public.estates where slug = 'verdant-heights';
  if v_estate_id is null then return; end if;
  insert into public.estate_invites (estate_id, code, role, max_uses)
  values (v_estate_id, 'VH-GUARD', 'guard', 50)
  on conflict (estate_id, code) do nothing;
end $$;
