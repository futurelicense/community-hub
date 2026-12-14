-- Estate managers: resident & guard roster, email invitations, suspend/reactivate, unit edits.
begin;

-- Shared add-member logic for platform admins and estate managers. Callers authorize.
create or replace function public.estate_add_member_internal(
  p_estate_id uuid, p_email text, p_role public.member_role, p_unit_label text
)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
  v_unit text := coalesce(nullif(trim(p_unit_label), ''), '—');
  v_user_id uuid;
  v_member_id uuid;
  v_invite_id uuid;
begin
  if p_role is null or p_role not in ('resident', 'guard') then raise exception 'Use appoint manager for managers'; end if;
  if length(v_email) > 254 or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Enter a valid email address';
  end if;
  if not exists (select 1 from public.estates where id = p_estate_id) then raise exception 'Estate not found'; end if;
  if length(v_unit) > 80 then raise exception 'Unit label is too long'; end if;

  select id into v_user_id from auth.users where lower(email) = v_email;
  if v_user_id is null then
    insert into public.estate_member_invitations(estate_id, email, role, unit_label, created_by)
    values (p_estate_id, v_email, p_role, v_unit, auth.uid())
    on conflict (estate_id, email) do update
      set role = excluded.role, unit_label = excluded.unit_label, status = 'pending',
          created_by = excluded.created_by, accepted_by = null, accepted_at = null
    returning id into v_invite_id;
    return jsonb_build_object('invited', true, 'invitation_id', v_invite_id, 'email', v_email, 'role', p_role);
  end if;

  if exists (select 1 from public.estate_members where estate_id = p_estate_id and user_id = v_user_id) then
    raise exception 'User is already a member of this estate';
  end if;
  insert into public.estate_members(estate_id, user_id, role, unit_label, household, status)
  values (p_estate_id, v_user_id, p_role, v_unit, '{}', 'active') returning id into v_member_id;
  insert into public.wallet_accounts(estate_id, member_id, balance) values (p_estate_id, v_member_id, 0);
  update public.estate_member_invitations set status = 'accepted', accepted_by = v_user_id, accepted_at = now()
  where estate_id = p_estate_id and email = v_email and status = 'pending';
  return jsonb_build_object('invited', false, 'member_id', v_member_id, 'user_id', v_user_id, 'role', p_role);
end;
$$;
revoke all on function public.estate_add_member_internal(uuid, text, public.member_role, text) from public, anon, authenticated;

create or replace function public.platform_add_member(p_estate_id uuid, p_email text, p_role public.member_role, p_unit_label text default '—')
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not coalesce(public.is_platform_admin(), false) then raise exception 'Platform admin access required'; end if;
  return public.estate_add_member_internal(p_estate_id, p_email, p_role, p_unit_label);
end;
$$;

-- Manager guard: the caller's active estate, where they are an active manager.
create or replace function public.manager_estate_id_or_raise()
returns uuid language plpgsql stable security definer set search_path = public as $$
declare v_estate uuid := public.current_estate_id();
begin
  if v_estate is null or public.current_member_role() is distinct from 'manager' then
    raise exception 'Manager access required';
  end if;
  return v_estate;
end;
$$;
revoke all on function public.manager_estate_id_or_raise() from public, anon, authenticated;

create or replace function public.manager_list_people()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_estate uuid := public.manager_estate_id_or_raise();
begin
  return jsonb_build_object(
    'members', coalesce((
      select jsonb_agg(row_to_json(t) order by t.role, t.unit_label nulls last, t.full_name)
      from (
        select em.id as member_id, em.user_id, em.role::text as role, em.unit_label, em.status,
               em.created_at, p.full_name, p.phone, u.email::text as email,
               (em.user_id = auth.uid()) as is_self,
               (em.role = 'resident' and public.is_member_service_suspended(em.id)) as service_overdue
        from public.estate_members em
        left join public.profiles p on p.id = em.user_id
        left join auth.users u on u.id = em.user_id
        where em.estate_id = v_estate
      ) t), '[]'::jsonb),
    'invitations', coalesce((
      select jsonb_agg(row_to_json(i) order by i.created_at desc)
      from (
        select id, email, role::text as role, unit_label, created_at
        from public.estate_member_invitations
        where estate_id = v_estate and status = 'pending'
      ) i), '[]'::jsonb)
  );
end;
$$;

create or replace function public.manager_add_member(p_email text, p_role public.member_role, p_unit_label text default '—')
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_estate uuid := public.manager_estate_id_or_raise();
  v_result jsonb;
