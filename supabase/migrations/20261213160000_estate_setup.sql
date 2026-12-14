-- Estate setup: unit registry, approval of self-started estates, manager invitations by
-- email, and household details members can edit and managers can see.
begin;

alter type public.estate_status add value if not exists 'pending';

-- ---------------------------------------------------------------------------
-- Pending estates: their managers can set up; nobody else is active there yet.
-- (Enum values added in this transaction are compared as text inside SQL functions.)
-- ---------------------------------------------------------------------------
create or replace function public.current_member_id()
returns uuid language sql stable security definer set search_path = public as $$
  select em.id
  from public.estate_members em
  join public.estates e on e.id = em.estate_id
  where em.user_id = auth.uid() and em.status = 'active'
    and (e.status::text = 'active' or (e.status::text = 'pending' and em.role = 'manager'))
  order by em.created_at desc nulls last
  limit 1;
$$;

create or replace function public.current_estate_id()
returns uuid language sql stable security definer set search_path = public as $$
  select em.estate_id
  from public.estate_members em
  join public.estates e on e.id = em.estate_id
  where em.user_id = auth.uid() and em.status = 'active'
    and (e.status::text = 'active' or (e.status::text = 'pending' and em.role = 'manager'))
  order by em.created_at desc nulls last
  limit 1;
$$;

create or replace function public.current_member_role()
returns member_role language sql stable security definer set search_path = public as $$
  select em.role
  from public.estate_members em
  join public.estates e on e.id = em.estate_id
  where em.user_id = auth.uid() and em.status = 'active'
    and (e.status::text = 'active' or (e.status::text = 'pending' and em.role = 'manager'))
  order by em.created_at desc nulls last
  limit 1;
$$;

-- ---------------------------------------------------------------------------
-- Unit registry
-- ---------------------------------------------------------------------------
create table public.estate_units (
  id uuid primary key default gen_random_uuid(),
  estate_id uuid not null references public.estates(id) on delete cascade,
  block text check (block is null or length(block) <= 60),
  label text not null check (length(trim(label)) between 1 and 80),
  created_at timestamptz not null default now()
);
create unique index estate_units_estate_label_uidx
  on public.estate_units (estate_id, lower(regexp_replace(trim(label), '\s+', ' ', 'g')));
create index estate_units_estate_idx on public.estate_units (estate_id, block, label);
alter table public.estate_units enable row level security;
revoke all on public.estate_units from public, anon, authenticated;
grant select on public.estate_units to authenticated;
grant all on public.estate_units to service_role;
create policy "estate_units_select" on public.estate_units for select
  using (estate_id = public.current_estate_id() or public.is_platform_admin());

create or replace function public.normalize_unit_label(p_label text)
returns text language sql immutable set search_path = public as $$
  select lower(regexp_replace(trim(coalesce(p_label, '')), '\s+', ' ', 'g'));
$$;

-- The registry's spelling of a unit, or the trimmed input when the estate has no registry.
-- Raises when the estate has a registry and the unit is not on it.
create or replace function public.resolve_unit_label(p_estate_id uuid, p_label text)
returns text language plpgsql stable security definer set search_path = public as $$
declare
  v_label text;
  v_input text := nullif(trim(coalesce(p_label, '')), '');
begin
  if v_input is null or v_input = '—' then return v_input; end if;
  if not exists (select 1 from public.estate_units where estate_id = p_estate_id) then
    return v_input;
  end if;
  select label into v_label from public.estate_units
  where estate_id = p_estate_id
    and public.normalize_unit_label(label) = public.normalize_unit_label(v_input);
  if v_label is null then
    raise exception 'Unit "%" is not on this estate''s unit list. Check the unit with your estate office.', v_input;
  end if;
  return v_label;
end;
$$;
revoke all on function public.resolve_unit_label(uuid, text) from public, anon, authenticated;

