-- Incidents (panic + reports), wallet P2P send, Paystack top-up references

alter type txn_kind add value if not exists 'transfer';

create type incident_type as enum ('incident', 'panic');
create type incident_status as enum ('open', 'acknowledged', 'resolved');

create table public.security_incidents (
  id uuid primary key default gen_random_uuid(),
  estate_id uuid not null references public.estates (id) on delete cascade,
  reported_by uuid not null references public.estate_members (id) on delete cascade,
  incident_type incident_type not null,
  severity text not null default 'normal',
  title text not null,
  description text,
  location text,
  status incident_status not null default 'open',
  created_at timestamptz not null default now(),
  acknowledged_at timestamptz,
  acknowledged_by uuid references public.estate_members (id) on delete set null
);

create index idx_incidents_estate_created on public.security_incidents (estate_id, created_at desc);
create index idx_incidents_open on public.security_incidents (estate_id, status) where status = 'open';

create table public.paystack_topup_references (
  reference text primary key,
  member_id uuid not null references public.estate_members (id) on delete cascade,
  amount numeric(12, 2) not null check (amount > 0),
  created_at timestamptz not null default now()
);

-- Report incident or panic
create or replace function public.report_security_incident(
  p_incident_type incident_type,
  p_title text,
  p_description text default null,
  p_location text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_member_id uuid;
  v_estate_id uuid;
  v_severity text;
  v_id uuid;
begin
  v_member_id := public.current_member_id();
  v_estate_id := public.current_estate_id();
  if v_member_id is null then raise exception 'Not authenticated or no estate membership'; end if;

  v_severity := case when p_incident_type = 'panic' then 'critical' else 'normal' end;

  insert into public.security_incidents (
    estate_id, reported_by, incident_type, severity, title, description, location
  )
  values (
    v_estate_id,
    v_member_id,
    p_incident_type,
    v_severity,
    coalesce(nullif(trim(p_title), ''), case when p_incident_type = 'panic' then 'PANIC ALERT' else 'Security incident' end),
    p_description,
    p_location
  )
  returning id into v_id;

  return v_id;
end;
$$;

-- Acknowledge incident (guard/manager)
create or replace function public.acknowledge_incident(p_incident_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.current_member_role() not in ('guard', 'manager') then
    raise exception 'Only security staff can acknowledge incidents';
  end if;

  update public.security_incidents
  set
    status = 'acknowledged',
    acknowledged_at = now(),
    acknowledged_by = public.current_member_id()
  where id = p_incident_id
    and estate_id = public.current_estate_id()
    and status = 'open';
end;
$$;

-- P2P wallet send within estate
create or replace function public.wallet_send(
  p_to_member_id uuid,
  p_amount numeric,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_from_member_id uuid;
  v_from_wallet public.wallet_accounts%rowtype;
  v_to_wallet public.wallet_accounts%rowtype;
  v_to_label text;
  v_from_label text;
begin
  v_from_member_id := public.current_member_id();
  if v_from_member_id is null then raise exception 'No membership'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'Amount must be positive'; end if;
  if p_to_member_id = v_from_member_id then raise exception 'Cannot send to yourself'; end if;

  select * into v_from_wallet from public.wallet_accounts where member_id = v_from_member_id;
  select * into v_to_wallet
  from public.wallet_accounts w
  join public.estate_members em on em.id = w.member_id
  where w.member_id = p_to_member_id
    and em.estate_id = public.current_estate_id();

  if not found then raise exception 'Recipient not found in your estate'; end if;
  if v_from_wallet.balance < p_amount then raise exception 'Insufficient balance'; end if;

  select coalesce(unit_label, 'Member') into v_to_label from public.estate_members where id = p_to_member_id;
  select coalesce(unit_label, 'Member') into v_from_label from public.estate_members where id = v_from_member_id;

  update public.wallet_accounts set balance = balance - p_amount where id = v_from_wallet.id;
  update public.wallet_accounts set balance = balance + p_amount where id = v_to_wallet.id;

  insert into public.wallet_transactions (wallet_id, label, amount, kind)
  values (
    v_from_wallet.id,
    'Sent to ' || v_to_label || coalesce(' · ' || nullif(trim(p_note), ''), ''),
    -p_amount,
    'transfer'
  );

  insert into public.wallet_transactions (wallet_id, label, amount, kind)
  values (
    v_to_wallet.id,
    'Received from ' || v_from_label,
    p_amount,
    'transfer'
  );

  return jsonb_build_object('balance', v_from_wallet.balance - p_amount);
end;
$$;

-- Complete Paystack top-up (idempotent by reference; verify via webhook in production)
create or replace function public.wallet_topup_paystack(p_reference text, p_amount numeric)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_member_id uuid;
  v_wallet public.wallet_accounts%rowtype;
begin
  v_member_id := public.current_member_id();
  if v_member_id is null then raise exception 'No membership'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'Invalid amount'; end if;
  if p_reference is null or length(trim(p_reference)) < 8 then raise exception 'Invalid payment reference'; end if;

  if exists (select 1 from public.paystack_topup_references where reference = trim(p_reference)) then
    raise exception 'Payment reference already used';
  end if;

  select * into v_wallet from public.wallet_accounts where member_id = v_member_id;
  if not found then raise exception 'Wallet not found'; end if;

  insert into public.paystack_topup_references (reference, member_id, amount)
  values (trim(p_reference), v_member_id, p_amount);

  update public.wallet_accounts set balance = balance + p_amount where id = v_wallet.id;

  insert into public.wallet_transactions (wallet_id, label, amount, kind, reference_id)
  values (v_wallet.id, 'Wallet top-up (Paystack)', p_amount, 'topup', null);

  return jsonb_build_object('balance', v_wallet.balance + p_amount, 'reference', trim(p_reference));
end;
$$;

alter table public.security_incidents enable row level security;
alter table public.paystack_topup_references enable row level security;

create policy "incidents_select_estate" on public.security_incidents for select
  using (estate_id = public.current_estate_id());

create policy "incidents_insert_member" on public.security_incidents for insert
  with check (
    estate_id = public.current_estate_id()
    and reported_by = public.current_member_id()
  );

create policy "incidents_update_staff" on public.security_incidents for update
  using (estate_id = public.current_estate_id() and public.is_estate_staff());

create policy "paystack_refs_select_own" on public.paystack_topup_references for select
  using (member_id = public.current_member_id());

alter publication supabase_realtime add table public.security_incidents;

-- Allow reading peer names for wallet send recipient list
create policy "profiles_select_estate_peers" on public.profiles for select
  using (
    id in (
      select em.user_id
      from public.estate_members em
      where em.estate_id = public.current_estate_id()
    )
  );