begin
  v_result := public.estate_add_member_internal(v_estate, p_email, p_role, p_unit_label);
  perform public.platform_write_audit('manager.member_add', 'estate_member',
    nullif(coalesce(v_result->>'member_id', v_result->>'invitation_id'), '')::uuid, v_estate,
    jsonb_build_object('role', p_role, 'invited', v_result->'invited'));
  return v_result;
end;
$$;

create or replace function public.manager_bulk_add_members(p_rows jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_estate uuid := public.manager_estate_id_or_raise();
  v_row jsonb;
  v_result jsonb;
  v_added int := 0;
  v_invited int := 0;
  v_skipped int := 0;
  v_errors jsonb := '[]';
begin
  if jsonb_typeof(coalesce(p_rows, '[]')) <> 'array' or jsonb_array_length(coalesce(p_rows, '[]')) > 500 then
    raise exception 'Upload at most 500 rows at a time';
  end if;
  for v_row in select * from jsonb_array_elements(coalesce(p_rows, '[]'))
  loop
    begin
      v_result := public.estate_add_member_internal(v_estate, v_row->>'email',
        coalesce(nullif(v_row->>'role', ''), 'resident')::public.member_role, v_row->>'unit_label');
      if (v_result->>'invited')::boolean then v_invited := v_invited + 1; else v_added := v_added + 1; end if;
    exception when others then
      v_skipped := v_skipped + 1;
      v_errors := v_errors || jsonb_build_array(jsonb_build_object('email', v_row->>'email', 'error', sqlerrm));
    end;
  end loop;
  perform public.platform_write_audit('manager.members_bulk_add', 'estate', v_estate, v_estate,
    jsonb_build_object('added', v_added, 'invited', v_invited, 'skipped', v_skipped));
  return jsonb_build_object('added', v_added, 'invited', v_invited, 'skipped', v_skipped, 'errors', v_errors);
end;
$$;

-- Suspend/reactivate access or change unit for residents and guards (never managers or self).
create or replace function public.manager_update_member(
  p_member_id uuid, p_status text default null, p_unit_label text default null
)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_estate uuid := public.manager_estate_id_or_raise();
  v_row public.estate_members%rowtype;
  v_unit text := nullif(trim(coalesce(p_unit_label, '')), '');
begin
  select * into v_row from public.estate_members where id = p_member_id and estate_id = v_estate for update;
  if not found then raise exception 'Member not found in your estate'; end if;
  if v_row.user_id = auth.uid() then raise exception 'You cannot change your own membership'; end if;
  if v_row.role not in ('resident', 'guard') then
    raise exception 'Managers are changed by the platform admin';
  end if;
  if p_status is not null and p_status not in ('active', 'suspended') then
    raise exception 'Status must be active or suspended';
  end if;
  if v_unit is not null and length(v_unit) > 80 then raise exception 'Unit label is too long'; end if;
  if p_status is null and v_unit is null then raise exception 'Nothing to update'; end if;

  update public.estate_members
  set status = coalesce(p_status, status), unit_label = coalesce(v_unit, unit_label)
  where id = p_member_id;

  perform public.platform_write_audit('manager.member_update', 'estate_member', p_member_id, v_estate,
    jsonb_build_object('status', p_status, 'unit_label', v_unit));
  return jsonb_build_object('member_id', p_member_id);
end;
$$;

create or replace function public.manager_cancel_member_invitation(p_invitation_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_estate uuid := public.manager_estate_id_or_raise();
begin
  update public.estate_member_invitations set status = 'cancelled'
  where id = p_invitation_id and estate_id = v_estate and status = 'pending';
  if not found then raise exception 'Pending invitation not found'; end if;
  perform public.platform_write_audit('manager.invitation_cancel', 'estate_member_invitation', p_invitation_id, v_estate, '{}'::jsonb);
end;
$$;

revoke all on function public.manager_list_people() from public, anon;
revoke all on function public.manager_add_member(text, public.member_role, text) from public, anon;
revoke all on function public.manager_bulk_add_members(jsonb) from public, anon;
revoke all on function public.manager_update_member(uuid, text, text) from public, anon;
revoke all on function public.manager_cancel_member_invitation(uuid) from public, anon;
grant execute on function public.manager_list_people() to authenticated;
grant execute on function public.manager_add_member(text, public.member_role, text) to authenticated;
grant execute on function public.manager_bulk_add_members(jsonb) to authenticated;
grant execute on function public.manager_update_member(uuid, text, text) to authenticated;
grant execute on function public.manager_cancel_member_invitation(uuid) to authenticated;

commit;
