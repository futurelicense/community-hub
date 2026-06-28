-- Platform admin: cross-estate management of managers, guards, and residents.

alter table public.profiles
  add column if not exists is_platform_admin boolean not null default false;

create index if not exists idx_profiles_platform_admin
  on public.profiles (is_platform_admin)
  where is_platform_admin = true;

create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select p.is_platform_admin from public.profiles p where p.id = auth.uid()),
    false
  );
$$;

-- RLS: platform admins read across tenants
create policy "profiles_select_platform_admin" on public.profiles for select
  using (public.is_platform_admin());

create policy "profiles_update_platform_admin" on public.profiles for update
  using (public.is_platform_admin());

create policy "estates_select_platform_admin" on public.estates for select
  using (public.is_platform_admin());

create policy "members_select_platform_admin" on public.estate_members for select
  using (public.is_platform_admin());

create policy "members_update_platform_admin" on public.estate_members for update
  using (public.is_platform_admin());

create policy "members_insert_platform_admin" on public.estate_members for insert
  with check (public.is_platform_admin());

-- List all estates (platform admin)
create or replace function public.platform_list_estates()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_platform_admin() then
    raise exception 'Platform admin access required';
  end if;

  return coalesce(
    (
      select jsonb_agg(row_to_json(t) order by t.created_at desc)
      from (
        select
          e.id,
          e.name,
          e.slug,
          e.city,
          e.address,
          e.created_at,
          (select count(*)::int from public.estate_members em where em.estate_id = e.id and em.status = 'active') as member_count,
          (select count(*)::int from public.estate_members em where em.estate_id = e.id and em.role = 'manager' and em.status = 'active') as manager_count,
          (select count(*)::int from public.estate_members em where em.estate_id = e.id and em.role = 'resident' and em.status = 'active') as resident_count
        from public.estates e
      ) t
    ),
    '[]'::jsonb
  );
end;
$$;

