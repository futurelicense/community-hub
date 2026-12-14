-- Onboarding hardening: closed estates, estate lifecycle enforcement, invite codes, audit log.
begin;

-- 1. The audit log is written only by privileged RPCs, never directly by clients.
revoke execute on function public.platform_write_audit(text, text, uuid, uuid, jsonb)
  from public, anon, authenticated;

-- 2. Estates are created only through create_estate_with_manager / platform_create_estate.
drop policy if exists "estates_insert_authenticated" on public.estates;
revoke insert on public.estates from public, anon, authenticated;

-- 3. Invite codes are not an oracle, and only managers (or platform admins) can read them.
revoke execute on function public.validate_estate_invite(uuid, text, public.member_role)
  from public, anon, authenticated;
drop policy if exists "invites_select_estate" on public.estate_invites;

-- 4. Suspended and archived estates are locked for their members. Every estate-scoped
--    RLS policy and RPC resolves the caller's estate through these helpers.
create or replace function public.current_member_id()
returns uuid language sql stable security definer set search_path = public as $$
  select em.id
  from public.estate_members em
  join public.estates e on e.id = em.estate_id
  where em.user_id = auth.uid() and em.status = 'active' and e.status = 'active'
  order by em.created_at desc nulls last
  limit 1;
$$;

create or replace function public.current_estate_id()
returns uuid language sql stable security definer set search_path = public as $$
  select em.estate_id
  from public.estate_members em
  join public.estates e on e.id = em.estate_id
  where em.user_id = auth.uid() and em.status = 'active' and e.status = 'active'
  order by em.created_at desc nulls last
  limit 1;
$$;

create or replace function public.current_member_role()
returns member_role language sql stable security definer set search_path = public as $$
  select em.role
  from public.estate_members em
  join public.estates e on e.id = em.estate_id
  where em.user_id = auth.uid() and em.status = 'active' and e.status = 'active'
  order by em.created_at desc nulls last
  limit 1;
$$;

