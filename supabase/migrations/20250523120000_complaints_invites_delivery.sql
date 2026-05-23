-- Complaints, estate invite codes, delivery/guest gate logging

create table public.estate_invites (
  id uuid primary key default gen_random_uuid(),
  estate_id uuid not null references public.estates (id) on delete cascade,
  code text not null,
  role member_role not null default 'resident',
  max_uses int not null default 100,
  uses_count int not null default 0,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  unique (estate_id, code)
);

create type complaint_status as enum ('open', 'in_progress', 'resolved');

create table public.complaints (
  id uuid primary key default gen_random_uuid(),
  estate_id uuid not null references public.estates (id) on delete cascade,
  member_id uuid not null references public.estate_members (id) on delete cascade,
  title text not null,
  description text not null,
  category text not null default 'general',
  status complaint_status not null default 'open',
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index idx_complaints_estate on public.complaints (estate_id, created_at desc);

-- Validate and consume invite code
create or replace function public.validate_estate_invite(p_estate_id uuid, p_code text, p_role member_role)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_invite public.estate_invites%rowtype;
begin
  if p_code is null or trim(p_code) = '' then
    return false;
  end if;

  select * into v_invite
  from public.estate_invites
  where estate_id = p_estate_id
    and upper(code) = upper(trim(p_code))
    and role = p_role
    and (expires_at is null or expires_at > now())
    and uses_count < max_uses;

  return found;
end;
$$;

-- Replace join_estate to require invite when code provided / exists for estate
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
  v_estate_id uuid;
  v_member_id uuid;
  v_balance numeric := 84500;
begin
  if auth.uid() is null then raise exception 'Not authenticated'; end if;
  if p_role = 'manager' then raise exception 'Managers must complete estate setup instead'; end if;

  select id into v_estate_id from public.estates where slug = lower(trim(p_slug));
  if not found then raise exception 'Estate not found'; end if;

  if exists (select 1 from public.estate_members where estate_id = v_estate_id and user_id = auth.uid()) then
    raise exception 'Already a member of this estate';
  end if;

  if exists (select 1 from public.estate_invites where estate_id = v_estate_id) then
    if p_invite_code is null or trim(p_invite_code) = '' then
      raise exception 'Invite code is required for this estate';
    end if;
    if not public.validate_estate_invite(v_estate_id, p_invite_code, p_role) then
      raise exception 'Invalid or expired invite code for this estate';
    end if;
    update public.estate_invites
    set uses_count = uses_count + 1
    where estate_id = v_estate_id and upper(code) = upper(trim(p_invite_code));
  end if;

  if p_role = 'guard' then v_balance := 0; end if;

  insert into public.estate_members (estate_id, user_id, role, unit_label, household)
  values (v_estate_id, auth.uid(), p_role, p_unit_label, p_household)
  returning id into v_member_id;

  insert into public.wallet_accounts (estate_id, member_id, balance)
  values (v_estate_id, v_member_id, v_balance);

  return v_member_id;
end;
$$;

-- Manager: create invite code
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
  v_estate_id uuid;
begin
  if public.current_member_role() <> 'manager' then
    raise exception 'Only estate managers can create invite codes';
  end if;
  v_estate_id := public.current_estate_id();

  insert into public.estate_invites (estate_id, code, role, max_uses, expires_at)
  values (
    v_estate_id,
    upper(trim(p_code)),
    p_role,
    p_max_uses,
    case when p_expires_days is null then null else now() + (p_expires_days || ' days')::interval end
  )
  returning id into v_id;

  return v_id;
end;
$$;

-- Guard: log delivery / walk-in (no QR)
create or replace function public.log_gate_entry(
  p_who text,
  p_unit_label text,
  p_entry_type entry_type default 'delivery',
  p_direction entry_direction default 'in'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_member_id uuid;
begin
  if public.current_member_role() not in ('guard', 'manager') then
    raise exception 'Only security staff can log gate entries';
  end if;
  v_member_id := public.current_member_id();

  insert into public.entry_logs (estate_id, who, entry_type, unit_label, direction, verified_by)
  values (public.current_estate_id(), trim(p_who), p_entry_type, trim(p_unit_label), p_direction, v_member_id)
  returning id into v_id;

  return v_id;
end;
$$;

-- Manager: levy collection summary
create or replace function public.estate_levy_collection_summary()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_estate_id uuid;
  v_result jsonb;
begin
  if public.current_member_role() not in ('manager', 'resident') then
    raise exception 'Not authorized';
  end if;
  v_estate_id := public.current_estate_id();

  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb) into v_result
  from (
    select
      l.id,
      l.name,
      l.amount::numeric as target,
      count(lp.id)::int as payment_count,
      (count(lp.id) * l.amount)::numeric as collected
    from public.levies l
    left join public.levy_payments lp on lp.levy_id = l.id
    where l.estate_id = v_estate_id
    group by l.id, l.name, l.amount
  ) t;

  return v_result;
end;
$$;

alter table public.estate_invites enable row level security;
alter table public.complaints enable row level security;

create policy "invites_select_estate" on public.estate_invites for select
  using (estate_id = public.current_estate_id());

create policy "invites_manage_manager" on public.estate_invites for all
  using (estate_id = public.current_estate_id() and public.current_member_role() = 'manager');

create policy "complaints_select_estate" on public.complaints for select
  using (estate_id = public.current_estate_id());

create policy "complaints_insert_own" on public.complaints for insert
  with check (member_id = public.current_member_id() and estate_id = public.current_estate_id());

create policy "complaints_update_manager" on public.complaints for update
  using (estate_id = public.current_estate_id() and public.current_member_role() = 'manager');

alter publication supabase_realtime add table public.complaints;

-- Seed invite for Verdant Heights demo
do $$
declare v_estate_id uuid;
begin
  select id into v_estate_id from public.estates where slug = 'verdant-heights';
  if v_estate_id is null then return; end if;
  insert into public.estate_invites (estate_id, code, role, max_uses)
  values (v_estate_id, 'VH-9421', 'resident', 500)
  on conflict (estate_id, code) do nothing;
end $$;