-- Members of one estate with profile + auth email
create or replace function public.platform_list_members(p_estate_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_platform_admin() then
    raise exception 'Platform admin access required';
  end if;

  if not exists (select 1 from public.estates where id = p_estate_id) then
    raise exception 'Estate not found';
  end if;

  return coalesce(
    (
      select jsonb_agg(row_to_json(t) order by t.created_at desc)
      from (
        select
          em.id as member_id,
          em.estate_id,
          em.user_id,
          em.role,
          em.status,
          em.unit_label,
          em.created_at,
          p.full_name,
          p.phone,
          u.email::text as email
        from public.estate_members em
        join public.profiles p on p.id = em.user_id
        left join auth.users u on u.id = em.user_id
        where em.estate_id = p_estate_id
      ) t
    ),
    '[]'::jsonb
  );
end;
$$;

-- Update member role / status / unit
create or replace function public.platform_update_member(
  p_member_id uuid,
  p_role member_role default null,
  p_status text default null,
  p_unit_label text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.estate_members%rowtype;
  v_manager_count int;
begin
  if not public.is_platform_admin() then
    raise exception 'Platform admin access required';
  end if;

  select * into v_row from public.estate_members where id = p_member_id;
  if not found then raise exception 'Member not found'; end if;

  if p_role is not null and p_role = 'manager' then
    -- allowed
    null;
  end if;

  if p_role is not null and v_row.role = 'manager' and p_role <> 'manager' then
    select count(*) into v_manager_count
    from public.estate_members
    where estate_id = v_row.estate_id and role = 'manager' and status = 'active' and id <> p_member_id;
    if v_manager_count < 1 then
      raise exception 'Each estate must have at least one active manager';
    end if;
  end if;

  if p_status is not null and p_status not in ('active', 'suspended') then
    raise exception 'Status must be active or suspended';
  end if;

  update public.estate_members
  set
    role = coalesce(p_role, role),
    status = coalesce(p_status, status),
    unit_label = coalesce(p_unit_label, unit_label)
  where id = p_member_id
  returning * into v_row;

  return jsonb_build_object(
    'member_id', v_row.id,
    'role', v_row.role,
    'status', v_row.status,
    'unit_label', v_row.unit_label
  );
end;
$$;

-- Add existing auth user to estate (by email)
create or replace function public.platform_add_member(
  p_estate_id uuid,
  p_email text,
  p_role member_role,
  p_unit_label text default '—'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_member_id uuid;
  v_balance numeric := 84500;
begin
  if not public.is_platform_admin() then
    raise exception 'Platform admin access required';
  end if;

  if p_role = 'manager' then
    raise exception 'Managers should be appointed via platform_appoint_manager or estate setup';
  end if;

  if not exists (select 1 from public.estates where id = p_estate_id) then
    raise exception 'Estate not found';
  end if;

  select u.id into v_user_id from auth.users u where lower(u.email) = lower(trim(p_email));
  if not found then
    raise exception 'No account with that email. User must sign up first.';
  end if;

  if exists (
    select 1 from public.estate_members
    where estate_id = p_estate_id and user_id = v_user_id
  ) then
    raise exception 'User is already a member of this estate';
  end if;

  if p_role = 'guard' then v_balance := 0; end if;

  insert into public.estate_members (estate_id, user_id, role, unit_label, household, status)
  values (p_estate_id, v_user_id, p_role, coalesce(nullif(trim(p_unit_label), ''), '—'), '{}'::jsonb, 'active')
  returning id into v_member_id;

  insert into public.wallet_accounts (estate_id, member_id, balance)
  values (p_estate_id, v_member_id, v_balance);

  return jsonb_build_object('member_id', v_member_id, 'user_id', v_user_id, 'role', p_role);
end;
$$;

-- Promote user to estate manager (creates membership or updates role)
create or replace function public.platform_appoint_manager(
  p_estate_id uuid,
  p_email text,
  p_unit_label text default 'Management office'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_member_id uuid;
begin
  if not public.is_platform_admin() then
    raise exception 'Platform admin access required';
  end if;

  if not exists (select 1 from public.estates where id = p_estate_id) then
    raise exception 'Estate not found';
  end if;

  select u.id into v_user_id from auth.users u where lower(u.email) = lower(trim(p_email));
  if not found then
    raise exception 'No account with that email. User must sign up first.';
  end if;

  select id into v_member_id
  from public.estate_members
  where estate_id = p_estate_id and user_id = v_user_id;

  if found then
    update public.estate_members
    set role = 'manager', status = 'active', unit_label = coalesce(nullif(trim(p_unit_label), ''), unit_label)
    where id = v_member_id;
  else
    insert into public.estate_members (estate_id, user_id, role, unit_label, household, status)
    values (p_estate_id, v_user_id, 'manager', coalesce(nullif(trim(p_unit_label), ''), 'Management office'), '{}'::jsonb, 'active')
    returning id into v_member_id;

    insert into public.wallet_accounts (estate_id, member_id, balance)
    values (p_estate_id, v_member_id, 0);
  end if;

  return jsonb_build_object('member_id', v_member_id, 'user_id', v_user_id, 'role', 'manager');
end;
$$;

-- Grant / revoke platform admin (existing admins only)
create or replace function public.platform_set_admin(p_email text, p_grant boolean default true)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_admin_count int;
begin
  if not public.is_platform_admin() then
    raise exception 'Platform admin access required';
  end if;

  select u.id into v_user_id from auth.users u where lower(u.email) = lower(trim(p_email));
  if not found then raise exception 'No account with that email'; end if;

  if not p_grant and v_user_id = auth.uid() then
    raise exception 'You cannot revoke your own platform admin access';
  end if;

  if not p_grant then
    select count(*) into v_admin_count from public.profiles where is_platform_admin = true;
    if v_admin_count <= 1 then
      raise exception 'Cannot remove the last platform admin';
    end if;
  end if;

  update public.profiles set is_platform_admin = p_grant where id = v_user_id;

  return jsonb_build_object('user_id', v_user_id, 'is_platform_admin', p_grant);
end;
$$;

-- Bootstrap: grant admin@estate.com when that user exists (idempotent)
do $$
declare v_uid uuid;
begin
  select u.id into v_uid from auth.users u where lower(u.email) = 'admin@estate.com';
  if v_uid is not null then
    update public.profiles set is_platform_admin = true where id = v_uid;
  end if;
end $$;