-- 5. Joining always needs a valid invite code for the requested role, and an active estate.
create or replace function public.join_estate(
  p_slug text,
  p_unit_label text,
  p_household jsonb default '{}',
  p_role member_role default 'resident',
  p_invite_code text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_estate public.estates%rowtype;
  v_invite public.estate_invites%rowtype;
  v_member_id uuid;
  v_code text := upper(trim(coalesce(p_invite_code, '')));
  v_unit text := nullif(trim(coalesce(p_unit_label, '')), '');
begin
  if auth.uid() is null then raise exception 'Not authenticated'; end if;
  if p_role is null or p_role not in ('resident', 'guard') then
    raise exception 'Managers must complete estate setup instead';
  end if;

  select * into v_estate from public.estates where slug = lower(trim(p_slug));
  if not found then raise exception 'Estate not found'; end if;
  if v_estate.status <> 'active' then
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

  if p_role = 'resident' and v_unit is null then
    raise exception 'Enter your unit or house number';
  end if;

  update public.estate_invites set uses_count = uses_count + 1 where id = v_invite.id;

  insert into public.estate_members (estate_id, user_id, role, unit_label, household)
  values (v_estate.id, auth.uid(), p_role, coalesce(v_unit, 'Security'), coalesce(p_household, '{}'))
  returning id into v_member_id;

  insert into public.wallet_accounts (estate_id, member_id, balance)
  values (v_estate.id, v_member_id, 0);

  return v_member_id;
end;
$$;

-- 6. Self-serve estate setup: validated slug, clear duplicate error, levies created atomically.
create or replace function public.create_estate_with_manager(
  p_name text,
  p_slug text,
  p_city text default 'Lagos',
  p_address text default null,
  p_layout jsonb default '{}',
  p_security_rules jsonb default '{}',
  p_levy_config jsonb default '{}'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_estate_id uuid;
  v_member_id uuid;
  v_name text := trim(coalesce(p_name, ''));
  v_slug text := lower(trim(coalesce(p_slug, '')));
  v_levy jsonb;
  v_amount numeric;
begin
  if auth.uid() is null then raise exception 'Not authenticated'; end if;
  if v_name = '' then raise exception 'Estate name is required'; end if;
  if v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(v_slug) > 60 then
    raise exception 'Estate link may only use letters, numbers and dashes';
  end if;
  if exists (select 1 from public.estates where slug = v_slug) then
    raise exception 'An estate with the link "%" already exists. Add your area or street to the name.', v_slug;
  end if;

  insert into public.estates (name, slug, city, address, layout, security_rules, levy_config, status)
  values (v_name, v_slug, coalesce(nullif(trim(p_city), ''), 'Lagos'), nullif(trim(p_address), ''),
          coalesce(p_layout, '{}'), coalesce(p_security_rules, '{}'), coalesce(p_levy_config, '{}'), 'active')
  returning id into v_estate_id;

  insert into public.estate_members (estate_id, user_id, role, unit_label)
  values (v_estate_id, auth.uid(), 'manager', 'Estate office')
  returning id into v_member_id;

  insert into public.wallet_accounts (estate_id, member_id, balance)
  values (v_estate_id, v_member_id, 0);

  for v_levy in select * from jsonb_array_elements(coalesce(p_levy_config -> 'levies', '[]'))
  loop
    continue when nullif(trim(coalesce(v_levy ->> 'name', '')), '') is null;
    begin
      v_amount := (v_levy ->> 'amount')::numeric;
    exception when others then
      raise exception 'Levy "%" needs a numeric amount', v_levy ->> 'name';
    end;
    if v_amount is null or v_amount <= 0 then
      raise exception 'Levy "%" needs an amount above zero', v_levy ->> 'name';
    end if;
    insert into public.levies (estate_id, name, amount, period)
    values (v_estate_id, trim(v_levy ->> 'name'), v_amount, nullif(trim(coalesce(v_levy ->> 'frequency', '')), ''));
  end loop;

  return v_estate_id;
end;
$$;

-- 7. Invite codes: minimum strength, no silent role changes on reuse.
create or replace function public.create_estate_invite(
  p_code text,
  p_role member_role default 'resident',
  p_max_uses int default 50,
  p_expires_days int default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_estate_id uuid := public.current_estate_id();
  v_code text := upper(trim(coalesce(p_code, '')));
begin
  if v_estate_id is null or public.current_member_role() <> 'manager' then
    raise exception 'Only estate managers can create invite codes';
  end if;
  if p_role is null or p_role not in ('resident', 'guard') then
    raise exception 'Invite codes are for residents or guards';
  end if;
  if v_code !~ '^[A-Z0-9-]{6,32}$' then
    raise exception 'Invite code must be 6-32 letters, numbers or dashes';
  end if;
  if exists (select 1 from public.estate_invites where estate_id = v_estate_id and upper(code) = v_code) then
    raise exception 'Invite code % already exists for this estate', v_code;
  end if;

  insert into public.estate_invites (estate_id, code, role, max_uses, expires_at)
  values (v_estate_id, v_code, p_role, greatest(1, coalesce(p_max_uses, 50)),
          case when p_expires_days is null then null else now() + make_interval(days => greatest(1, p_expires_days)) end)
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.platform_create_invite(
  p_estate_id uuid,
  p_code text,
  p_role member_role default 'resident',
  p_max_uses int default 50,
  p_expires_days int default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_code text := upper(trim(coalesce(p_code, '')));
  v_existing public.estate_invites%rowtype;
  v_expires timestamptz;
begin
  if not public.is_platform_admin() then raise exception 'Platform admin access required'; end if;
  if not exists (select 1 from public.estates where id = p_estate_id) then raise exception 'Estate not found'; end if;
  if p_role is null or p_role not in ('resident', 'guard') then
    raise exception 'Invite codes are for residents or guards';
  end if;
  if v_code !~ '^[A-Z0-9-]{6,32}$' then
    raise exception 'Invite code must be 6-32 letters, numbers or dashes';
  end if;

  if p_expires_days is not null then
    v_expires := now() + make_interval(days => greatest(1, p_expires_days));
  end if;

  select * into v_existing from public.estate_invites
  where estate_id = p_estate_id and upper(code) = v_code for update;

  if found then
    if v_existing.role <> p_role then
      raise exception 'Invite code % already exists as a % code', v_code, v_existing.role;
    end if;
    update public.estate_invites
    set max_uses = greatest(1, coalesce(p_max_uses, 50)), expires_at = v_expires
    where id = v_existing.id
    returning id into v_id;
  else
    insert into public.estate_invites (estate_id, code, role, max_uses, expires_at)
    values (p_estate_id, v_code, p_role, greatest(1, coalesce(p_max_uses, 50)), v_expires)
    returning id into v_id;
  end if;

  perform public.platform_write_audit(
    'invite.create', 'estate_invite', v_id, p_estate_id,
    jsonb_build_object('code', v_code, 'role', p_role)
  );
  return jsonb_build_object('id', v_id);
end;
$$;

commit;