create or replace function public.manager_add_units(p_labels text[], p_block text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_estate uuid := public.manager_estate_id_or_raise();
  v_block text := nullif(trim(coalesce(p_block, '')), '');
  v_label text;
  v_added int := 0;
  v_skipped int := 0;
begin
  if p_labels is null or array_length(p_labels, 1) is null then raise exception 'Add at least one unit'; end if;
  if array_length(p_labels, 1) > 2000 then raise exception 'Add at most 2,000 units at a time'; end if;
  if (select count(*) from public.estate_units where estate_id = v_estate) + array_length(p_labels, 1) > 10000 then
    raise exception 'An estate can have at most 10,000 units';
  end if;
  foreach v_label in array p_labels loop
    v_label := regexp_replace(trim(coalesce(v_label, '')), '\s+', ' ', 'g');
    if v_label = '' or length(v_label) > 80 then v_skipped := v_skipped + 1; continue; end if;
    insert into public.estate_units (estate_id, block, label) values (v_estate, v_block, v_label)
    on conflict do nothing;
    if found then v_added := v_added + 1; else v_skipped := v_skipped + 1; end if;
  end loop;
  perform public.platform_write_audit('manager.units_add', 'estate', v_estate, v_estate,
    jsonb_build_object('added', v_added, 'skipped', v_skipped, 'block', v_block));
  return jsonb_build_object('added', v_added, 'skipped', v_skipped);
end;
$$;

create or replace function public.manager_delete_unit(p_unit_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_estate uuid := public.manager_estate_id_or_raise();
  v_unit public.estate_units%rowtype;
begin
  select * into v_unit from public.estate_units where id = p_unit_id and estate_id = v_estate;
  if not found then raise exception 'Unit not found'; end if;
  if exists (select 1 from public.estate_members where estate_id = v_estate and status = 'active'
             and role = 'resident'
             and public.normalize_unit_label(unit_label) = public.normalize_unit_label(v_unit.label)) then
    raise exception 'Unit % still has residents. Move or suspend them first.', v_unit.label;
  end if;
  delete from public.estate_units where id = p_unit_id;
  perform public.platform_write_audit('manager.unit_delete', 'estate_unit', p_unit_id, v_estate,
    jsonb_build_object('label', v_unit.label));
end;
$$;

-- Units with their active residents, for the manager's unit list.
create or replace function public.manager_list_units()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_estate uuid := public.manager_estate_id_or_raise();
begin
  return coalesce((
    select jsonb_agg(row_to_json(t) order by t.block nulls last, t.label)
    from (
      select u.id, u.block, u.label,
        coalesce((
          select jsonb_agg(coalesce(nullif(p.full_name, ''), 'Resident') order by p.full_name)
          from public.estate_members em left join public.profiles p on p.id = em.user_id
          where em.estate_id = v_estate and em.status = 'active' and em.role = 'resident'
            and public.normalize_unit_label(em.unit_label) = public.normalize_unit_label(u.label)
        ), '[]'::jsonb) as residents
      from public.estate_units u where u.estate_id = v_estate
    ) t), '[]'::jsonb);
end;
$$;

revoke all on function public.manager_add_units(text[], text) from public, anon;
revoke all on function public.manager_delete_unit(uuid) from public, anon;
revoke all on function public.manager_list_units() from public, anon;
grant execute on function public.manager_add_units(text[], text) to authenticated;
grant execute on function public.manager_delete_unit(uuid) to authenticated;
grant execute on function public.manager_list_units() to authenticated;

-- Join: pending estates are not open yet; units must be on the registry when there is one.
create or replace function public.join_estate(
  p_slug text,
  p_unit_label text,
  p_household jsonb default '{}',
  p_role member_role default 'resident',
  p_invite_code text default null
)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_estate public.estates%rowtype;
  v_invite public.estate_invites%rowtype;
  v_member_id uuid;
  v_code text := upper(trim(coalesce(p_invite_code, '')));
  v_unit text;
  v_matches int;
begin
  if auth.uid() is null then raise exception 'Not authenticated'; end if;
  if p_role is null or p_role not in ('resident', 'guard') then
    raise exception 'Managers must complete estate setup instead';
  end if;

  if nullif(trim(coalesce(p_slug, '')), '') is null then
    -- No estate link name: find the estate from the invite code (codes are random, so a
    -- code normally belongs to exactly one estate).
    if v_code = '' then raise exception 'Invite code is required for this estate'; end if;
    select count(distinct estate_id) into v_matches from public.estate_invites where upper(code) = v_code;
    if v_matches = 0 then raise exception 'Invalid or expired invite code for this estate'; end if;
    if v_matches > 1 then
      raise exception 'This invite code is used by more than one estate. Enter your estate link name too.';
    end if;
    select e.* into v_estate from public.estates e
    join public.estate_invites ei on ei.estate_id = e.id
    where upper(ei.code) = v_code limit 1;
  else
    select * into v_estate from public.estates where slug = lower(trim(p_slug));
    if not found then raise exception 'Estate not found'; end if;
  end if;
  if v_estate.status::text = 'pending' then
    raise exception 'This estate is still being set up. Try again once MyVila has approved it.';
  end if;
  if v_estate.status::text <> 'active' then
    raise exception 'This estate is not accepting new members right now';
  end if;

  if exists (select 1 from public.estate_members where estate_id = v_estate.id and user_id = auth.uid()) then
    raise exception 'Already a member of this estate';
  end if;

  if v_code = '' then raise exception 'Invite code is required for this estate'; end if;
  select * into v_invite from public.estate_invites
  where estate_id = v_estate.id and upper(code) = v_code
  for update;
  if not found
     or v_invite.role <> p_role
     or (v_invite.expires_at is not null and v_invite.expires_at <= now())
     or v_invite.uses_count >= v_invite.max_uses then
    raise exception 'Invalid or expired invite code for this estate';
  end if;

  if p_role = 'resident' then
    if nullif(trim(coalesce(p_unit_label, '')), '') is null then
      raise exception 'Enter your unit or house number';
    end if;
    v_unit := public.resolve_unit_label(v_estate.id, p_unit_label);
  else
    v_unit := coalesce(nullif(trim(coalesce(p_unit_label, '')), ''), 'Security');
  end if;

  if pg_column_size(coalesce(p_household, '{}')) > 16384 then raise exception 'Household details are too large'; end if;

  update public.estate_invites set uses_count = uses_count + 1 where id = v_invite.id;

  insert into public.estate_members (estate_id, user_id, role, unit_label, household)
  values (v_estate.id, auth.uid(), p_role, v_unit, coalesce(p_household, '{}'))
  returning id into v_member_id;

  insert into public.wallet_accounts (estate_id, member_id, balance) values (v_estate.id, v_member_id, 0);
  return v_member_id;
end;
$$;

-- Self-started estates wait for platform approval; their manager can set up meanwhile.
do $$
declare v_src text;
begin
  select pg_get_functiondef('public.create_estate_with_manager(text,text,text,text,jsonb,jsonb,jsonb)'::regprocedure) into v_src;
  v_src := replace(v_src,
    'coalesce(p_security_rules, ''{}''), coalesce(p_levy_config, ''{}''), ''active'')',
    'coalesce(p_security_rules, ''{}''), coalesce(p_levy_config, ''{}''), ''pending'')');
  if position('''pending'')' in v_src) = 0 then raise exception 'create_estate_with_manager patch did not apply'; end if;
  execute v_src;
end $$;

-- ---------------------------------------------------------------------------
-- Adding people: units checked against the registry
-- ---------------------------------------------------------------------------
do $$
declare v_src text;
begin
  select pg_get_functiondef('public.estate_add_member_internal(uuid,text,public.member_role,text)'::regprocedure) into v_src;
  v_src := replace(v_src,
    'if length(v_unit) > 80 then raise exception ''Unit label is too long''; end if;',
    'if length(v_unit) > 80 then raise exception ''Unit label is too long''; end if;
  if p_role = ''resident'' and v_unit <> ''—'' then v_unit := public.resolve_unit_label(p_estate_id, v_unit); end if;');
  if position('resolve_unit_label' in v_src) = 0 then raise exception 'estate_add_member_internal patch did not apply'; end if;
  execute v_src;

  select pg_get_functiondef('public.manager_update_member(uuid,text,text)'::regprocedure) into v_src;
  v_src := replace(v_src,
    'if p_status is null and v_unit is null then raise exception ''Nothing to update''; end if;',
    'if p_status is null and v_unit is null then raise exception ''Nothing to update''; end if;
  if v_unit is not null and v_row.role = ''resident'' then v_unit := public.resolve_unit_label(v_estate, v_unit); end if;');
  if position('resolve_unit_label' in v_src) = 0 then raise exception 'manager_update_member patch did not apply'; end if;
  execute v_src;
end $$;

-- ---------------------------------------------------------------------------
-- Managers can be invited before they have an account
-- ---------------------------------------------------------------------------
alter table public.estate_member_invitations drop constraint estate_member_invitations_role_check;
alter table public.estate_member_invitations
  add constraint estate_member_invitations_role_check check (role in ('resident', 'guard', 'manager'));

create or replace function public.platform_appoint_manager(
  p_estate_id uuid, p_email text, p_unit_label text default 'Management office'
)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
  v_unit text := coalesce(nullif(trim(p_unit_label), ''), 'Management office');
  v_user_id uuid;
  v_member_id uuid;
  v_invite_id uuid;
begin
  if not coalesce(public.is_platform_admin(), false) then raise exception 'Platform admin access required'; end if;
  if not exists (select 1 from public.estates where id = p_estate_id) then raise exception 'Estate not found'; end if;
  if length(v_email) > 254 or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Enter a valid email address';
  end if;

  select id into v_user_id from auth.users where lower(email) = v_email;
  if v_user_id is null then
    insert into public.estate_member_invitations (estate_id, email, role, unit_label, created_by)
    values (p_estate_id, v_email, 'manager', v_unit, auth.uid())
    on conflict (estate_id, email) do update
      set role = 'manager', unit_label = excluded.unit_label, status = 'pending',
          created_by = excluded.created_by, accepted_by = null, accepted_at = null
    returning id into v_invite_id;
    perform public.platform_write_audit('manager.invite', 'estate_member_invitation', v_invite_id, p_estate_id,
      jsonb_build_object('email', v_email));
    return jsonb_build_object('invited', true, 'invitation_id', v_invite_id, 'email', v_email, 'role', 'manager');
  end if;

  select id into v_member_id from public.estate_members where estate_id = p_estate_id and user_id = v_user_id;
  if found then
    update public.estate_members set role = 'manager', status = 'active', unit_label = v_unit where id = v_member_id;
  else
    insert into public.estate_members (estate_id, user_id, role, unit_label, household, status)
    values (p_estate_id, v_user_id, 'manager', v_unit, '{}', 'active') returning id into v_member_id;
    insert into public.wallet_accounts (estate_id, member_id, balance) values (p_estate_id, v_member_id, 0);
  end if;
  update public.estate_member_invitations set status = 'accepted', accepted_by = v_user_id, accepted_at = now()
  where estate_id = p_estate_id and email = v_email and status = 'pending';
  perform public.platform_write_audit('manager.appoint', 'estate_member', v_member_id, p_estate_id,
    jsonb_build_object('email', v_email));
  return jsonb_build_object('invited', false, 'member_id', v_member_id, 'user_id', v_user_id, 'role', 'manager');
end;
$$;

-- ---------------------------------------------------------------------------
-- Household details: the member edits their own; managers see them on the roster
-- ---------------------------------------------------------------------------
create or replace function public.get_my_household()
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(household, '{}'::jsonb) from public.estate_members where id = public.current_member_id();
$$;

create or replace function public.update_my_household(p_household jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare v_member uuid := public.current_member_id();
begin
  if v_member is null then raise exception 'No active estate membership'; end if;
  if p_household is null or jsonb_typeof(p_household) <> 'object' then raise exception 'Invalid household details'; end if;
  if pg_column_size(p_household) > 16384 then raise exception 'Household details are too large'; end if;
  update public.estate_members set household = p_household where id = v_member;
end;
$$;

revoke all on function public.get_my_household() from public, anon;
revoke all on function public.update_my_household(jsonb) from public, anon;
grant execute on function public.get_my_household() to authenticated;
grant execute on function public.update_my_household(jsonb) to authenticated;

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
               (em.role = 'resident' and public.is_member_service_suspended(em.id)) as service_overdue,
               case when em.role = 'resident' then coalesce(em.household, '{}'::jsonb) else '{}'::jsonb end as household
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
        where estate_id = v_estate and status = 'pending' and role in ('resident', 'guard')
      ) i), '[]'::jsonb)
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Incidents can be closed: staff mark them resolved once dealt with
-- ---------------------------------------------------------------------------
create or replace function public.resolve_incident(p_incident_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not coalesce(public.is_estate_staff(), false) then
    raise exception 'Only security staff can resolve incidents';
  end if;
  update public.security_incidents
  set status = 'resolved',
      acknowledged_at = coalesce(acknowledged_at, now()),
      acknowledged_by = coalesce(acknowledged_by, public.current_member_id())
  where id = p_incident_id and estate_id = public.current_estate_id() and status <> 'resolved';
  if not found then raise exception 'Incident not found or already resolved'; end if;
end;
$$;
revoke all on function public.resolve_incident(uuid) from public, anon;
grant execute on function public.resolve_incident(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Managers edit their estate's details, house rules and contacts
-- ---------------------------------------------------------------------------
create or replace function public.manager_update_estate(
  p_name text, p_address text, p_city text, p_rules text,
  p_contact_phone text default null, p_contact_email text default null
)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_estate uuid := public.manager_estate_id_or_raise();
  v_name text := trim(coalesce(p_name, ''));
  v_email text := nullif(lower(trim(coalesce(p_contact_email, ''))), '');
  v_phone text := nullif(trim(coalesce(p_contact_phone, '')), '');
begin
  if v_name = '' or length(v_name) > 120 then raise exception 'Enter the estate name (up to 120 characters)'; end if;
  if length(coalesce(p_address, '')) > 300 then raise exception 'Address is too long'; end if;
  if length(coalesce(p_city, '')) > 80 then raise exception 'City is too long'; end if;
  if length(coalesce(p_rules, '')) > 4000 then raise exception 'House rules are too long (4,000 characters at most)'; end if;
  if v_phone is not null and length(v_phone) > 32 then raise exception 'Contact phone is too long'; end if;
  if v_email is not null and v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Enter a valid contact email';
  end if;

  update public.estates set
    name = v_name,
    address = nullif(trim(coalesce(p_address, '')), ''),
    city = coalesce(nullif(trim(coalesce(p_city, '')), ''), city),
    security_rules = coalesce(security_rules, '{}'::jsonb)
      || jsonb_build_object('rules', coalesce(trim(p_rules), '')),
    branding = coalesce(branding, '{}'::jsonb)
      || jsonb_build_object('support_phone', to_jsonb(v_phone), 'support_email', to_jsonb(v_email))
  where id = v_estate;

  perform public.platform_write_audit('manager.estate_update', 'estate', v_estate, v_estate, '{}'::jsonb);
end;
$$;
revoke all on function public.manager_update_estate(text, text, text, text, text, text) from public, anon;
grant execute on function public.manager_update_estate(text, text, text, text, text, text) to authenticated;

commit;
