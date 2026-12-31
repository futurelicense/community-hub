-- Community Hub: run ONCE on a new/empty Supabase project using SQL Editor.
-- Includes all application migrations and records their versions for future CLI pushes.
-- Edge Functions must be deployed separately.
do $$ begin
 if to_regclass('public.profiles') is not null then
  raise exception 'Application tables already exist. Use versioned migrations instead of this fresh-install bundle.';
 end if;
end $$;
create schema if not exists supabase_migrations;
create table if not exists supabase_migrations.schema_migrations (
 version text primary key, statements text[], name text
);


-- 20250523000000_initial_schema.sql


BEGIN;

-- ThumbIt / Community Hub — initial Supabase schema

-- Extensions
create extension if not exists "pgcrypto";

-- Enums
create type member_role as enum ('resident', 'guard', 'manager');
create type visitor_status as enum ('pending', 'arrived', 'exited');
create type entry_direction as enum ('in', 'out');
create type entry_type as enum ('visitor', 'delivery', 'artisan', 'resident');
create type txn_kind as enum ('levy', 'topup', 'marketplace', 'artisan', 'delivery');
create type booking_status as enum ('pending', 'accepted', 'in_progress', 'completed');

-- Profiles (extends auth.users)
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  phone text,
  avatar_url text,
  created_at timestamptz not null default now()
);

create table public.estates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  city text default 'Lagos',
  address text,
  layout jsonb default '{}',
  security_rules jsonb default '{}',
  levy_config jsonb default '{}',
  created_at timestamptz not null default now()
);

create table public.estate_members (
  id uuid primary key default gen_random_uuid(),
  estate_id uuid not null references public.estates (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role member_role not null,
  unit_label text,
  household jsonb default '{}',
  status text not null default 'active',
  created_at timestamptz not null default now(),
  unique (estate_id, user_id)
);

create table public.visitors (
  id uuid primary key default gen_random_uuid(),
  estate_id uuid not null references public.estates (id) on delete cascade,
  host_member_id uuid not null references public.estate_members (id) on delete cascade,
  name text not null,
  phone text not null,
  vehicle text,
  code text not null,
  valid_from timestamptz not null,
  valid_to timestamptz not null,
  status visitor_status not null default 'pending',
  created_at timestamptz not null default now(),
  unique (estate_id, code)
);

create table public.entry_logs (
  id uuid primary key default gen_random_uuid(),
  estate_id uuid not null references public.estates (id) on delete cascade,
  visitor_id uuid references public.visitors (id) on delete set null,
  who text not null,
  entry_type entry_type not null default 'visitor',
  unit_label text,
  direction entry_direction not null,
  code text,
  verified_by uuid references public.estate_members (id) on delete set null,
  at timestamptz not null default now()
);

create table public.wallet_accounts (
  id uuid primary key default gen_random_uuid(),
  estate_id uuid not null references public.estates (id) on delete cascade,
  member_id uuid not null unique references public.estate_members (id) on delete cascade,
  balance numeric(12, 2) not null default 0 check (balance >= 0),
  currency text not null default 'NGN',
  created_at timestamptz not null default now()
);

create table public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  wallet_id uuid not null references public.wallet_accounts (id) on delete cascade,
  label text not null,
  amount numeric(12, 2) not null,
  kind txn_kind not null,
  reference_id uuid,
  at timestamptz not null default now()
);

create table public.levies (
  id uuid primary key default gen_random_uuid(),
  estate_id uuid not null references public.estates (id) on delete cascade,
  name text not null,
  amount numeric(12, 2) not null,
  due_at timestamptz,
  period text,
  created_at timestamptz not null default now()
);

create table public.levy_payments (
  id uuid primary key default gen_random_uuid(),
  levy_id uuid not null references public.levies (id) on delete cascade,
  member_id uuid not null references public.estate_members (id) on delete cascade,
  transaction_id uuid references public.wallet_transactions (id) on delete set null,
  paid_at timestamptz not null default now(),
  unique (levy_id, member_id)
);

create table public.vendors (
  id uuid primary key default gen_random_uuid(),
  estate_id uuid references public.estates (id) on delete cascade,
  name text not null,
  verified boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendors (id) on delete cascade,
  name text not null,
  price numeric(12, 2) not null,
  category text not null,
  emoji text default '📦',
  unit text default 'item',
  created_at timestamptz not null default now()
);

create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.estate_members (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  qty int not null default 1 check (qty > 0),
  unique (member_id, product_id)
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  estate_id uuid not null references public.estates (id) on delete cascade,
  member_id uuid not null references public.estate_members (id) on delete cascade,
  status text not null default 'placed',
  total numeric(12, 2) not null,
  created_at timestamptz not null default now()
);

create table public.order_items (
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  qty int not null,
  unit_price numeric(12, 2) not null,
  primary key (order_id, product_id)
);

create table public.artisans (
  id uuid primary key default gen_random_uuid(),
  estate_id uuid references public.estates (id) on delete cascade,
  name text not null,
  category text not null,
  rating numeric(2, 1) not null default 4.8,
  jobs_count int not null default 0,
  rate_from numeric(12, 2) not null,
  eta text,
  distance text,
  verified boolean not null default true,
  emergency boolean not null default false,
  emoji text default '🔧',
  created_at timestamptz not null default now()
);

create table public.artisan_bookings (
  id uuid primary key default gen_random_uuid(),
  estate_id uuid not null references public.estates (id) on delete cascade,
  member_id uuid not null references public.estate_members (id) on delete cascade,
  artisan_id uuid not null references public.artisans (id) on delete cascade,
  description text,
  scheduled_for timestamptz not null,
  status booking_status not null default 'pending',
  created_at timestamptz not null default now()
);

-- Indexes
create index idx_estate_members_user on public.estate_members (user_id);
create index idx_visitors_estate on public.visitors (estate_id);
create index idx_entry_logs_estate_at on public.entry_logs (estate_id, at desc);
create index idx_wallet_tx_wallet on public.wallet_transactions (wallet_id, at desc);

-- Auth trigger: create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, 'user'), '@', 1))
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helpers for RLS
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
  limit 1;
$$;

create or replace function public.is_estate_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_member_role() in ('guard', 'manager');
$$;

-- RPC: verify visitor at gate
create or replace function public.verify_visitor_code(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_visitor public.visitors%rowtype;
  v_member_id uuid;
  v_direction entry_direction;
  v_next_status visitor_status;
  v_entry_id uuid;
begin
  v_member_id := public.current_member_id();
  if v_member_id is null then
    return jsonb_build_object('status', 'denied', 'message', 'Not authenticated or no estate membership.');
  end if;

  if public.current_member_role() not in ('guard', 'manager') then
    return jsonb_build_object('status', 'denied', 'message', 'Only security staff can verify codes.');
  end if;

  select * into v_visitor
  from public.visitors v
  where v.estate_id = public.current_estate_id()
    and upper(v.code) = upper(trim(p_code));

  if not found then
    return jsonb_build_object('status', 'denied', 'message', 'Invalid or unknown code.');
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

-- RPC: wallet top-up (demo — production should use payment webhook)
create or replace function public.wallet_topup(p_amount numeric)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_wallet public.wallet_accounts%rowtype;
  v_tx_id uuid;
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'Amount must be positive';
  end if;

  select * into v_wallet
  from public.wallet_accounts
  where member_id = public.current_member_id();

  if not found then
    raise exception 'Wallet not found';
  end if;

  update public.wallet_accounts set balance = balance + p_amount where id = v_wallet.id;

  insert into public.wallet_transactions (wallet_id, label, amount, kind)
  values (v_wallet.id, 'Wallet top-up', p_amount, 'topup')
  returning id into v_tx_id;

  return jsonb_build_object('balance', v_wallet.balance + p_amount, 'transaction_id', v_tx_id);
end;
$$;

-- RPC: pay levy
create or replace function public.wallet_pay_levy(p_levy_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_levy public.levies%rowtype;
  v_wallet public.wallet_accounts%rowtype;
  v_member_id uuid;
  v_tx_id uuid;
begin
  v_member_id := public.current_member_id();
  select * into v_levy from public.levies where id = p_levy_id and estate_id = public.current_estate_id();
  if not found then raise exception 'Levy not found'; end if;

  if exists (select 1 from public.levy_payments where levy_id = p_levy_id and member_id = v_member_id) then
    raise exception 'Levy already paid';
  end if;

  select * into v_wallet from public.wallet_accounts where member_id = v_member_id;
  if v_wallet.balance < v_levy.amount then
    raise exception 'Insufficient balance';
  end if;

  update public.wallet_accounts set balance = balance - v_levy.amount where id = v_wallet.id;

  insert into public.wallet_transactions (wallet_id, label, amount, kind, reference_id)
  values (v_wallet.id, v_levy.name, -v_levy.amount, 'levy', p_levy_id)
  returning id into v_tx_id;

  insert into public.levy_payments (levy_id, member_id, transaction_id)
  values (p_levy_id, v_member_id, v_tx_id);

  return jsonb_build_object('balance', v_wallet.balance - v_levy.amount);
end;
$$;

-- RPC: marketplace checkout
create or replace function public.checkout_cart()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_member_id uuid;
  v_wallet public.wallet_accounts%rowtype;
  v_total numeric(12, 2) := 0;
  v_order_id uuid;
  v_tx_id uuid;
  r record;
begin
  v_member_id := public.current_member_id();
  select * into v_wallet from public.wallet_accounts where member_id = v_member_id;

  select coalesce(sum(ci.qty * p.price), 0) into v_total
  from public.cart_items ci
  join public.products p on p.id = ci.product_id
  where ci.member_id = v_member_id;

  if v_total <= 0 then
    raise exception 'Cart is empty';
  end if;

  if v_wallet.balance < v_total then
    raise exception 'Insufficient wallet balance';
  end if;

  insert into public.orders (estate_id, member_id, total)
  values (public.current_estate_id(), v_member_id, v_total)
  returning id into v_order_id;

  for r in
    select ci.product_id, ci.qty, p.price, p.name
    from public.cart_items ci
    join public.products p on p.id = ci.product_id
    where ci.member_id = v_member_id
  loop
    insert into public.order_items (order_id, product_id, qty, unit_price)
    values (v_order_id, r.product_id, r.qty, r.price);
  end loop;

  update public.wallet_accounts set balance = balance - v_total where id = v_wallet.id;

  insert into public.wallet_transactions (wallet_id, label, amount, kind, reference_id)
  values (
    v_wallet.id,
    'Marketplace · ' || (select count(*)::text from public.cart_items where member_id = v_member_id) || ' items',
    -v_total,
    'marketplace',
    v_order_id
  )
  returning id into v_tx_id;

  delete from public.cart_items where member_id = v_member_id;

  return jsonb_build_object('order_id', v_order_id, 'balance', v_wallet.balance - v_total);
end;
$$;

-- RPC: create estate + manager membership + wallet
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
begin
  if auth.uid() is null then raise exception 'Not authenticated'; end if;

  insert into public.estates (name, slug, city, address, layout, security_rules, levy_config)
  values (p_name, p_slug, p_city, p_address, p_layout, p_security_rules, p_levy_config)
  returning id into v_estate_id;

  insert into public.estate_members (estate_id, user_id, role, unit_label)
  values (v_estate_id, auth.uid(), 'manager', 'Estate office')
  returning id into v_member_id;

  insert into public.wallet_accounts (estate_id, member_id, balance)
  values (v_estate_id, v_member_id, 0);

  return v_estate_id;
end;
$$;

-- RPC: join estate (resident or guard for demo estates)
create or replace function public.join_estate(
  p_slug text,
  p_unit_label text,
  p_household jsonb default '{}',
  p_role member_role default 'resident'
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

  if p_role = 'manager' then
    raise exception 'Managers must complete estate setup instead';
  end if;

  select id into v_estate_id from public.estates where slug = lower(trim(p_slug));
  if not found then raise exception 'Estate not found'; end if;

  if exists (select 1 from public.estate_members where estate_id = v_estate_id and user_id = auth.uid()) then
    raise exception 'Already a member of this estate';
  end if;

  if p_role = 'guard' then
    v_balance := 0;
  end if;

  insert into public.estate_members (estate_id, user_id, role, unit_label, household)
  values (v_estate_id, auth.uid(), p_role, p_unit_label, p_household)
  returning id into v_member_id;

  insert into public.wallet_accounts (estate_id, member_id, balance)
  values (v_estate_id, v_member_id, v_balance);

  return v_member_id;
end;
$$;

-- Enable RLS
alter table public.profiles enable row level security;
alter table public.estates enable row level security;
alter table public.estate_members enable row level security;
alter table public.visitors enable row level security;
alter table public.entry_logs enable row level security;
alter table public.wallet_accounts enable row level security;
alter table public.wallet_transactions enable row level security;
alter table public.levies enable row level security;
alter table public.levy_payments enable row level security;
alter table public.vendors enable row level security;
alter table public.products enable row level security;
alter table public.cart_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.artisans enable row level security;
alter table public.artisan_bookings enable row level security;

-- Profiles
create policy "profiles_select_own" on public.profiles for select using (id = auth.uid());
create policy "profiles_update_own" on public.profiles for update using (id = auth.uid());

-- Estates
create policy "estates_select_member" on public.estates for select
  using (id = public.current_estate_id());
create policy "estates_insert_authenticated" on public.estates for insert
  with check (auth.uid() is not null);

-- Estate members
create policy "members_select_estate" on public.estate_members for select
  using (estate_id = public.current_estate_id() or user_id = auth.uid());
create policy "members_insert_self" on public.estate_members for insert
  with check (user_id = auth.uid());

-- Visitors
create policy "visitors_select_estate" on public.visitors for select
  using (estate_id = public.current_estate_id());
create policy "visitors_insert_resident" on public.visitors for insert
  with check (
    estate_id = public.current_estate_id()
    and host_member_id = public.current_member_id()
    and public.current_member_role() = 'resident'
  );
create policy "visitors_update_staff" on public.visitors for update
  using (estate_id = public.current_estate_id() and public.is_estate_staff());

-- Entry logs
create policy "entries_select_estate" on public.entry_logs for select
  using (estate_id = public.current_estate_id());
create policy "entries_insert_staff" on public.entry_logs for insert
  with check (estate_id = public.current_estate_id() and public.is_estate_staff());

-- Wallet
create policy "wallet_select_own_or_manager" on public.wallet_accounts for select
  using (
    member_id = public.current_member_id()
    or (estate_id = public.current_estate_id() and public.current_member_role() = 'manager')
  );
create policy "wallet_update_own" on public.wallet_accounts for update
  using (member_id = public.current_member_id());

create policy "wallet_tx_select" on public.wallet_transactions for select
  using (
    wallet_id in (
      select id from public.wallet_accounts
      where member_id = public.current_member_id()
        or (estate_id = public.current_estate_id() and public.current_member_role() = 'manager')
    )
  );
create policy "wallet_tx_insert" on public.wallet_transactions for insert
  with check (
    wallet_id in (select id from public.wallet_accounts where member_id = public.current_member_id())
  );

-- Levies
create policy "levies_select_estate" on public.levies for select
  using (estate_id = public.current_estate_id());
create policy "levies_manage_manager" on public.levies for all
  using (estate_id = public.current_estate_id() and public.current_member_role() = 'manager');

create policy "levy_payments_select" on public.levy_payments for select
  using (
    member_id = public.current_member_id()
    or exists (
      select 1 from public.levies l
      where l.id = levy_id and l.estate_id = public.current_estate_id()
        and public.current_member_role() = 'manager'
    )
  );
create policy "levy_payments_insert_own" on public.levy_payments for insert
  with check (member_id = public.current_member_id());

-- Catalog (read for members)
create policy "vendors_select" on public.vendors for select
  using (estate_id is null or estate_id = public.current_estate_id());
create policy "products_select" on public.products for select using (true);

-- Cart
create policy "cart_all_own" on public.cart_items for all
  using (member_id = public.current_member_id())
  with check (member_id = public.current_member_id());

-- Orders
create policy "orders_select" on public.orders for select
  using (
    member_id = public.current_member_id()
    or (estate_id = public.current_estate_id() and public.current_member_role() = 'manager')
  );
create policy "orders_insert_own" on public.orders for insert
  with check (member_id = public.current_member_id());

create policy "order_items_select" on public.order_items for select using (true);

-- Artisans
create policy "artisans_select" on public.artisans for select
  using (estate_id is null or estate_id = public.current_estate_id());

create policy "bookings_select" on public.artisan_bookings for select
  using (
    member_id = public.current_member_id()
    or (estate_id = public.current_estate_id() and public.current_member_role() in ('manager', 'guard'))
  );
create policy "bookings_insert" on public.artisan_bookings for insert
  with check (member_id = public.current_member_id());

-- Realtime
alter publication supabase_realtime add table public.entry_logs;
alter publication supabase_realtime add table public.visitors;

-- Demo seed (Verdant Heights) — idempotent via slug
do $$
declare
  v_estate_id uuid;
  v_vendor_id uuid;
begin
  if exists (select 1 from public.estates where slug = 'verdant-heights') then
    return;
  end if;

  insert into public.estates (name, slug, city, address, layout, security_rules, levy_config)
  values (
    'Verdant Heights',
    'verdant-heights',
    'Lagos',
    'Lekki Phase 1',
    '{"blocks": 4, "units": 120}'::jsonb,
    '{"rules": "No unregistered visitors after 10 PM. Speed limit 20km/h."}'::jsonb,
    '{}'::jsonb
  )
  returning id into v_estate_id;

  insert into public.levies (estate_id, name, amount, due_at, period) values
    (v_estate_id, 'Service charge — April', 25000, now() + interval '6 days', 'April'),
    (v_estate_id, 'Security levy — Q2', 18000, now() + interval '14 days', 'Q2'),
    (v_estate_id, 'Waste & sanitation — April', 5500, now() + interval '9 days', 'April');

  insert into public.vendors (estate_id, name) values (v_estate_id, 'FreshMart') returning id into v_vendor_id;

  insert into public.products (vendor_id, name, price, category, emoji, unit) values
    (v_vendor_id, 'Premium rice (5kg)', 9500, 'Groceries', '🍚', 'bag'),
    (v_vendor_id, 'Cooking gas refill (12.5kg)', 11500, 'Gas', '🔥', 'cylinder'),
    (v_vendor_id, 'Bottled water (75cl × 12)', 3200, 'Water', '💧', 'pack'),
    (v_vendor_id, 'Paracetamol 500mg', 850, 'Pharmacy', '💊', 'pack'),
    (v_vendor_id, 'Jollof rice + chicken', 4500, 'Food', '🍛', 'plate'),
    (v_vendor_id, 'Laundry wash & fold', 6000, 'Laundry', '👕', 'load'),
    (v_vendor_id, 'Premium tomatoes (basket)', 7500, 'Groceries', '🍅', 'basket'),
    (v_vendor_id, 'Apartment deep-clean', 18000, 'Cleaning', '🧼', 'session'),
    (v_vendor_id, 'Plantain bunch', 4200, 'Groceries', '🍌', 'bunch'),
    (v_vendor_id, 'Suya combo', 3800, 'Food', '🍢', 'wrap');

  insert into public.artisans (estate_id, name, category, rating, jobs_count, rate_from, eta, distance, emergency, emoji) values
    (v_estate_id, 'Tunde Okafor', 'AC Repair', 4.9, 142, 8000, '25 min', '1.2km', true, '🧊'),
    (v_estate_id, 'Bola Adekunle', 'Plumbing', 4.8, 211, 6500, '35 min', '2.1km', true, '🔧'),
    (v_estate_id, 'Chinedu Eze', 'Electrical', 4.9, 178, 7500, '20 min', '0.8km', true, '⚡'),
    (v_estate_id, 'Funmi Ade', 'Cleaning', 5.0, 86, 12000, '1 hr', '3.4km', false, '🧽'),
    (v_estate_id, 'Kola Bamidele', 'Carpentry', 4.7, 64, 9000, '45 min', '1.8km', false, '🪚'),
    (v_estate_id, 'Ahmed Yusuf', 'Painting', 4.8, 38, 15000, 'Tomorrow', '4.0km', false, '🎨'),
    (v_estate_id, 'Segun Ola', 'Locksmith', 4.9, 92, 5500, '30 min', '1.5km', true, '🔐');

  insert into public.entry_logs (estate_id, who, entry_type, unit_label, direction, at) values
    (v_estate_id, 'Adaeze J.', 'visitor', 'Block C · 14B', 'in', now() - interval '22 minutes'),
    (v_estate_id, 'MarketGo Rider #284', 'delivery', 'Unit 7A', 'in', now() - interval '41 minutes'),
    (v_estate_id, 'Tunde O. (AC repair)', 'artisan', 'Unit 14B', 'out', now() - interval '2 hours');
end $$;


insert into supabase_migrations.schema_migrations(version,name) values ('20250523000000','initial_schema');
COMMIT;


-- 20250523100000_incidents_wallet_send_paystack.sql

alter type txn_kind add value if not exists 'transfer';

BEGIN;

-- Incidents (panic + reports), wallet P2P send, Paystack top-up references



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


insert into supabase_migrations.schema_migrations(version,name) values ('20250523100000','incidents_wallet_send_paystack');
COMMIT;


-- 20250523120000_complaints_invites_delivery.sql


BEGIN;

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


insert into supabase_migrations.schema_migrations(version,name) values ('20250523120000','complaints_invites_delivery');
COMMIT;


-- 20250523140000_verify_visitor_estate_scope.sql


BEGIN;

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


insert into supabase_migrations.schema_migrations(version,name) values ('20250523140000','verify_visitor_estate_scope');
COMMIT;


-- 20250523150000_platform_admin.sql


BEGIN;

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


insert into supabase_migrations.schema_migrations(version,name) values ('20250523150000','platform_admin');
COMMIT;


-- 20250523160000_platform_admin_console.sql


BEGIN;

-- Platform admin console: audit log, estate status, extended RPCs

create type estate_status as enum ('active', 'suspended', 'archived');

alter table public.estates
  add column if not exists status estate_status not null default 'active';

create table public.platform_audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  estate_id uuid references public.estates (id) on delete set null,
  meta jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create index idx_platform_audit_created on public.platform_audit_log (created_at desc);
create index idx_platform_audit_estate on public.platform_audit_log (estate_id, created_at desc);

alter table public.platform_audit_log enable row level security;

create policy "audit_select_platform_admin" on public.platform_audit_log for select
  using (public.is_platform_admin());

-- Internal audit writer (security definer)
create or replace function public.platform_write_audit(
  p_action text,
  p_entity_type text,
  p_entity_id uuid default null,
  p_estate_id uuid default null,
  p_meta jsonb default '{}'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare v_id uuid;
begin
  insert into public.platform_audit_log (actor_id, action, entity_type, entity_id, estate_id, meta)
  values (auth.uid(), p_action, p_entity_type, p_entity_id, p_estate_id, coalesce(p_meta, '{}'))
  returning id into v_id;
  return v_id;
end;
$$;

-- Overview KPIs
create or replace function public.platform_overview_stats()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare v_open_incidents int;
declare v_entries_24h int;
declare v_txn_volume numeric;
begin
  if not public.is_platform_admin() then raise exception 'Platform admin access required'; end if;

  select count(*)::int into v_open_incidents from public.security_incidents where status = 'open';
  select count(*)::int into v_entries_24h from public.entry_logs where at > now() - interval '24 hours';
  select coalesce(sum(abs(amount)), 0) into v_txn_volume
  from public.wallet_transactions where at > now() - interval '30 days';

  return jsonb_build_object(
    'estates_total', (select count(*)::int from public.estates),
    'estates_active', (select count(*)::int from public.estates where status = 'active'),
    'members_active', (select count(*)::int from public.estate_members where status = 'active'),
    'residents', (select count(*)::int from public.estate_members where status = 'active' and role = 'resident'),
    'guards', (select count(*)::int from public.estate_members where status = 'active' and role = 'guard'),
    'managers', (select count(*)::int from public.estate_members where status = 'active' and role = 'manager'),
    'open_incidents', v_open_incidents,
    'entries_24h', v_entries_24h,
    'txn_volume_30d', v_txn_volume,
    'platform_admins', (select count(*)::int from public.profiles where is_platform_admin = true)
  );
end;
$$;

-- Recent activity feed
create or replace function public.platform_recent_activity(p_limit int default 20)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_platform_admin() then raise exception 'Platform admin access required'; end if;

  return coalesce(
    (
      select jsonb_agg(row_to_json(t) order by t.at desc)
      from (
        select 'entry' as kind, el.id, el.estate_id, e.name as estate_name, el.who as title,
          el.entry_type::text as detail, el.at
        from public.entry_logs el
        join public.estates e on e.id = el.estate_id
        order by el.at desc
        limit greatest(1, least(p_limit, 50))
      ) t
    ),
    '[]'::jsonb
  );
end;
$$;

-- Search users
create or replace function public.platform_search_users(p_query text, p_limit int default 30)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare v_q text := lower(trim(coalesce(p_query, '')));
begin
  if not public.is_platform_admin() then raise exception 'Platform admin access required'; end if;
  if length(v_q) < 2 then return '[]'::jsonb; end if;

  return coalesce(
    (
      select jsonb_agg(row_to_json(t))
      from (
        select
          p.id as user_id,
          p.full_name,
          p.phone,
          p.is_platform_admin,
          u.email::text as email,
          p.created_at,
          (select count(*)::int from public.estate_members em where em.user_id = p.id and em.status = 'active') as membership_count
        from public.profiles p
        left join auth.users u on u.id = p.id
        where
          lower(coalesce(p.full_name, '')) like '%' || v_q || '%'
          or lower(coalesce(p.phone, '')) like '%' || v_q || '%'
          or lower(coalesce(u.email::text, '')) like '%' || v_q || '%'
        order by p.created_at desc
        limit greatest(1, least(p_limit, 100))
      ) t
    ),
    '[]'::jsonb
  );
end;
$$;

-- User detail
create or replace function public.platform_get_user(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_platform_admin() then raise exception 'Platform admin access required'; end if;

  return (
    select jsonb_build_object(
      'user', (
        select row_to_json(u) from (
          select p.id, p.full_name, p.phone, p.is_platform_admin, p.created_at, au.email::text as email
          from public.profiles p
          left join auth.users au on au.id = p.id
          where p.id = p_user_id
        ) u
      ),
      'memberships', coalesce((
        select jsonb_agg(row_to_json(m) order by m.created_at desc)
        from (
          select em.id as member_id, em.estate_id, e.name as estate_name, e.slug, em.role, em.status, em.unit_label, em.created_at,
            wa.balance as wallet_balance
          from public.estate_members em
          join public.estates e on e.id = em.estate_id
          left join public.wallet_accounts wa on wa.member_id = em.id
          where em.user_id = p_user_id
        ) m
      ), '[]'::jsonb)
    )
  );
end;
$$;

-- Cross-estate incidents
create or replace function public.platform_list_incidents(p_status incident_status default null, p_limit int default 50)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_platform_admin() then raise exception 'Platform admin access required'; end if;

  return coalesce(
    (
      select jsonb_agg(row_to_json(t) order by t.created_at desc)
      from (
        select
          si.id, si.estate_id, e.name as estate_name, si.incident_type, si.severity, si.title,
          si.description, si.location, si.status, si.created_at,
          p.full_name as reported_by_name
        from public.security_incidents si
        join public.estates e on e.id = si.estate_id
        join public.estate_members em on em.id = si.reported_by
        join public.profiles p on p.id = em.user_id
        where p_status is null or si.status = p_status
        order by si.created_at desc
        limit greatest(1, least(p_limit, 100))
      ) t
    ),
    '[]'::jsonb
  );
end;
$$;

-- Cross-estate entry log search
create or replace function public.platform_list_entry_logs(
  p_query text default null,
  p_estate_id uuid default null,
  p_limit int default 50
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare v_q text := lower(trim(coalesce(p_query, '')));
begin
  if not public.is_platform_admin() then raise exception 'Platform admin access required'; end if;

  return coalesce(
    (
      select jsonb_agg(row_to_json(t) order by t.at desc)
      from (
        select el.id, el.estate_id, e.name as estate_name, el.who, el.entry_type, el.unit_label,
          el.direction, el.code, el.at
        from public.entry_logs el
        join public.estates e on e.id = el.estate_id
        where (p_estate_id is null or el.estate_id = p_estate_id)
          and (v_q = '' or lower(el.who) like '%' || v_q || '%' or lower(coalesce(el.code, '')) like '%' || v_q || '%')
        order by el.at desc
        limit greatest(1, least(p_limit, 100))
      ) t
    ),
    '[]'::jsonb
  );
end;
$$;

-- Wallet transactions (platform-wide)
create or replace function public.platform_list_transactions(
  p_estate_id uuid default null,
  p_limit int default 50
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_platform_admin() then raise exception 'Platform admin access required'; end if;

  return coalesce(
    (
      select jsonb_agg(row_to_json(t) order by t.at desc)
      from (
        select
          wt.id, wt.label, wt.amount, wt.kind, wt.at,
          wa.member_id, wa.estate_id, e.name as estate_name,
          p.full_name as member_name, u.email::text as member_email
        from public.wallet_transactions wt
        join public.wallet_accounts wa on wa.id = wt.wallet_id
        join public.estates e on e.id = wa.estate_id
        join public.estate_members em on em.id = wa.member_id
        join public.profiles p on p.id = em.user_id
        left join auth.users u on u.id = p.id
        where p_estate_id is null or wa.estate_id = p_estate_id
        order by wt.at desc
        limit greatest(1, least(p_limit, 100))
      ) t
    ),
    '[]'::jsonb
  );
end;
$$;

-- Create estate
create or replace function public.platform_create_estate(
  p_name text,
  p_slug text,
  p_city text default 'Lagos',
  p_address text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare v_id uuid;
declare v_slug text := lower(trim(p_slug));
begin
  if not public.is_platform_admin() then raise exception 'Platform admin access required'; end if;
  if v_slug = '' then raise exception 'Slug is required'; end if;

  insert into public.estates (name, slug, city, address, status)
  values (trim(p_name), v_slug, coalesce(p_city, 'Lagos'), p_address, 'active')
  returning id into v_id;

  perform public.platform_write_audit('estate.create', 'estate', v_id, v_id, jsonb_build_object('name', p_name, 'slug', v_slug));

  return jsonb_build_object('id', v_id, 'slug', v_slug);
end;
$$;

-- Update estate
create or replace function public.platform_update_estate(
  p_estate_id uuid,
  p_name text default null,
  p_city text default null,
  p_address text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_platform_admin() then raise exception 'Platform admin access required'; end if;

  update public.estates
  set
    name = coalesce(nullif(trim(p_name), ''), name),
    city = coalesce(p_city, city),
    address = coalesce(p_address, address)
  where id = p_estate_id;

  if not found then raise exception 'Estate not found'; end if;

  perform public.platform_write_audit('estate.update', 'estate', p_estate_id, p_estate_id, '{}'::jsonb);
  return jsonb_build_object('id', p_estate_id);
end;
$$;

-- Estate status
create or replace function public.platform_set_estate_status(p_estate_id uuid, p_status estate_status)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_platform_admin() then raise exception 'Platform admin access required'; end if;

  update public.estates set status = p_status where id = p_estate_id;
  if not found then raise exception 'Estate not found'; end if;

  perform public.platform_write_audit('estate.status', 'estate', p_estate_id, p_estate_id, jsonb_build_object('status', p_status));
  return jsonb_build_object('id', p_estate_id, 'status', p_status);
end;
$$;

-- List invites (all or per estate)
create or replace function public.platform_list_invites(p_estate_id uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_platform_admin() then raise exception 'Platform admin access required'; end if;

  return coalesce(
    (
      select jsonb_agg(row_to_json(t) order by t.created_at desc)
      from (
        select ei.id, ei.estate_id, e.name as estate_name, e.slug, ei.code, ei.role, ei.max_uses, ei.uses_count, ei.expires_at, ei.created_at
        from public.estate_invites ei
        join public.estates e on e.id = ei.estate_id
        where p_estate_id is null or ei.estate_id = p_estate_id
      ) t
    ),
    '[]'::jsonb
  );
end;
$$;

-- Admin create invite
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
declare v_id uuid;
declare v_expires timestamptz;
begin
  if not public.is_platform_admin() then raise exception 'Platform admin access required'; end if;

  if p_expires_days is not null then
    v_expires := now() + (p_expires_days || ' days')::interval;
  end if;

  insert into public.estate_invites (estate_id, code, role, max_uses, expires_at)
  values (p_estate_id, upper(trim(p_code)), p_role, greatest(1, p_max_uses), v_expires)
  on conflict (estate_id, code) do update set max_uses = excluded.max_uses, expires_at = excluded.expires_at
  returning id into v_id;

  perform public.platform_write_audit(
    'invite.create', 'estate_invite', v_id, p_estate_id,
    jsonb_build_object('code', upper(trim(p_code)), 'role', p_role)
  );

  return jsonb_build_object('id', v_id);
end;
$$;

-- List platform admins
create or replace function public.platform_list_admins()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_platform_admin() then raise exception 'Platform admin access required'; end if;

  return coalesce(
    (
      select jsonb_agg(row_to_json(t) order by t.created_at)
      from (
        select p.id as user_id, p.full_name, p.phone, p.created_at, u.email::text as email
        from public.profiles p
        left join auth.users u on u.id = p.id
        where p.is_platform_admin = true
      ) t
    ),
    '[]'::jsonb
  );
end;
$$;

-- Audit log list
create or replace function public.platform_list_audit(p_limit int default 100)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_platform_admin() then raise exception 'Platform admin access required'; end if;

  return coalesce(
    (
      select jsonb_agg(row_to_json(t) order by t.created_at desc)
      from (
        select
          al.id, al.action, al.entity_type, al.entity_id, al.estate_id, al.meta, al.created_at,
          p.full_name as actor_name, u.email::text as actor_email
        from public.platform_audit_log al
        left join public.profiles p on p.id = al.actor_id
        left join auth.users u on u.id = al.actor_id
        order by al.created_at desc
        limit greatest(1, least(p_limit, 200))
      ) t
    ),
    '[]'::jsonb
  );
end;
$$;

-- Wallet adjustment
create or replace function public.platform_wallet_adjust(
  p_member_id uuid,
  p_amount numeric,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare v_wallet_id uuid;
declare v_estate_id uuid;
declare v_new_balance numeric;
begin
  if not public.is_platform_admin() then raise exception 'Platform admin access required'; end if;
  if p_amount = 0 then raise exception 'Amount cannot be zero'; end if;

  select id, estate_id, balance into v_wallet_id, v_estate_id, v_new_balance
  from public.wallet_accounts where member_id = p_member_id for update;

  if not found then raise exception 'Wallet not found'; end if;
  if v_new_balance + p_amount < 0 then raise exception 'Insufficient balance'; end if;

  update public.wallet_accounts set balance = balance + p_amount where id = v_wallet_id
  returning balance into v_new_balance;

  insert into public.wallet_transactions (wallet_id, label, amount, kind)
  values (v_wallet_id, coalesce(nullif(trim(p_reason), ''), 'Platform adjustment'), p_amount, 'topup');

  perform public.platform_write_audit(
    'wallet.adjust', 'wallet', v_wallet_id, v_estate_id,
    jsonb_build_object('member_id', p_member_id, 'amount', p_amount, 'reason', p_reason)
  );

  return jsonb_build_object('balance', v_new_balance);
end;
$$;

-- Platform acknowledge incident
create or replace function public.platform_acknowledge_incident(p_incident_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare v_estate_id uuid;
begin
  if not public.is_platform_admin() then raise exception 'Platform admin access required'; end if;

  update public.security_incidents
  set status = 'acknowledged', acknowledged_at = now()
  where id = p_incident_id and status = 'open'
  returning estate_id into v_estate_id;

  if not found then raise exception 'Incident not found or not open'; end if;

  perform public.platform_write_audit('incident.acknowledge', 'security_incident', p_incident_id, v_estate_id, '{}'::jsonb);
end;
$$;

-- Extend platform_list_estates with status
create or replace function public.platform_list_estates()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_platform_admin() then raise exception 'Platform admin access required'; end if;

  return coalesce(
    (
      select jsonb_agg(row_to_json(t) order by t.created_at desc)
      from (
        select
          e.id, e.name, e.slug, e.city, e.address, e.status::text as status, e.created_at,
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

-- RLS: platform admin on incidents, entry_logs, wallet, invites
create policy "incidents_select_platform_admin" on public.security_incidents for select using (public.is_platform_admin());
create policy "incidents_update_platform_admin" on public.security_incidents for update using (public.is_platform_admin());

create policy "entries_select_platform_admin" on public.entry_logs for select using (public.is_platform_admin());

create policy "wallet_tx_select_platform_admin" on public.wallet_transactions for select using (
  public.is_platform_admin()
);

create policy "wallet_accounts_select_platform_admin" on public.wallet_accounts for select using (public.is_platform_admin());

create policy "invites_all_platform_admin" on public.estate_invites for all using (public.is_platform_admin());

create policy "estates_update_platform_admin" on public.estates for update using (public.is_platform_admin());


insert into supabase_migrations.schema_migrations(version,name) values ('20250523160000','platform_admin_console');
COMMIT;


-- 20250523170000_platform_whitelabel_finance_ops.sql


BEGIN;

-- Estate whitelabel, people bulk import, finance/compliance, operations & support

-- Whitelabel / branding (per estate)
alter table public.estates
  add column if not exists branding jsonb not null default '{}'::jsonb;

comment on column public.estates.branding is 'Whitelabel: display_name, logo_url, primary_color, accent_color, custom_domain, support_email, hide_powered_by';

-- Support tickets (platform ops)
create type support_ticket_status as enum ('open', 'in_progress', 'resolved');
create type support_ticket_priority as enum ('low', 'normal', 'high');

create table public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  estate_id uuid references public.estates (id) on delete set null,
  user_id uuid references public.profiles (id) on delete set null,
  subject text not null,
  description text not null,
  status support_ticket_status not null default 'open',
  priority support_ticket_priority not null default 'normal',
  assigned_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index idx_support_tickets_status on public.support_tickets (status, created_at desc);

alter table public.support_tickets enable row level security;

create policy "tickets_select_platform_admin" on public.support_tickets for select using (public.is_platform_admin());
create policy "tickets_all_platform_admin" on public.support_tickets for all using (public.is_platform_admin());

create policy "tickets_insert_authenticated" on public.support_tickets for insert
  with check (auth.uid() is not null and user_id = auth.uid());

create policy "tickets_select_own" on public.support_tickets for select using (user_id = auth.uid());

-- Extended overview / operations
create or replace function public.platform_overview_stats()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_platform_admin() then raise exception 'Platform admin access required'; end if;

  return jsonb_build_object(
    'estates_total', (select count(*)::int from public.estates),
    'estates_active', (select count(*)::int from public.estates where status = 'active'),
    'estates_suspended', (select count(*)::int from public.estates where status = 'suspended'),
    'members_active', (select count(*)::int from public.estate_members where status = 'active'),
    'residents', (select count(*)::int from public.estate_members where status = 'active' and role = 'resident'),
    'guards', (select count(*)::int from public.estate_members where status = 'active' and role = 'guard'),
    'managers', (select count(*)::int from public.estate_members where status = 'active' and role = 'manager'),
    'open_incidents', (select count(*)::int from public.security_incidents where status = 'open'),
    'entries_24h', (select count(*)::int from public.entry_logs where at > now() - interval '24 hours'),
    'txn_volume_30d', (select coalesce(sum(abs(amount)), 0) from public.wallet_transactions where at > now() - interval '30 days'),
    'levy_collected_30d', (
      select coalesce(sum(l.amount), 0)
      from public.levy_payments lp
      join public.levies l on l.id = lp.levy_id
      where lp.paid_at > now() - interval '30 days'
    ),
    'open_tickets', (select count(*)::int from public.support_tickets where status = 'open'),
    'paystack_topups_24h', (
      select count(*)::int from public.paystack_topup_references
      where created_at > now() - interval '24 hours'
    ),
    'audit_24h', (select count(*)::int from public.platform_audit_log where created_at > now() - interval '24 hours'),
    'platform_admins', (select count(*)::int from public.profiles where is_platform_admin = true)
  );
end;
$$;

-- Single estate with branding
create or replace function public.platform_get_estate(p_estate_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_platform_admin() then raise exception 'Platform admin access required'; end if;

  return (
    select row_to_json(t)
    from (
      select
        e.*,
        e.status::text as status,
        (select count(*)::int from public.estate_members em where em.estate_id = e.id and em.status = 'active') as member_count
      from public.estates e
      where e.id = p_estate_id
    ) t
  );
end;
$$;

-- Update estate including branding merge
create or replace function public.platform_update_estate(
  p_estate_id uuid,
  p_name text default null,
  p_city text default null,
  p_address text default null,
  p_branding jsonb default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare v_branding jsonb;
begin
  if not public.is_platform_admin() then raise exception 'Platform admin access required'; end if;

  if p_branding is not null then
    select branding into v_branding from public.estates where id = p_estate_id;
    v_branding := coalesce(v_branding, '{}'::jsonb) || p_branding;
  end if;

  update public.estates
  set
    name = coalesce(nullif(trim(p_name), ''), name),
    city = coalesce(p_city, city),
    address = coalesce(p_address, address),
    branding = coalesce(v_branding, branding)
  where id = p_estate_id;

  if not found then raise exception 'Estate not found'; end if;

  perform public.platform_write_audit('estate.update', 'estate', p_estate_id, p_estate_id, coalesce(p_branding, '{}'::jsonb));
  return jsonb_build_object('id', p_estate_id);
end;
$$;

-- Bulk add members from JSON array [{email, role, unit_label}]
create or replace function public.platform_bulk_add_members(p_estate_id uuid, p_rows jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row jsonb;
  v_email text;
  v_role member_role;
  v_unit text;
  v_user_id uuid;
  v_member_id uuid;
  v_added int := 0;
  v_skipped int := 0;
  v_errors jsonb := '[]'::jsonb;
begin
  if not public.is_platform_admin() then raise exception 'Platform admin access required'; end if;

  for v_row in select * from jsonb_array_elements(coalesce(p_rows, '[]'::jsonb))
  loop
    begin
      v_email := lower(trim(v_row ->> 'email'));
      v_role := coalesce((v_row ->> 'role')::member_role, 'resident');
      v_unit := coalesce(nullif(trim(v_row ->> 'unit_label'), ''), '—');

      if v_email is null or v_email = '' then
        v_skipped := v_skipped + 1;
        continue;
      end if;

      if v_role = 'manager' then
        v_errors := v_errors || jsonb_build_array(jsonb_build_object('email', v_email, 'error', 'Use appoint manager for managers'));
        v_skipped := v_skipped + 1;
        continue;
      end if;

      select u.id into v_user_id from auth.users u where lower(u.email) = v_email;
      if not found then
        v_errors := v_errors || jsonb_build_array(jsonb_build_object('email', v_email, 'error', 'No account — user must sign up first'));
        v_skipped := v_skipped + 1;
        continue;
      end if;

      if exists (select 1 from public.estate_members where estate_id = p_estate_id and user_id = v_user_id) then
        v_skipped := v_skipped + 1;
        continue;
      end if;

      insert into public.estate_members (estate_id, user_id, role, unit_label, household, status)
      values (p_estate_id, v_user_id, v_role, v_unit, '{}'::jsonb, 'active')
      returning id into v_member_id;

      insert into public.wallet_accounts (estate_id, member_id, balance)
      values (p_estate_id, v_member_id, case when v_role = 'guard' then 0 else 84500 end);

      v_added := v_added + 1;
    exception when others then
      v_errors := v_errors || jsonb_build_array(jsonb_build_object('email', v_email, 'error', sqlerrm));
      v_skipped := v_skipped + 1;
    end;
  end loop;

  perform public.platform_write_audit('members.bulk_add', 'estate', p_estate_id, p_estate_id,
    jsonb_build_object('added', v_added, 'skipped', v_skipped));

  return jsonb_build_object('added', v_added, 'skipped', v_skipped, 'errors', v_errors);
end;
$$;

-- Revoke / delete invite
create or replace function public.platform_revoke_invite(p_invite_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare v_estate_id uuid;
declare v_code text;
begin
  if not public.is_platform_admin() then raise exception 'Platform admin access required'; end if;

  delete from public.estate_invites where id = p_invite_id
  returning estate_id, code into v_estate_id, v_code;

  if not found then raise exception 'Invite not found'; end if;

  perform public.platform_write_audit('invite.revoke', 'estate_invite', p_invite_id, v_estate_id, jsonb_build_object('code', v_code));
end;
$$;

-- Levies (platform admin)
create or replace function public.platform_list_levies(p_estate_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_platform_admin() then raise exception 'Platform admin access required'; end if;

  return coalesce(
    (
      select jsonb_agg(row_to_json(t) order by t.due_at nulls last)
      from (
        select
          l.id, l.estate_id, l.name, l.amount, l.due_at, l.period, l.created_at,
          (select count(*)::int from public.levy_payments lp where lp.levy_id = l.id) as payment_count,
          (
            select coalesce(sum(l2.amount), 0)
            from public.levy_payments lp
            join public.levies l2 on l2.id = lp.levy_id
            where lp.levy_id = l.id
          ) as collected
        from public.levies l
        where l.estate_id = p_estate_id
      ) t
    ),
    '[]'::jsonb
  );
end;
$$;

create or replace function public.platform_upsert_levy(
  p_estate_id uuid,
  p_levy_id uuid default null,
  p_name text default null,
  p_amount numeric default null,
  p_period text default null,
  p_due_at timestamptz default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare v_id uuid;
begin
  if not public.is_platform_admin() then raise exception 'Platform admin access required'; end if;

  if p_levy_id is not null then
    update public.levies
    set
      name = coalesce(nullif(trim(p_name), ''), name),
      amount = coalesce(p_amount, amount),
      period = coalesce(p_period, period),
      due_at = coalesce(p_due_at, due_at)
    where id = p_levy_id and estate_id = p_estate_id
    returning id into v_id;
  else
    insert into public.levies (estate_id, name, amount, period, due_at)
    values (p_estate_id, trim(p_name), p_amount, p_period, p_due_at)
    returning id into v_id;
  end if;

  if v_id is null then raise exception 'Levy not found or invalid'; end if;

  perform public.platform_write_audit('levy.upsert', 'levy', v_id, p_estate_id,
    jsonb_build_object('name', p_name, 'amount', p_amount));
  return v_id;
end;
$$;

create or replace function public.platform_delete_levy(p_levy_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare v_estate_id uuid;
begin
  if not public.is_platform_admin() then raise exception 'Platform admin access required'; end if;

  delete from public.levies where id = p_levy_id returning estate_id into v_estate_id;
  if not found then raise exception 'Levy not found'; end if;

  perform public.platform_write_audit('levy.delete', 'levy', p_levy_id, v_estate_id, '{}'::jsonb);
end;
$$;

-- Paystack reference tracking (compliance)
create or replace function public.platform_list_paystack_references(p_limit int default 50)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_platform_admin() then raise exception 'Platform admin access required'; end if;

  return coalesce(
    (
      select jsonb_agg(row_to_json(t) order by t.created_at desc)
      from (
        select
          ptr.reference,
          ptr.amount,
          ptr.created_at,
          em.id as member_id,
          p.full_name as member_name,
          u.email::text as member_email,
          e.name as estate_name,
          e.id as estate_id
        from public.paystack_topup_references ptr
        join public.estate_members em on em.id = ptr.member_id
        join public.estates e on e.id = em.estate_id
        join public.profiles p on p.id = em.user_id
        left join auth.users u on u.id = p.id
        order by ptr.created_at desc
        limit greatest(1, least(p_limit, 200))
      ) t
    ),
    '[]'::jsonb
  );
end;
$$;

-- Wallet ledger for a member
create or replace function public.platform_member_ledger(p_member_id uuid, p_limit int default 50)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_platform_admin() then raise exception 'Platform admin access required'; end if;

  return coalesce(
    (
      select jsonb_build_object(
        'balance', wa.balance,
        'currency', wa.currency,
        'transactions', (
          select coalesce(jsonb_agg(row_to_json(tx) order by tx.at desc), '[]'::jsonb)
          from (
            select wt.id, wt.label, wt.amount, wt.kind, wt.at
            from public.wallet_transactions wt
            where wt.wallet_id = wa.id
            order by wt.at desc
            limit greatest(1, least(p_limit, 100))
          ) tx
        )
      )
      from public.wallet_accounts wa
      where wa.member_id = p_member_id
    ),
    '{}'::jsonb
  );
end;
$$;

-- Audit with filters
create or replace function public.platform_list_audit(
  p_limit int default 100,
  p_estate_id uuid default null,
  p_action_prefix text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_platform_admin() then raise exception 'Platform admin access required'; end if;

  return coalesce(
    (
      select jsonb_agg(row_to_json(t) order by t.created_at desc)
      from (
        select
          al.id, al.action, al.entity_type, al.entity_id, al.estate_id, al.meta, al.created_at,
          p.full_name as actor_name, u.email::text as actor_email,
          e.name as estate_name
        from public.platform_audit_log al
        left join public.profiles p on p.id = al.actor_id
        left join auth.users u on u.id = al.actor_id
        left join public.estates e on e.id = al.estate_id
        where (p_estate_id is null or al.estate_id = p_estate_id)
          and (p_action_prefix is null or al.action like p_action_prefix || '%')
        order by al.created_at desc
        limit greatest(1, least(p_limit, 500))
      ) t
    ),
    '[]'::jsonb
  );
end;
$$;

-- Support tickets
create or replace function public.platform_list_support_tickets(p_status support_ticket_status default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_platform_admin() then raise exception 'Platform admin access required'; end if;

  return coalesce(
    (
      select jsonb_agg(row_to_json(t) order by t.created_at desc)
      from (
        select
          st.id, st.subject, st.description, st.status, st.priority, st.created_at, st.resolved_at,
          st.estate_id, e.name as estate_name,
          st.user_id, p.full_name as user_name, u.email::text as user_email
        from public.support_tickets st
        left join public.estates e on e.id = st.estate_id
        left join public.profiles p on p.id = st.user_id
        left join auth.users u on u.id = st.user_id
        where p_status is null or st.status = p_status
        order by st.created_at desc
        limit 100
      ) t
    ),
    '[]'::jsonb
  );
end;
$$;

create or replace function public.platform_update_support_ticket(
  p_ticket_id uuid,
  p_status support_ticket_status default null,
  p_priority support_ticket_priority default null,
  p_assigned_notes text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_platform_admin() then raise exception 'Platform admin access required'; end if;

  update public.support_tickets
  set
    status = coalesce(p_status, status),
    priority = coalesce(p_priority, priority),
    assigned_notes = coalesce(p_assigned_notes, assigned_notes),
    updated_at = now(),
    resolved_at = case when coalesce(p_status, status) = 'resolved' then now() else resolved_at end
  where id = p_ticket_id;

  if not found then raise exception 'Ticket not found'; end if;

  perform public.platform_write_audit('ticket.update', 'support_ticket', p_ticket_id, null, jsonb_build_object('status', p_status));
end;
$$;

-- Public branding read (members see their estate theme)
create or replace function public.get_estate_branding(p_estate_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(branding, '{}'::jsonb) from public.estates where id = p_estate_id;
$$;

-- RLS levies for platform admin
create policy "levies_all_platform_admin" on public.levies for all using (public.is_platform_admin());

create policy "paystack_refs_select_platform_admin" on public.paystack_topup_references for select
  using (public.is_platform_admin());

grant execute on function public.platform_get_estate(uuid) to authenticated;
grant execute on function public.platform_bulk_add_members(uuid, jsonb) to authenticated;
grant execute on function public.platform_revoke_invite(uuid) to authenticated;
grant execute on function public.platform_list_levies(uuid) to authenticated;
grant execute on function public.platform_upsert_levy(uuid, uuid, text, numeric, text, timestamptz) to authenticated;
grant execute on function public.platform_delete_levy(uuid) to authenticated;
grant execute on function public.platform_list_paystack_references(int) to authenticated;
grant execute on function public.platform_member_ledger(uuid, int) to authenticated;
grant execute on function public.platform_list_audit(int, uuid, text) to authenticated;
grant execute on function public.platform_list_support_tickets(support_ticket_status) to authenticated;
grant execute on function public.platform_update_support_ticket(uuid, support_ticket_status, support_ticket_priority, text) to authenticated;
grant execute on function public.get_estate_branding(uuid) to authenticated;


insert into supabase_migrations.schema_migrations(version,name) values ('20250523170000','platform_whitelabel_finance_ops');
COMMIT;


-- 20250523180000_estate_modules.sql


BEGIN;

-- Per-estate feature flags: marketplace (shop) and artisans

alter table public.estates
  add column if not exists modules jsonb not null default '{"marketplace": true, "artisans": true}'::jsonb;

comment on column public.estates.modules is 'Feature flags: marketplace (shop), artisans';

update public.estates
set modules = coalesce(modules, '{}'::jsonb) || '{"marketplace": true, "artisans": true}'::jsonb
where modules = '{}'::jsonb or modules is null;

-- Read module flag for an estate
create or replace function public.estate_module_enabled(p_estate_id uuid, p_module text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select (modules ->> p_module)::boolean from public.estates where id = p_estate_id),
    true
  );
$$;

-- Current user's estate module check
create or replace function public.current_estate_module_enabled(p_module text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.estate_module_enabled(public.current_estate_id(), p_module);
$$;

-- Platform admin: update shop / artisan toggles
create or replace function public.platform_update_estate_modules(
  p_estate_id uuid,
  p_marketplace boolean default null,
  p_artisans boolean default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare v_modules jsonb;
begin
  if not public.is_platform_admin() then raise exception 'Platform admin access required'; end if;

  select coalesce(modules, '{}'::jsonb) into v_modules from public.estates where id = p_estate_id;
  if not found then raise exception 'Estate not found'; end if;

  v_modules := v_modules
    || case when p_marketplace is not null then jsonb_build_object('marketplace', p_marketplace) else '{}'::jsonb end
    || case when p_artisans is not null then jsonb_build_object('artisans', p_artisans) else '{}'::jsonb end;

  update public.estates set modules = v_modules where id = p_estate_id;

  perform public.platform_write_audit(
    'estate.modules', 'estate', p_estate_id, p_estate_id,
    jsonb_build_object('marketplace', v_modules -> 'marketplace', 'artisans', v_modules -> 'artisans')
  );

  return v_modules;
end;
$$;

-- Enforce on marketplace checkout
create or replace function public.checkout_cart()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_member_id uuid;
  v_wallet public.wallet_accounts%rowtype;
  v_total numeric(12, 2) := 0;
  v_order_id uuid;
  v_tx_id uuid;
  r record;
begin
  v_member_id := public.current_member_id();
  if not public.current_estate_module_enabled('marketplace') then
    raise exception 'Marketplace is disabled for this estate';
  end if;

  select * into v_wallet from public.wallet_accounts where member_id = v_member_id;

  select coalesce(sum(ci.qty * p.price), 0) into v_total
  from public.cart_items ci
  join public.products p on p.id = ci.product_id
  where ci.member_id = v_member_id;

  if v_total <= 0 then
    raise exception 'Cart is empty';
  end if;

  if v_wallet.balance < v_total then
    raise exception 'Insufficient wallet balance';
  end if;

  insert into public.orders (estate_id, member_id, total)
  values (public.current_estate_id(), v_member_id, v_total)
  returning id into v_order_id;

  for r in
    select ci.product_id, ci.qty, p.price, p.name
    from public.cart_items ci
    join public.products p on p.id = ci.product_id
    where ci.member_id = v_member_id
  loop
    insert into public.order_items (order_id, product_id, qty, unit_price)
    values (v_order_id, r.product_id, r.qty, r.price);
  end loop;

  update public.wallet_accounts set balance = balance - v_total where id = v_wallet.id;

  insert into public.wallet_transactions (wallet_id, label, amount, kind, reference_id)
  values (
    v_wallet.id,
    'Marketplace · ' || (select count(*)::text from public.cart_items where member_id = v_member_id) || ' items',
    -v_total,
    'marketplace',
    v_order_id
  )
  returning id into v_tx_id;

  delete from public.cart_items where member_id = v_member_id;

  return jsonb_build_object('order_id', v_order_id, 'balance', v_wallet.balance - v_total);
end;
$$;

-- RLS: block cart / bookings when module disabled
drop policy if exists "cart_all_own" on public.cart_items;
create policy "cart_all_own" on public.cart_items for all
  using (
    member_id = public.current_member_id()
    and public.current_estate_module_enabled('marketplace')
  )
  with check (
    member_id = public.current_member_id()
    and public.current_estate_module_enabled('marketplace')
  );

drop policy if exists "bookings_insert" on public.artisan_bookings;
create policy "bookings_insert" on public.artisan_bookings for insert
  with check (
    member_id = public.current_member_id()
    and public.current_estate_module_enabled('artisans')
  );

grant execute on function public.estate_module_enabled(uuid, text) to authenticated;
grant execute on function public.current_estate_module_enabled(text) to authenticated;
grant execute on function public.platform_update_estate_modules(uuid, boolean, boolean) to authenticated;


insert into supabase_migrations.schema_migrations(version,name) values ('20250523180000','estate_modules');
COMMIT;


-- 20250531120000_estate_governance.sql


BEGIN;

-- Estate governance: roles, meetings, minutes, action items, committee chat
-- Idempotent: safe to re-run if partially applied

do $$ begin
  create type governance_scope as enum ('estate', 'block', 'finance', 'security', 'maintenance');
exception when duplicate_object then null; end $$;

do $$ begin
  create type meeting_cadence as enum ('weekly', 'monthly', 'quarterly', 'one_off');
exception when duplicate_object then null; end $$;

do $$ begin
  create type meeting_status as enum ('scheduled', 'in_progress', 'completed', 'cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type action_item_status as enum ('open', 'in_progress', 'done', 'cancelled');
exception when duplicate_object then null; end $$;

create table if not exists public.governance_roles (
  id uuid primary key default gen_random_uuid(),
  estate_id uuid not null references public.estates (id) on delete cascade,
  title text not null,
  role_key text not null,
  scope governance_scope not null default 'estate',
  block_label text,
  description text,
  can_manage_meetings boolean not null default false,
  can_manage_roles boolean not null default false,
  can_moderate_chat boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create unique index if not exists idx_governance_roles_estate_key
  on public.governance_roles (estate_id, role_key, block_label) nulls not distinct;

create table if not exists public.governance_assignments (
  id uuid primary key default gen_random_uuid(),
  governance_role_id uuid not null references public.governance_roles (id) on delete cascade,
  member_id uuid not null references public.estate_members (id) on delete cascade,
  assigned_by uuid references public.estate_members (id) on delete set null,
  active boolean not null default true,
  assigned_at timestamptz not null default now(),
  unique (governance_role_id, member_id)
);

create index if not exists idx_governance_assignments_member on public.governance_assignments (member_id) where active;

create table if not exists public.estate_meetings (
  id uuid primary key default gen_random_uuid(),
  estate_id uuid not null references public.estates (id) on delete cascade,
  governance_role_id uuid references public.governance_roles (id) on delete set null,
  title text not null,
  cadence meeting_cadence not null default 'one_off',
  scheduled_at timestamptz not null,
  duration_minutes int not null default 60 check (duration_minutes > 0),
  location text,
  meeting_link text,
  status meeting_status not null default 'scheduled',
  agenda_notes text,
  created_by uuid references public.estate_members (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_estate_meetings_schedule on public.estate_meetings (estate_id, scheduled_at desc);

create table if not exists public.meeting_agenda_items (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.estate_meetings (id) on delete cascade,
  sort_order int not null default 0,
  title text not null,
  description text,
  presenter_member_id uuid references public.estate_members (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.meeting_minutes (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.estate_meetings (id) on delete cascade unique,
  content text not null default '',
  published_at timestamptz,
  published_by uuid references public.estate_members (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.meeting_action_items (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.estate_meetings (id) on delete cascade,
  estate_id uuid not null references public.estates (id) on delete cascade,
  title text not null,
  description text,
  assignee_member_id uuid references public.estate_members (id) on delete set null,
  governance_role_id uuid references public.governance_roles (id) on delete set null,
  due_at timestamptz,
  status action_item_status not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_meeting_action_items_estate on public.meeting_action_items (estate_id, status);

create table if not exists public.committee_channels (
  id uuid primary key default gen_random_uuid(),
  estate_id uuid not null references public.estates (id) on delete cascade,
  governance_role_id uuid references public.governance_roles (id) on delete cascade,
  name text not null,
  description text,
  created_at timestamptz not null default now()
);

create unique index if not exists idx_committee_channels_role
  on public.committee_channels (estate_id, governance_role_id) nulls not distinct;

create table if not exists public.committee_messages (
  id uuid primary key default gen_random_uuid(),
  channel_id uuid not null references public.committee_channels (id) on delete cascade,
  member_id uuid not null references public.estate_members (id) on delete cascade,
  body text not null check (char_length(trim(body)) > 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_committee_messages_channel on public.committee_messages (channel_id, created_at desc);

-- Helpers (is_estate_staff may exist from baseline; replace safely)
create or replace function public.is_estate_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_member_role() in ('guard', 'manager');
$$;

create or replace function public.can_manage_governance()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    public.current_member_role() = 'manager'
    or exists (
      select 1
      from public.governance_assignments ga
      join public.governance_roles gr on gr.id = ga.governance_role_id
      where ga.member_id = public.current_member_id()
        and ga.active
        and gr.estate_id = public.current_estate_id()
        and (gr.can_manage_meetings or gr.can_manage_roles)
    );
$$;

create or replace function public.can_access_committee_channel(p_channel_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.committee_channels cc
    where cc.id = p_channel_id
      and cc.estate_id = public.current_estate_id()
      and (
        public.current_member_role() = 'manager'
        or cc.governance_role_id is null
        or exists (
          select 1
          from public.governance_assignments ga
          where ga.governance_role_id = cc.governance_role_id
            and ga.member_id = public.current_member_id()
            and ga.active
        )
      )
  );
$$;

-- Seed default governance roles for an estate (idempotent)
create or replace function public.seed_default_governance_roles()
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_estate_id uuid;
  v_count int := 0;
  v_role record;
begin
  if public.current_member_role() <> 'manager' then
    raise exception 'Only estate managers can seed governance roles';
  end if;

  v_estate_id := public.current_estate_id();
  if v_estate_id is null then raise exception 'No estate membership'; end if;

  for v_role in
    select *
    from (
      values
        ('chairman', 'Chairman', 'estate'::governance_scope, null::text, 'Leads estate-wide meetings and decisions', true, true, true, 1),
        ('secretary', 'Secretary', 'estate'::governance_scope, null::text, 'Schedules meetings and publishes minutes', true, false, true, 2),
        ('treasurer', 'Treasurer', 'finance'::governance_scope, null::text, 'Oversees levy collection and finance reports', false, false, true, 3),
        ('security_lead', 'Security Lead', 'security'::governance_scope, null::text, 'Coordinates security matters and gate issues', false, false, true, 4),
        ('block_head', 'Block Head', 'block'::governance_scope, null::text, 'Represents a block or street — set block label when assigning', false, false, true, 5)
    ) as t(role_key, title, scope, block_label, description, can_manage_meetings, can_manage_roles, can_moderate_chat, sort_order)
  loop
    insert into public.governance_roles (
      estate_id, role_key, title, scope, block_label, description,
      can_manage_meetings, can_manage_roles, can_moderate_chat, sort_order
    )
    select
      v_estate_id, v_role.role_key, v_role.title, v_role.scope, v_role.block_label, v_role.description,
      v_role.can_manage_meetings, v_role.can_manage_roles, v_role.can_moderate_chat, v_role.sort_order
    where not exists (
      select 1 from public.governance_roles gr
      where gr.estate_id = v_estate_id
        and gr.role_key = v_role.role_key
        and gr.block_label is not distinct from v_role.block_label
    );

    if found then v_count := v_count + 1; end if;
  end loop;

  insert into public.committee_channels (estate_id, governance_role_id, name, description)
  select gr.estate_id, gr.id, gr.title || ' committee', gr.description
  from public.governance_roles gr
  where gr.estate_id = v_estate_id
    and not exists (
      select 1 from public.committee_channels cc
      where cc.estate_id = gr.estate_id
        and cc.governance_role_id is not distinct from gr.id
    );

  select count(*)::int into v_count from public.governance_roles where estate_id = v_estate_id;
  return v_count;
end;
$$;

create or replace function public.list_estate_members_for_governance()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.can_manage_governance() then
    raise exception 'Governance management access required';
  end if;

  return coalesce(
    (
      select jsonb_agg(row_to_json(t) order by t.full_name nulls last)
      from (
        select
          em.id as member_id,
          em.role,
          em.unit_label,
          p.full_name,
          p.phone
        from public.estate_members em
        join public.profiles p on p.id = em.user_id
        where em.estate_id = public.current_estate_id()
          and em.status = 'active'
      ) t
    ),
    '[]'::jsonb
  );
end;
$$;

-- RLS
alter table public.governance_roles enable row level security;
alter table public.governance_assignments enable row level security;
alter table public.estate_meetings enable row level security;
alter table public.meeting_agenda_items enable row level security;
alter table public.meeting_minutes enable row level security;
alter table public.meeting_action_items enable row level security;
alter table public.committee_channels enable row level security;
alter table public.committee_messages enable row level security;

drop policy if exists "governance_roles_select_estate" on public.governance_roles;
create policy "governance_roles_select_estate" on public.governance_roles for select
  using (estate_id = public.current_estate_id());

drop policy if exists "governance_roles_manage" on public.governance_roles;
create policy "governance_roles_manage" on public.governance_roles for all
  using (estate_id = public.current_estate_id() and public.can_manage_governance())
  with check (estate_id = public.current_estate_id() and public.can_manage_governance());

drop policy if exists "governance_assignments_select_estate" on public.governance_assignments;
create policy "governance_assignments_select_estate" on public.governance_assignments for select
  using (
    exists (
      select 1 from public.governance_roles gr
      where gr.id = governance_role_id and gr.estate_id = public.current_estate_id()
    )
  );

drop policy if exists "governance_assignments_manage" on public.governance_assignments;
create policy "governance_assignments_manage" on public.governance_assignments for all
  using (
    exists (
      select 1 from public.governance_roles gr
      where gr.id = governance_role_id
        and gr.estate_id = public.current_estate_id()
        and public.can_manage_governance()
    )
  )
  with check (
    exists (
      select 1 from public.governance_roles gr
      where gr.id = governance_role_id
        and gr.estate_id = public.current_estate_id()
        and public.can_manage_governance()
    )
  );

drop policy if exists "meetings_select_estate" on public.estate_meetings;
create policy "meetings_select_estate" on public.estate_meetings for select
  using (estate_id = public.current_estate_id());

drop policy if exists "meetings_manage" on public.estate_meetings;
create policy "meetings_manage" on public.estate_meetings for all
  using (estate_id = public.current_estate_id() and public.can_manage_governance())
  with check (estate_id = public.current_estate_id() and public.can_manage_governance());

drop policy if exists "agenda_select" on public.meeting_agenda_items;
create policy "agenda_select" on public.meeting_agenda_items for select
  using (
    exists (
      select 1 from public.estate_meetings m
      where m.id = meeting_id and m.estate_id = public.current_estate_id()
    )
  );

drop policy if exists "agenda_manage" on public.meeting_agenda_items;
create policy "agenda_manage" on public.meeting_agenda_items for all
  using (
    exists (
      select 1 from public.estate_meetings m
      where m.id = meeting_id
        and m.estate_id = public.current_estate_id()
        and public.can_manage_governance()
    )
  )
  with check (
    exists (
      select 1 from public.estate_meetings m
      where m.id = meeting_id
        and m.estate_id = public.current_estate_id()
        and public.can_manage_governance()
    )
  );

drop policy if exists "minutes_select" on public.meeting_minutes;
create policy "minutes_select" on public.meeting_minutes for select
  using (
    exists (
      select 1 from public.estate_meetings m
      where m.id = meeting_id and m.estate_id = public.current_estate_id()
    )
  );

drop policy if exists "minutes_manage" on public.meeting_minutes;
create policy "minutes_manage" on public.meeting_minutes for all
  using (
    exists (
      select 1 from public.estate_meetings m
      where m.id = meeting_id
        and m.estate_id = public.current_estate_id()
        and public.can_manage_governance()
    )
  )
  with check (
    exists (
      select 1 from public.estate_meetings m
      where m.id = meeting_id
        and m.estate_id = public.current_estate_id()
        and public.can_manage_governance()
    )
  );

drop policy if exists "action_items_select_estate" on public.meeting_action_items;
create policy "action_items_select_estate" on public.meeting_action_items for select
  using (estate_id = public.current_estate_id());

drop policy if exists "action_items_insert_manage" on public.meeting_action_items;
create policy "action_items_insert_manage" on public.meeting_action_items for insert
  with check (estate_id = public.current_estate_id() and public.can_manage_governance());

drop policy if exists "action_items_update" on public.meeting_action_items;
create policy "action_items_update" on public.meeting_action_items for update
  using (
    estate_id = public.current_estate_id()
    and (
      public.can_manage_governance()
      or assignee_member_id = public.current_member_id()
    )
  );

drop policy if exists "action_items_delete_manage" on public.meeting_action_items;
create policy "action_items_delete_manage" on public.meeting_action_items for delete
  using (estate_id = public.current_estate_id() and public.can_manage_governance());

drop policy if exists "channels_select_estate" on public.committee_channels;
create policy "channels_select_estate" on public.committee_channels for select
  using (estate_id = public.current_estate_id());

drop policy if exists "channels_manage" on public.committee_channels;
create policy "channels_manage" on public.committee_channels for all
  using (estate_id = public.current_estate_id() and public.can_manage_governance())
  with check (estate_id = public.current_estate_id() and public.can_manage_governance());

drop policy if exists "messages_select_channel" on public.committee_messages;
create policy "messages_select_channel" on public.committee_messages for select
  using (public.can_access_committee_channel(channel_id));

drop policy if exists "messages_insert_channel" on public.committee_messages;
create policy "messages_insert_channel" on public.committee_messages for insert
  with check (
    member_id = public.current_member_id()
    and public.can_access_committee_channel(channel_id)
  );

-- Allow estate peers to read member rows for governance UI
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'estate_members' and policyname = 'members_select_estate_peers'
  ) then
    create policy "members_select_estate_peers" on public.estate_members for select
      using (estate_id = public.current_estate_id());
  end if;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.committee_messages;
exception when duplicate_object then null;
end $$;


insert into supabase_migrations.schema_migrations(version,name) values ('20250531120000','estate_governance');
COMMIT;


-- 20250531130000_governance_notifications_complaint_routing.sql


BEGIN;

-- In-app notifications, meeting reminders, complaint routing to portfolio heads
-- Idempotent: safe to re-run if partially applied

do $$ begin
  create type notification_kind as enum (
    'meeting_scheduled',
    'meeting_reminder_24h',
    'meeting_reminder_1h',
    'complaint_routed',
    'complaint_assigned'
  );
exception when duplicate_object then null; end $$;

create table if not exists public.estate_notifications (
  id uuid primary key default gen_random_uuid(),
  estate_id uuid not null references public.estates (id) on delete cascade,
  member_id uuid not null references public.estate_members (id) on delete cascade,
  kind notification_kind not null,
  title text not null,
  body text not null,
  link text,
  meta jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_estate_notifications_member on public.estate_notifications (member_id, created_at desc);
create index if not exists idx_estate_notifications_unread on public.estate_notifications (member_id) where read_at is null;

create table if not exists public.meeting_reminder_sent (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.estate_meetings (id) on delete cascade,
  reminder_type text not null check (reminder_type in ('24h', '1h')),
  sent_at timestamptz not null default now(),
  unique (meeting_id, reminder_type)
);

alter table public.estate_meetings
  add column if not exists remind_24h boolean not null default true,
  add column if not exists remind_1h boolean not null default true;

-- Complaints (baseline may exist remotely)
create table if not exists public.complaints (
  id uuid primary key default gen_random_uuid(),
  estate_id uuid not null references public.estates (id) on delete cascade,
  member_id uuid not null references public.estate_members (id) on delete cascade,
  title text not null,
  description text not null,
  category text not null default 'general',
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

alter table public.complaints
  add column if not exists assigned_governance_role_id uuid references public.governance_roles (id) on delete set null,
  add column if not exists assigned_member_id uuid references public.estate_members (id) on delete set null,
  add column if not exists routed_at timestamptz;

create index if not exists idx_complaints_estate on public.complaints (estate_id, created_at desc);
create index if not exists idx_complaints_assigned on public.complaints (assigned_member_id) where assigned_member_id is not null;

-- Resolve portfolio head for a complaint category
create or replace function public.resolve_complaint_route(
  p_estate_id uuid,
  p_category text,
  p_unit_label text default null
)
returns table (governance_role_id uuid, assigned_member_id uuid, role_title text)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_role_key text;
  v_scope governance_scope;
  v_block text;
  v_role_id uuid;
  v_member_id uuid;
  v_title text;
begin
  v_role_key := case lower(trim(coalesce(p_category, 'general')))
    when 'security' then 'security_lead'
    when 'maintenance' then 'block_head'
    when 'billing' then 'treasurer'
    when 'noise' then 'block_head'
    else 'chairman'
  end;

  v_scope := case lower(trim(coalesce(p_category, 'general')))
    when 'security' then 'security'::governance_scope
    when 'maintenance' then 'block'::governance_scope
    when 'billing' then 'finance'::governance_scope
    when 'noise' then 'block'::governance_scope
    else 'estate'::governance_scope
  end;

  v_block := null;
  if v_scope = 'block'::governance_scope and p_unit_label is not null then
    v_block := trim(p_unit_label);
  end if;

  select gr.id, gr.title
  into v_role_id, v_title
  from public.governance_roles gr
  where gr.estate_id = p_estate_id
    and (
      (gr.role_key = v_role_key and gr.scope = v_scope and (v_block is null or gr.block_label is not distinct from v_block))
      or (gr.role_key = v_role_key and gr.scope = v_scope and gr.block_label is null)
    )
  order by case when gr.block_label is not distinct from v_block then 0 else 1 end, gr.sort_order
  limit 1;

  if v_role_id is null and v_role_key <> 'chairman' then
    select gr.id, gr.title into v_role_id, v_title
    from public.governance_roles gr
    where gr.estate_id = p_estate_id and gr.role_key = 'chairman'
    limit 1;
  end if;

  if v_role_id is not null then
    select ga.member_id into v_member_id
    from public.governance_assignments ga
    where ga.governance_role_id = v_role_id and ga.active
    order by ga.assigned_at desc
    limit 1;
  end if;

  governance_role_id := v_role_id;
  assigned_member_id := v_member_id;
  role_title := v_title;
  return next;
end;
$$;

create or replace function public.notify_estate_member(
  p_member_id uuid,
  p_estate_id uuid,
  p_kind notification_kind,
  p_title text,
  p_body text,
  p_link text default null,
  p_meta jsonb default '{}'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  insert into public.estate_notifications (estate_id, member_id, kind, title, body, link, meta)
  values (p_estate_id, p_member_id, p_kind, p_title, p_body, p_link, p_meta)
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.create_complaint_routed(
  p_title text,
  p_description text,
  p_category text default 'general'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_member_id uuid;
  v_estate_id uuid;
  v_unit_label text;
  v_complaint_id uuid;
  v_route record;
  v_assignee_name text;
begin
  v_member_id := public.current_member_id();
  v_estate_id := public.current_estate_id();
  if v_member_id is null then raise exception 'Not authenticated or no estate membership'; end if;

  select em.unit_label into v_unit_label
  from public.estate_members em where em.id = v_member_id;

  select * into v_route
  from public.resolve_complaint_route(v_estate_id, p_category, v_unit_label)
  limit 1;

  insert into public.complaints (
    estate_id, member_id, title, description, category, status,
    assigned_governance_role_id, assigned_member_id, routed_at
  )
  values (
    v_estate_id, v_member_id, trim(p_title), trim(p_description), lower(trim(coalesce(p_category, 'general'))), 'open',
    v_route.governance_role_id, v_route.assigned_member_id, now()
  )
  returning id into v_complaint_id;

  if v_route.assigned_member_id is not null then
    select p.full_name into v_assignee_name
    from public.estate_members em
    join public.profiles p on p.id = em.user_id
    where em.id = v_route.assigned_member_id;

    perform public.notify_estate_member(
      v_route.assigned_member_id,
      v_estate_id,
      'complaint_assigned',
      'New complaint assigned to you',
      coalesce(v_route.role_title, 'Portfolio head') || ': ' || trim(p_title),
      '/app/complaints',
      jsonb_build_object('complaint_id', v_complaint_id, 'category', lower(trim(p_category)))
    );
  end if;

  perform public.notify_estate_member(
    v_member_id,
    v_estate_id,
    'complaint_routed',
    'Complaint submitted',
    'Routed to ' || coalesce(v_route.role_title, 'estate management') || '.',
    '/app/complaints',
    jsonb_build_object('complaint_id', v_complaint_id)
  );

  return v_complaint_id;
end;
$$;

create or replace function public.can_handle_complaint(p_complaint_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.complaints c
    where c.id = p_complaint_id
      and c.estate_id = public.current_estate_id()
      and (
        public.current_member_role() = 'manager'
        or c.assigned_member_id = public.current_member_id()
        or (
          c.assigned_governance_role_id is not null
          and exists (
            select 1 from public.governance_assignments ga
            where ga.governance_role_id = c.assigned_governance_role_id
              and ga.member_id = public.current_member_id()
              and ga.active
          )
        )
      )
  );
$$;

create or replace function public.update_complaint_status(
  p_complaint_id uuid,
  p_status text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_status not in ('open', 'in_progress', 'resolved') then
    raise exception 'Invalid status';
  end if;

  if not public.can_handle_complaint(p_complaint_id) then
    raise exception 'Not authorized to update this complaint';
  end if;

  update public.complaints
  set
    status = p_status,
    resolved_at = case when p_status = 'resolved' then now() else null end
  where id = p_complaint_id
    and estate_id = public.current_estate_id();
end;
$$;

-- Notify estate members about a scheduled meeting
create or replace function public.notify_meeting_scheduled(p_meeting_id uuid)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_meeting public.estate_meetings%rowtype;
  v_count int := 0;
  v_member record;
  v_when text;
begin
  select * into v_meeting from public.estate_meetings where id = p_meeting_id;
  if not found then return 0; end if;

  v_when := to_char(v_meeting.scheduled_at at time zone 'UTC', 'Mon DD, YYYY HH24:MI');

  for v_member in
    select em.id as member_id
    from public.estate_members em
    where em.estate_id = v_meeting.estate_id
      and em.status = 'active'
      and (
        v_meeting.governance_role_id is null
        or em.id in (
          select ga.member_id from public.governance_assignments ga
          where ga.governance_role_id = v_meeting.governance_role_id and ga.active
        )
        or em.role = 'manager'
      )
  loop
    perform public.notify_estate_member(
      v_member.member_id,
      v_meeting.estate_id,
      'meeting_scheduled',
      'Meeting scheduled: ' || v_meeting.title,
      v_when || coalesce(' · ' || v_meeting.location, ''),
      '/app/governance/meetings/' || p_meeting_id::text,
      jsonb_build_object('meeting_id', p_meeting_id)
    );
    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;

-- Process 24h and 1h meeting reminders (call via pg_cron or scheduled edge function)
create or replace function public.process_meeting_reminders()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_meeting record;
  v_member record;
  v_sent_24h int := 0;
  v_sent_1h int := 0;
  v_when text;
  v_kind notification_kind;
  v_reminder text;
begin
  for v_reminder in select unnest(array['24h', '1h']) loop
    for v_meeting in
      select m.*
      from public.estate_meetings m
      where m.status = 'scheduled'
        and (
          (v_reminder = '24h' and m.remind_24h and m.scheduled_at between now() + interval '23 hours' and now() + interval '25 hours')
          or (v_reminder = '1h' and m.remind_1h and m.scheduled_at between now() + interval '45 minutes' and now() + interval '75 minutes')
        )
        and not exists (
          select 1 from public.meeting_reminder_sent rs
          where rs.meeting_id = m.id and rs.reminder_type = v_reminder
        )
    loop
      v_kind := case v_reminder when '24h' then 'meeting_reminder_24h'::notification_kind else 'meeting_reminder_1h'::notification_kind end;
      v_when := to_char(v_meeting.scheduled_at at time zone 'UTC', 'Mon DD, YYYY HH24:MI');

      for v_member in
        select em.id as member_id
        from public.estate_members em
        where em.estate_id = v_meeting.estate_id
          and em.status = 'active'
      loop
        perform public.notify_estate_member(
          v_member.member_id,
          v_meeting.estate_id,
          v_kind,
          case v_reminder when '24h' then 'Meeting tomorrow' else 'Meeting in 1 hour' end || ': ' || v_meeting.title,
          v_when || coalesce(' · ' || v_meeting.location, '') ||
            case when v_meeting.meeting_link is not null then ' · Join link in app' else '' end,
          '/app/governance/meetings/' || v_meeting.id::text,
          jsonb_build_object('meeting_id', v_meeting.id, 'reminder', v_reminder)
        );
      end loop;

      insert into public.meeting_reminder_sent (meeting_id, reminder_type) values (v_meeting.id, v_reminder);

      if v_reminder = '24h' then v_sent_24h := v_sent_24h + 1;
      else v_sent_1h := v_sent_1h + 1;
      end if;
    end loop;
  end loop;

  return jsonb_build_object('sent_24h', v_sent_24h, 'sent_1h', v_sent_1h);
end;
$$;

create or replace function public.list_my_notifications(p_limit int default 30)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  return coalesce(
    (
      select jsonb_agg(row_to_json(t) order by t.created_at desc)
      from (
        select id, kind, title, body, link, meta, read_at, created_at
        from public.estate_notifications
        where member_id = public.current_member_id()
        order by created_at desc
        limit greatest(p_limit, 1)
      ) t
    ),
    '[]'::jsonb
  );
end;
$$;

create or replace function public.mark_notifications_read(p_ids uuid[] default null)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count int;
begin
  update public.estate_notifications
  set read_at = now()
  where member_id = public.current_member_id()
    and read_at is null
    and (p_ids is null or id = any(p_ids));

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

create or replace function public.unread_notification_count()
returns int
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::int
  from public.estate_notifications
  where member_id = public.current_member_id() and read_at is null;
$$;

-- Trigger: notify when meeting is scheduled
create or replace function public.trg_meeting_scheduled_notify()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' and new.status = 'scheduled' then
    perform public.notify_meeting_scheduled(new.id);
  elsif tg_op = 'UPDATE' and new.status = 'scheduled' and old.scheduled_at is distinct from new.scheduled_at then
    perform public.notify_meeting_scheduled(new.id);
  end if;
  return new;
end;
$$;

drop trigger if exists meeting_scheduled_notify on public.estate_meetings;
create trigger meeting_scheduled_notify
  after insert or update of scheduled_at, status on public.estate_meetings
  for each row execute function public.trg_meeting_scheduled_notify();

-- RLS
alter table public.estate_notifications enable row level security;
alter table public.meeting_reminder_sent enable row level security;
alter table public.complaints enable row level security;

drop policy if exists "notifications_select_own" on public.estate_notifications;
create policy "notifications_select_own" on public.estate_notifications for select
  using (member_id = public.current_member_id());

drop policy if exists "notifications_update_own" on public.estate_notifications;
create policy "notifications_update_own" on public.estate_notifications for update
  using (member_id = public.current_member_id());

drop policy if exists "reminder_sent_select_staff" on public.meeting_reminder_sent;
create policy "reminder_sent_select_staff" on public.meeting_reminder_sent for select
  using (
    exists (
      select 1 from public.estate_meetings m
      where m.id = meeting_id and m.estate_id = public.current_estate_id()
        and (public.current_member_role() = 'manager' or public.can_manage_governance())
    )
  );

drop policy if exists "complaints_select_estate" on public.complaints;
create policy "complaints_select_estate" on public.complaints for select
  using (estate_id = public.current_estate_id());

drop policy if exists "complaints_insert_member" on public.complaints;
create policy "complaints_insert_member" on public.complaints for insert
  with check (
    estate_id = public.current_estate_id()
    and member_id = public.current_member_id()
  );

drop policy if exists "complaints_update_handler" on public.complaints;
create policy "complaints_update_handler" on public.complaints for update
  using (public.can_handle_complaint(id));

do $$
begin
  alter publication supabase_realtime add table public.estate_notifications;
exception when duplicate_object then null;
end $$;


insert into supabase_migrations.schema_migrations(version,name) values ('20250531130000','governance_notifications_complaint_routing');
COMMIT;


-- 20250608120000_estate_ops_enhancements.sql


BEGIN;

-- Estate ops: LocationIQ panic GPS, service suspension, levy reconciliation, meeting transcripts

do $$ begin
  create type transcript_status as enum ('none', 'processing', 'draft', 'published');
exception when duplicate_object then null; end $$;

do $$ begin
  create type levy_reconciliation_status as enum ('unmatched', 'matched', 'disputed', 'written_off');
exception when duplicate_object then null; end $$;

-- Panic / incident GPS
alter table public.security_incidents
  add column if not exists latitude double precision,
  add column if not exists longitude double precision;

-- Resident service period
alter table public.estate_members
  add column if not exists service_active_until timestamptz;

-- Levy config
alter table public.levies
  add column if not exists grace_days int not null default 7,
  add column if not exists service_valid_until timestamptz;

-- Payment reconciliation
alter table public.levy_payments
  add column if not exists paid_at timestamptz not null default now(),
  add column if not exists reconciliation_status levy_reconciliation_status not null default 'unmatched',
  add column if not exists reconciled_at timestamptz,
  add column if not exists reconciled_by uuid references public.estate_members (id) on delete set null,
  add column if not exists reconciliation_note text not null default '';

-- Meeting audio / transcript
alter table public.estate_meetings
  add column if not exists transcript_text text not null default '',
  add column if not exists transcript_status transcript_status not null default 'none',
  add column if not exists audio_storage_path text,
  add column if not exists recording_disclosed boolean not null default false;

create or replace function public.is_member_service_suspended(p_member_id uuid default null)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.estate_members em
    where em.id = coalesce(p_member_id, public.current_member_id())
      and em.role = 'resident'
      and em.status = 'active'
      and not (em.service_active_until is not null and em.service_active_until >= now())
      and (
        em.service_active_until < now()
        or (
          em.service_active_until is null
          and exists (
            select 1 from public.levies l
            where l.estate_id = em.estate_id
              and current_date > (coalesce(l.due_at::date, current_date) + l.grace_days)
              and not exists (
                select 1 from public.levy_payments lp
                where lp.levy_id = l.id and lp.member_id = em.id
              )
          )
        )
      )
  );
$$;

create or replace function public.restore_member_service(p_member_id uuid, p_levy_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_until timestamptz;
  v_estate_id uuid;
begin
  select coalesce(
    l.service_valid_until,
    l.due_at + interval '30 days'
  ), l.estate_id
  into v_until, v_estate_id
  from public.levies l
  where l.id = p_levy_id;

  if v_until is null then
    v_until := now() + interval '30 days';
  end if;

  update public.estate_members
  set service_active_until = greatest(coalesce(service_active_until, now()), v_until)
  where id = p_member_id and estate_id = v_estate_id;
end;
$$;

create or replace function public.report_security_incident(
  p_incident_type incident_type,
  p_title text,
  p_description text default null,
  p_location text default null,
  p_latitude double precision default null,
  p_longitude double precision default null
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

  if p_incident_type = 'panic' and public.is_member_service_suspended(v_member_id) then
    raise exception 'Service suspended — pay outstanding levy to restore panic access';
  end if;

  v_severity := case when p_incident_type = 'panic' then 'critical' else 'normal' end;

  insert into public.security_incidents (
    estate_id, reported_by, incident_type, severity, title, description, location, latitude, longitude
  )
  values (
    v_estate_id,
    v_member_id,
    p_incident_type,
    v_severity,
    coalesce(nullif(trim(p_title), ''), case when p_incident_type = 'panic' then 'PANIC ALERT' else 'Security incident' end),
    p_description,
    p_location,
    p_latitude,
    p_longitude
  )
  returning id into v_id;

  return v_id;
end;
$$;

-- Restore resident service when a levy payment is recorded
create or replace function public.on_levy_payment_restore_service()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.restore_member_service(NEW.member_id, NEW.levy_id);
  return NEW;
end;
$$;

drop trigger if exists levy_payment_restore_service on public.levy_payments;
create trigger levy_payment_restore_service
  after insert on public.levy_payments
  for each row execute function public.on_levy_payment_restore_service();

create or replace function public.reconcile_levy_payment(
  p_payment_id uuid,
  p_status levy_reconciliation_status,
  p_note text default ''
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.current_member_role() not in ('manager') and not public.is_platform_admin() then
    raise exception 'Manager access required';
  end if;

  update public.levy_payments lp
  set
    reconciliation_status = p_status,
    reconciliation_note = coalesce(p_note, ''),
    reconciled_at = now(),
    reconciled_by = public.current_member_id()
  from public.levies l
  where lp.id = p_payment_id
    and l.id = lp.levy_id
    and l.estate_id = public.current_estate_id();
end;
$$;

create or replace function public.manager_estate_overview()
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_estate_id uuid;
begin
  v_estate_id := public.current_estate_id();
  if public.current_member_role() <> 'manager' then
    raise exception 'Manager only';
  end if;

  return json_build_object(
    'activePanicCount', (
      select count(*)::int from public.security_incidents
      where estate_id = v_estate_id and incident_type = 'panic' and status in ('open', 'acknowledged')
    ),
    'suspendedResidents', (
      select count(*)::int from public.estate_members em
      where em.estate_id = v_estate_id and em.role = 'resident' and em.status = 'active'
        and public.is_member_service_suspended(em.id)
    ),
    'unmatchedPayments', (
      select count(*)::int from public.levy_payments lp
      join public.levies l on l.id = lp.levy_id
      where l.estate_id = v_estate_id and lp.reconciliation_status = 'unmatched'
    )
  );
end;
$$;

-- Managers reconcile levy payments
drop policy if exists "levy_payments_manager_update" on public.levy_payments;
create policy "levy_payments_manager_update" on public.levy_payments for update
  using (
    exists (
      select 1 from public.levies l
      where l.id = levy_id and l.estate_id = public.current_estate_id()
        and public.current_member_role() = 'manager'
    )
  );

insert into storage.buckets (id, name, public)
values ('meeting-recordings', 'meeting-recordings', false)
on conflict (id) do nothing;

drop policy if exists "meeting_recordings_estate_upload" on storage.objects;
create policy "meeting_recordings_estate_upload" on storage.objects for insert
  with check (
    bucket_id = 'meeting-recordings'
    and (storage.foldername(name))[1] = public.current_estate_id()::text
    and public.can_manage_governance()
  );

drop policy if exists "meeting_recordings_estate_read" on storage.objects;
create policy "meeting_recordings_estate_read" on storage.objects for select
  using (
    bucket_id = 'meeting-recordings'
    and (storage.foldername(name))[1] = public.current_estate_id()::text
  );

grant execute on function public.is_member_service_suspended(uuid) to authenticated;
grant execute on function public.restore_member_service(uuid, uuid) to authenticated;
grant execute on function public.reconcile_levy_payment(uuid, levy_reconciliation_status, text) to authenticated;
grant execute on function public.manager_estate_overview() to authenticated;


insert into supabase_migrations.schema_migrations(version,name) values ('20250608120000','estate_ops_enhancements');
COMMIT;


-- 20250608210000_security_and_perf_fixes.sql


BEGIN;

-- Security and performance fixes

-- 1. Fix join_estate: residents start with 0 balance (no demo seed)
create or replace function public.join_estate(
  p_slug text,
  p_unit_label text,
  p_household jsonb default '{}',
  p_role member_role default 'resident'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_estate_id uuid;
  v_member_id uuid;
begin
  if auth.uid() is null then raise exception 'Not authenticated'; end if;

  if p_role = 'manager' then
    raise exception 'Managers must complete estate setup instead';
  end if;

  select id into v_estate_id from public.estates where slug = lower(trim(p_slug));
  if not found then raise exception 'Estate not found'; end if;

  if exists (select 1 from public.estate_members where estate_id = v_estate_id and user_id = auth.uid()) then
    raise exception 'Already a member of this estate';
  end if;

  insert into public.estate_members (estate_id, user_id, role, unit_label, household)
  values (v_estate_id, auth.uid(), p_role, p_unit_label, p_household)
  returning id into v_member_id;

  insert into public.wallet_accounts (estate_id, member_id, balance)
  values (v_estate_id, v_member_id, 0);

  return v_member_id;
end;
$$;

-- 2. Fix report_security_incident: remove panic block for suspended residents.
--    Emergency reporting must never be gated on payment status.
create or replace function public.report_security_incident(
  p_incident_type incident_type,
  p_title text,
  p_description text default null,
  p_location text default null,
  p_latitude double precision default null,
  p_longitude double precision default null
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
    estate_id, reported_by, incident_type, severity, title, description, location, latitude, longitude
  )
  values (
    v_estate_id,
    v_member_id,
    p_incident_type,
    v_severity,
    coalesce(nullif(trim(p_title), ''), case when p_incident_type = 'panic' then 'PANIC ALERT' else 'Security incident' end),
    p_description,
    p_location,
    p_latitude,
    p_longitude
  )
  returning id into v_id;

  return v_id;
end;
$$;

-- 3. Restrict wallet_topup_paystack to service_role only.
--    The client must call the verify-paystack-topup Edge Function instead,
--    which verifies the reference with Paystack before crediting.
revoke execute on function public.wallet_topup_paystack(text, numeric) from authenticated;
grant execute on function public.wallet_topup_paystack(text, numeric) to service_role;

-- 4. Optimise manager_estate_overview: replace N+1 is_member_service_suspended calls
--    with a single inline expression.
create or replace function public.manager_estate_overview()
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_estate_id uuid;
begin
  v_estate_id := public.current_estate_id();
  if public.current_member_role() <> 'manager' then
    raise exception 'Manager only';
  end if;

  return json_build_object(
    'activePanicCount', (
      select count(*)::int
      from public.security_incidents
      where estate_id = v_estate_id
        and incident_type = 'panic'
        and status in ('open', 'acknowledged')
    ),
    'suspendedResidents', (
      select count(*)::int
      from public.estate_members em
      where em.estate_id = v_estate_id
        and em.role = 'resident'
        and em.status = 'active'
        and not (em.service_active_until is not null and em.service_active_until >= now())
        and (
          em.service_active_until < now()
          or (
            em.service_active_until is null
            and exists (
              select 1 from public.levies l
              where l.estate_id = em.estate_id
                and current_date > (coalesce(l.due_at::date, current_date) + l.grace_days)
                and not exists (
                  select 1 from public.levy_payments lp
                  where lp.levy_id = l.id and lp.member_id = em.id
                )
            )
          )
        )
    ),
    'unmatchedPayments', (
      select count(*)::int
      from public.levy_payments lp
      join public.levies l on l.id = lp.levy_id
      where l.estate_id = v_estate_id
        and lp.reconciliation_status = 'unmatched'
    )
  );
end;
$$;

-- 5. Optimise platform_list_estates: replace correlated subqueries with a single join+aggregation.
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
          count(em.id) filter (where em.status = 'active')::int               as member_count,
          count(em.id) filter (where em.role = 'manager' and em.status = 'active')::int as manager_count,
          count(em.id) filter (where em.role = 'resident' and em.status = 'active')::int as resident_count
        from public.estates e
        left join public.estate_members em on em.estate_id = e.id
        group by e.id
      ) t
    ),
    '[]'::jsonb
  );
end;
$$;

grant execute on function public.manager_estate_overview() to authenticated;
grant execute on function public.platform_list_estates() to authenticated;


insert into supabase_migrations.schema_migrations(version,name) values ('20250608210000','security_and_perf_fixes');
COMMIT;


-- 20250609120000_platform_geomap.sql


BEGIN;

-- Platform god-eye map: estate geofences + resident live locations

alter table public.estates
  add column if not exists center_latitude double precision,
  add column if not exists center_longitude double precision,
  add column if not exists geofence_radius_m int not null default 500;

create table if not exists public.member_location_latest (
  member_id uuid primary key references public.estate_members (id) on delete cascade,
  estate_id uuid not null references public.estates (id) on delete cascade,
  latitude double precision not null,
  longitude double precision not null,
  accuracy_m double precision,
  recorded_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_member_location_estate_recorded
  on public.member_location_latest (estate_id, recorded_at desc);

alter table public.member_location_latest enable row level security;

create or replace function public.haversine_m(
  lat1 double precision,
  lon1 double precision,
  lat2 double precision,
  lon2 double precision
)
returns double precision
language sql
immutable
as $$
  select 2 * 6371000 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2) +
    cos(radians(lat1)) * cos(radians(lat2)) *
    power(sin(radians(lon2 - lon1) / 2), 2)
  ));
$$;

create or replace function public.record_member_location(
  p_latitude double precision,
  p_longitude double precision,
  p_accuracy_m double precision default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_member_id uuid;
  v_estate_id uuid;
begin
  v_member_id := public.current_member_id();
  v_estate_id := public.current_estate_id();
  if v_member_id is null then raise exception 'Not authenticated'; end if;
  if public.current_member_role() <> 'resident' then
    raise exception 'Residents only';
  end if;

  insert into public.member_location_latest (
    member_id, estate_id, latitude, longitude, accuracy_m, recorded_at, updated_at
  )
  values (
    v_member_id,
    v_estate_id,
    p_latitude,
    p_longitude,
    p_accuracy_m,
    now(),
    now()
  )
  on conflict (member_id) do update set
    estate_id = excluded.estate_id,
    latitude = excluded.latitude,
    longitude = excluded.longitude,
    accuracy_m = excluded.accuracy_m,
    recorded_at = excluded.recorded_at,
    updated_at = now();
end;
$$;

create or replace function public.platform_geomap_snapshot(p_active_within_minutes int default 15)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_cutoff timestamptz := now() - make_interval(mins => greatest(p_active_within_minutes, 1));
begin
  if not public.is_platform_admin() then
    raise exception 'Platform admin access required';
  end if;

  return jsonb_build_object(
    'estates', coalesce((
      select jsonb_agg(row_to_json(t) order by t.name)
      from (
        select
          e.id,
          e.name,
          e.slug,
          e.city,
          e.status::text as status,
          e.address,
          e.center_latitude,
          e.center_longitude,
          e.geofence_radius_m,
          (
            select count(*)::int from public.estate_members em
            where em.estate_id = e.id and em.role = 'resident' and em.status = 'active'
          ) as resident_count,
          (
            select count(*)::int
            from public.member_location_latest ml
            join public.estate_members em on em.id = ml.member_id
            where ml.estate_id = e.id
              and em.role = 'resident'
              and em.status = 'active'
              and ml.recorded_at >= v_cutoff
          ) as active_resident_count
        from public.estates e
        order by e.name
      ) t
    ), '[]'::jsonb),
    'residents', coalesce((
      select jsonb_agg(row_to_json(r) order by r.outside_radius desc, r.distance_m desc nulls last)
      from (
        select
          ml.member_id,
          ml.estate_id,
          e.name as estate_name,
          em.unit_label,
          p.full_name,
          ml.latitude,
          ml.longitude,
          ml.accuracy_m,
          ml.recorded_at,
          case
            when e.center_latitude is null or e.center_longitude is null then null
            else public.haversine_m(e.center_latitude, e.center_longitude, ml.latitude, ml.longitude)
          end as distance_m,
          case
            when e.center_latitude is null or e.center_longitude is null then null
            else public.haversine_m(e.center_latitude, e.center_longitude, ml.latitude, ml.longitude)
              <= e.geofence_radius_m
          end as inside_geofence,
          case
            when e.center_latitude is null or e.center_longitude is null then false
            else public.haversine_m(e.center_latitude, e.center_longitude, ml.latitude, ml.longitude)
              > e.geofence_radius_m
          end as outside_radius
        from public.member_location_latest ml
        join public.estate_members em on em.id = ml.member_id
        join public.estates e on e.id = ml.estate_id
        left join public.profiles p on p.id = em.user_id
        where em.role = 'resident'
          and em.status = 'active'
          and ml.recorded_at >= v_cutoff
      ) r
    ), '[]'::jsonb),
    'generated_at', to_jsonb(now())
  );
end;
$$;

create or replace function public.manager_geomap_snapshot(p_active_within_minutes int default 15)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_estate_id uuid;
  v_cutoff timestamptz := now() - make_interval(mins => greatest(p_active_within_minutes, 1));
begin
  v_estate_id := public.current_estate_id();
  if public.current_member_role() <> 'manager' then
    raise exception 'Manager access required';
  end if;

  return jsonb_build_object(
    'estates', coalesce((
      select jsonb_agg(row_to_json(t))
      from (
        select
          e.id,
          e.name,
          e.slug,
          e.city,
          e.status::text as status,
          e.address,
          e.center_latitude,
          e.center_longitude,
          e.geofence_radius_m,
          (
            select count(*)::int from public.estate_members em
            where em.estate_id = e.id and em.role = 'resident' and em.status = 'active'
          ) as resident_count,
          (
            select count(*)::int
            from public.member_location_latest ml
            where ml.estate_id = e.id and ml.recorded_at >= v_cutoff
          ) as active_resident_count
        from public.estates e
        where e.id = v_estate_id
      ) t
    ), '[]'::jsonb),
    'residents', coalesce((
      select jsonb_agg(row_to_json(r) order by r.outside_radius desc, r.distance_m desc nulls last)
      from (
        select
          ml.member_id,
          ml.estate_id,
          e.name as estate_name,
          em.unit_label,
          p.full_name,
          ml.latitude,
          ml.longitude,
          ml.accuracy_m,
          ml.recorded_at,
          public.haversine_m(e.center_latitude, e.center_longitude, ml.latitude, ml.longitude) as distance_m,
          public.haversine_m(e.center_latitude, e.center_longitude, ml.latitude, ml.longitude)
            <= e.geofence_radius_m as inside_geofence,
          public.haversine_m(e.center_latitude, e.center_longitude, ml.latitude, ml.longitude)
            > e.geofence_radius_m as outside_radius
        from public.member_location_latest ml
        join public.estate_members em on em.id = ml.member_id
        join public.estates e on e.id = ml.estate_id
        left join public.profiles p on p.id = em.user_id
        where ml.estate_id = v_estate_id
          and em.role = 'resident'
          and em.status = 'active'
          and ml.recorded_at >= v_cutoff
          and e.center_latitude is not null
          and e.center_longitude is not null
      ) r
    ), '[]'::jsonb),
    'generated_at', to_jsonb(now())
  );
end;
$$;

create or replace function public.platform_update_estate_geofence(
  p_estate_id uuid,
  p_latitude double precision,
  p_longitude double precision,
  p_radius_m int default 500
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_platform_admin() then
    raise exception 'Platform admin access required';
  end if;
  if p_radius_m < 50 or p_radius_m > 50000 then
    raise exception 'Radius must be between 50m and 50km';
  end if;

  update public.estates
  set
    center_latitude = p_latitude,
    center_longitude = p_longitude,
    geofence_radius_m = p_radius_m
  where id = p_estate_id;
end;
$$;

create or replace function public.manager_update_estate_geofence(
  p_latitude double precision,
  p_longitude double precision,
  p_radius_m int default 500
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare v_estate_id uuid;
begin
  v_estate_id := public.current_estate_id();
  if public.current_member_role() <> 'manager' then
    raise exception 'Manager access required';
  end if;
  if p_radius_m < 50 or p_radius_m > 50000 then
    raise exception 'Radius must be between 50m and 50km';
  end if;

  update public.estates
  set
    center_latitude = p_latitude,
    center_longitude = p_longitude,
    geofence_radius_m = p_radius_m
  where id = v_estate_id;
end;
$$;

drop policy if exists "member_location_select_staff" on public.member_location_latest;
create policy "member_location_select_staff" on public.member_location_latest for select
  using (
    public.is_platform_admin()
    or (
      estate_id = public.current_estate_id()
      and public.current_member_role() in ('manager', 'guard')
    )
  );

drop policy if exists "member_location_upsert_own" on public.member_location_latest;
create policy "member_location_upsert_own" on public.member_location_latest for all
  using (member_id = public.current_member_id())
  with check (member_id = public.current_member_id());

update public.estates
set
  center_latitude = coalesce(center_latitude, 6.4550),
  center_longitude = coalesce(center_longitude, 3.3941),
  geofence_radius_m = coalesce(nullif(geofence_radius_m, 0), 800)
where slug = 'verdant-heights';

grant execute on function public.record_member_location(double precision, double precision, double precision) to authenticated;
grant execute on function public.platform_geomap_snapshot(int) to authenticated;
grant execute on function public.manager_geomap_snapshot(int) to authenticated;
grant execute on function public.platform_update_estate_geofence(uuid, double precision, double precision, int) to authenticated;
grant execute on function public.manager_update_estate_geofence(double precision, double precision, int) to authenticated;

do $$ begin
  alter publication supabase_realtime add table public.member_location_latest;
exception when duplicate_object then null;
end $$;


insert into supabase_migrations.schema_migrations(version,name) values ('20250609120000','platform_geomap');
COMMIT;


-- 20250609121000_profile_avatars.sql


BEGIN;

-- Profile avatar storage (public read, user-scoped write)

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Avatar images are publicly accessible" on storage.objects;
create policy "Avatar images are publicly accessible"
  on storage.objects for select
  using (bucket_id = 'avatars');

drop policy if exists "Users can upload their own avatar" on storage.objects;
create policy "Users can upload their own avatar"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can update their own avatar" on storage.objects;
create policy "Users can update their own avatar"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can delete their own avatar" on storage.objects;
create policy "Users can delete their own avatar"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );


insert into supabase_migrations.schema_migrations(version,name) values ('20250609121000','profile_avatars');
COMMIT;


-- 20250609130000_estates_member_select_rls.sql


BEGIN;

-- Let members read their estate row when joining estate_members (fixes null estates(*) on SSR)

drop policy if exists "estates_select_member" on public.estates;

create policy "estates_select_member" on public.estates for select
  using (
    id in (
      select em.estate_id
      from public.estate_members em
      where em.user_id = auth.uid()
        and em.status = 'active'
    )
  );


insert into supabase_migrations.schema_migrations(version,name) values ('20250609130000','estates_member_select_rls');
COMMIT;


-- 20250610120000_vehicle_stickers.sql


BEGIN;

-- Vehicle parking stickers: platform admin policy + manager issuance

create extension if not exists pgcrypto;

alter table public.estates
  add column if not exists vehicle_stickers_enabled boolean not null default false,
  add column if not exists vehicle_sticker_resident_quota int not null default 0;

create table if not exists public.vehicle_stickers (
  id uuid primary key default gen_random_uuid(),
  estate_id uuid not null references public.estates (id) on delete cascade,
  member_id uuid not null references public.estate_members (id) on delete cascade,
  vehicle_plate text not null,
  sticker_code text not null,
  status text not null default 'active' check (status in ('active', 'revoked')),
  issued_by uuid references public.estate_members (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (estate_id, sticker_code),
  unique (estate_id, member_id)
);

create index if not exists idx_vehicle_stickers_estate on public.vehicle_stickers (estate_id, status);
alter table public.vehicle_stickers enable row level security;

drop policy if exists "vehicle_stickers_select_estate" on public.vehicle_stickers;
create policy "vehicle_stickers_select_estate" on public.vehicle_stickers for select
  using (
    estate_id = public.current_estate_id()
    and (
      public.current_member_role() in ('manager', 'guard')
      or member_id = public.current_member_id()
      or public.is_platform_admin()
    )
  );

create or replace function public.platform_set_vehicle_sticker_policy(
  p_estate_id uuid,
  p_enabled boolean,
  p_resident_quota int
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_platform_admin() then raise exception 'Platform admin access required'; end if;
  if p_resident_quota < 0 or p_resident_quota > 10000 then
    raise exception 'Quota must be between 0 and 10000';
  end if;
  update public.estates
  set vehicle_stickers_enabled = p_enabled, vehicle_sticker_resident_quota = p_resident_quota
  where id = p_estate_id;
  perform public.platform_write_audit(
    'estate.vehicle_stickers_policy', 'estate', p_estate_id, p_estate_id,
    jsonb_build_object('enabled', p_enabled, 'resident_quota', p_resident_quota)
  );
end;
$$;

create or replace function public.vehicle_sticker_summary()
returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare v_estate_id uuid; v_enabled boolean; v_quota int; v_used int;
begin
  v_estate_id := public.current_estate_id();
  if v_estate_id is null then raise exception 'No estate membership'; end if;
  select vehicle_stickers_enabled, vehicle_sticker_resident_quota into v_enabled, v_quota
  from public.estates where id = v_estate_id;
  select count(distinct member_id)::int into v_used from public.vehicle_stickers
  where estate_id = v_estate_id and status = 'active';
  return jsonb_build_object(
    'enabled', coalesce(v_enabled, false),
    'resident_quota', coalesce(v_quota, 0),
    'residents_issued', coalesce(v_used, 0),
    'remaining', greatest(coalesce(v_quota, 0) - coalesce(v_used, 0), 0)
  );
end;
$$;

create or replace function public.manager_issue_vehicle_sticker(p_member_id uuid, p_vehicle_plate text)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  v_estate_id uuid; v_enabled boolean; v_quota int; v_used int;
  v_code text; v_id uuid; v_attempt int; v_plate text;
begin
  v_estate_id := public.current_estate_id();
  if public.current_member_role() <> 'manager' then raise exception 'Manager access required'; end if;
  v_plate := upper(trim(p_vehicle_plate));
  if length(v_plate) < 3 then raise exception 'Enter a valid vehicle plate'; end if;
  select vehicle_stickers_enabled, vehicle_sticker_resident_quota into v_enabled, v_quota
  from public.estates where id = v_estate_id;
  if not coalesce(v_enabled, false) then
    raise exception 'Vehicle stickers not enabled. Contact platform admin.';
  end if;
  if not exists (
    select 1 from public.estate_members
    where id = p_member_id and estate_id = v_estate_id and role = 'resident' and status = 'active'
  ) then raise exception 'Resident not found'; end if;
  select count(distinct member_id)::int into v_used from public.vehicle_stickers
  where estate_id = v_estate_id and status = 'active';
  if v_used >= v_quota and not exists (
    select 1 from public.vehicle_stickers where estate_id = v_estate_id and member_id = p_member_id and status = 'active'
  ) then raise exception 'Resident sticker quota reached (%).', v_quota; end if;
  v_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
  for v_attempt in 1..8 loop
    begin
      insert into public.vehicle_stickers (estate_id, member_id, vehicle_plate, sticker_code, issued_by)
      values (v_estate_id, p_member_id, v_plate, v_code, public.current_member_id())
      on conflict (estate_id, member_id) do update set
        vehicle_plate = excluded.vehicle_plate, sticker_code = excluded.sticker_code,
        status = 'active', issued_by = excluded.issued_by, created_at = now()
      returning id, sticker_code into v_id, v_code;
      exit;
    exception when unique_violation then
      v_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
    end;
  end loop;
  return jsonb_build_object('id', v_id, 'sticker_code', v_code, 'vehicle_plate', v_plate, 'member_id', p_member_id);
end;
$$;

create or replace function public.manager_revoke_vehicle_sticker(p_sticker_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if public.current_member_role() <> 'manager' then raise exception 'Manager access required'; end if;
  update public.vehicle_stickers set status = 'revoked'
  where id = p_sticker_id and estate_id = public.current_estate_id();
end;
$$;

create or replace function public.verify_visitor_code(p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_visitor public.visitors%rowtype; v_other public.visitors%rowtype; v_sticker public.vehicle_stickers%rowtype;
  v_member_id uuid; v_estate_id uuid; v_estate_name text; v_other_estate_name text;
  v_direction entry_direction; v_next_status visitor_status; v_entry_id uuid; v_normalized text;
  v_resident_name text; v_unit text;
begin
  v_normalized := upper(trim(p_code));
  if v_normalized is null or length(v_normalized) < 4 then
    return jsonb_build_object('status', 'denied', 'message', 'Enter a valid 6-character visitor code.');
  end if;
  v_member_id := public.current_member_id();
  if v_member_id is null then return jsonb_build_object('status', 'denied', 'message', 'Not authenticated.'); end if;
  if public.current_member_role() not in ('guard', 'manager') then
    return jsonb_build_object('status', 'denied', 'message', 'Only security staff can verify codes.');
  end if;
  v_estate_id := public.current_estate_id();
  select name into v_estate_name from public.estates where id = v_estate_id;
  select * into v_visitor from public.visitors v where v.estate_id = v_estate_id and upper(v.code) = v_normalized;
  if not found then
    select * into v_sticker from public.vehicle_stickers vs
    where vs.estate_id = v_estate_id and upper(vs.sticker_code) = v_normalized and vs.status = 'active';
    if found then
      select p.full_name, em.unit_label into v_resident_name, v_unit
      from public.estate_members em left join public.profiles p on p.id = em.user_id where em.id = v_sticker.member_id;
      insert into public.entry_logs (estate_id, visitor_id, who, entry_type, unit_label, direction, code, verified_by)
      values (v_estate_id, null, coalesce(v_resident_name, 'Resident') || ' · ' || v_sticker.vehicle_plate,
        'resident', v_unit, 'in', v_sticker.sticker_code, v_member_id) returning id into v_entry_id;
      return jsonb_build_object('status', 'ok', 'message', 'Vehicle sticker verified.',
        'visitor', jsonb_build_object('name', coalesce(v_resident_name, 'Resident'), 'code', v_sticker.sticker_code,
          'status', 'arrived', 'host_unit', v_unit, 'vehicle', v_sticker.vehicle_plate, 'kind', 'vehicle_sticker'));
    end if;
    select v.* into v_other from public.visitors v where upper(v.code) = v_normalized order by v.created_at desc limit 1;
    if found then
      select name into v_other_estate_name from public.estates where id = v_other.estate_id;
      return jsonb_build_object('status', 'denied', 'message',
        format('Code belongs to "%s", not "%s".', coalesce(v_other_estate_name, 'another estate'), coalesce(v_estate_name, 'your estate')));
    end if;
    return jsonb_build_object('status', 'denied', 'message', 'Invalid or unknown code.');
  end if;
  if v_visitor.status = 'exited' then return jsonb_build_object('status', 'denied', 'message', 'Code already used.'); end if;
  if now() < v_visitor.valid_from then return jsonb_build_object('status', 'denied', 'message', 'Invite not yet valid.'); end if;
  if now() > v_visitor.valid_to then return jsonb_build_object('status', 'denied', 'message', 'Invite expired.'); end if;
  if v_visitor.status = 'pending' then v_direction := 'in'; v_next_status := 'arrived'; else v_direction := 'out'; v_next_status := 'exited'; end if;
  update public.visitors set status = v_next_status where id = v_visitor.id;
  insert into public.entry_logs (estate_id, visitor_id, who, entry_type, unit_label, direction, code, verified_by)
  select v_visitor.estate_id, v_visitor.id, v_visitor.name, 'visitor', em.unit_label, v_direction, v_visitor.code, v_member_id
  from public.estate_members em where em.id = v_visitor.host_member_id returning id into v_entry_id;
  return jsonb_build_object('status', 'ok',
    'message', case when v_direction = 'in' then 'Entry approved.' else 'Exit logged.' end,
    'visitor', jsonb_build_object('id', v_visitor.id, 'name', v_visitor.name, 'code', v_visitor.code,
      'status', v_next_status, 'host_unit', (select unit_label from public.estate_members where id = v_visitor.host_member_id),
      'vehicle', v_visitor.vehicle, 'kind', 'visitor'));
end;
$$;

grant execute on function public.platform_set_vehicle_sticker_policy(uuid, boolean, int) to authenticated;
grant execute on function public.vehicle_sticker_summary() to authenticated;
grant execute on function public.manager_issue_vehicle_sticker(uuid, text) to authenticated;
grant execute on function public.manager_revoke_vehicle_sticker(uuid) to authenticated;


insert into supabase_migrations.schema_migrations(version,name) values ('20250610120000','vehicle_stickers');
COMMIT;


-- 20250610130000_fix_vehicle_sticker_random.sql


BEGIN;

-- Fix: gen_random_bytes requires pgcrypto; use gen_random_uuid() for sticker codes

create extension if not exists pgcrypto;

create or replace function public.manager_issue_vehicle_sticker(p_member_id uuid, p_vehicle_plate text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_estate_id uuid; v_enabled boolean; v_quota int; v_used int;
  v_code text; v_id uuid; v_attempt int; v_plate text;
begin
  v_estate_id := public.current_estate_id();
  if public.current_member_role() <> 'manager' then raise exception 'Manager access required'; end if;
  v_plate := upper(trim(p_vehicle_plate));
  if length(v_plate) < 3 then raise exception 'Enter a valid vehicle plate'; end if;
  select vehicle_stickers_enabled, vehicle_sticker_resident_quota into v_enabled, v_quota
  from public.estates where id = v_estate_id;
  if not coalesce(v_enabled, false) then
    raise exception 'Vehicle stickers not enabled. Contact platform admin.';
  end if;
  if not exists (
    select 1 from public.estate_members
    where id = p_member_id and estate_id = v_estate_id and role = 'resident' and status = 'active'
  ) then raise exception 'Resident not found'; end if;
  select count(distinct member_id)::int into v_used from public.vehicle_stickers
  where estate_id = v_estate_id and status = 'active';
  if v_used >= v_quota and not exists (
    select 1 from public.vehicle_stickers where estate_id = v_estate_id and member_id = p_member_id and status = 'active'
  ) then raise exception 'Resident sticker quota reached (%).', v_quota; end if;
  v_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
  for v_attempt in 1..8 loop
    begin
      insert into public.vehicle_stickers (estate_id, member_id, vehicle_plate, sticker_code, issued_by)
      values (v_estate_id, p_member_id, v_plate, v_code, public.current_member_id())
      on conflict (estate_id, member_id) do update set
        vehicle_plate = excluded.vehicle_plate, sticker_code = excluded.sticker_code,
        status = 'active', issued_by = excluded.issued_by, created_at = now()
      returning id, sticker_code into v_id, v_code;
      exit;
    exception when unique_violation then
      v_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
    end;
  end loop;
  return jsonb_build_object('id', v_id, 'sticker_code', v_code, 'vehicle_plate', v_plate, 'member_id', p_member_id);
end;
$$;


insert into supabase_migrations.schema_migrations(version,name) values ('20250610130000','fix_vehicle_sticker_random');
COMMIT;


-- 20250610140000_estate_discussions.sql


BEGIN;

-- Estate discussions: community channels (#announcements manager-only, #general all members)

create extension if not exists pgcrypto;

alter table public.estates
  add column if not exists modules jsonb not null default '{"marketplace":true,"artisans":true,"governance":true,"discussions":true}'::jsonb;

do $$ begin
  create type discussion_channel_kind as enum ('announcements', 'general', 'topic');
exception when duplicate_object then null; end $$;

do $$ begin
  create type discussion_post_policy as enum ('managers_only', 'all_members');
exception when duplicate_object then null; end $$;

create table if not exists public.discussion_channels (
  id uuid primary key default gen_random_uuid(),
  estate_id uuid not null references public.estates (id) on delete cascade,
  kind discussion_channel_kind not null default 'topic',
  name text not null,
  description text,
  post_policy discussion_post_policy not null default 'all_members',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create unique index if not exists idx_discussion_channels_estate_kind
  on public.discussion_channels (estate_id, kind)
  where kind in ('announcements', 'general');

create index if not exists idx_discussion_channels_estate on public.discussion_channels (estate_id, sort_order);

create table if not exists public.discussion_messages (
  id uuid primary key default gen_random_uuid(),
  channel_id uuid not null references public.discussion_channels (id) on delete cascade,
  member_id uuid not null references public.estate_members (id) on delete cascade,
  body text not null check (char_length(trim(body)) > 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_discussion_messages_channel on public.discussion_messages (channel_id, created_at desc);

-- Module helpers
create or replace function public.is_discussions_enabled()
returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select (e.modules ->> 'discussions')::boolean from public.estates e where e.id = public.current_estate_id()),
    true
  );
$$;

create or replace function public.can_read_discussion_channel(p_channel_id uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.discussion_channels c
    where c.id = p_channel_id
      and c.estate_id = public.current_estate_id()
      and public.is_discussions_enabled()
  );
$$;

create or replace function public.can_post_discussion_channel(p_channel_id uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.discussion_channels c
    where c.id = p_channel_id
      and c.estate_id = public.current_estate_id()
      and public.is_discussions_enabled()
      and public.current_member_id() is not null
      and (
        (c.post_policy = 'all_members' and public.current_member_role() in ('resident', 'manager', 'guard'))
        or (c.post_policy = 'managers_only' and public.current_member_role() = 'manager')
      )
  );
$$;

create or replace function public.ensure_discussion_channels()
returns void
language plpgsql security definer set search_path = public as $$
declare v_estate_id uuid;
begin
  v_estate_id := public.current_estate_id();
  if v_estate_id is null then return; end if;
  if not public.is_discussions_enabled() then return; end if;

  if not exists (select 1 from public.discussion_channels where estate_id = v_estate_id and kind = 'announcements') then
    insert into public.discussion_channels (estate_id, kind, name, description, post_policy, sort_order)
    values (v_estate_id, 'announcements', 'Announcements', 'Official updates from estate management', 'managers_only', 0);
  end if;
  if not exists (select 1 from public.discussion_channels where estate_id = v_estate_id and kind = 'general') then
    insert into public.discussion_channels (estate_id, kind, name, description, post_policy, sort_order)
    values (v_estate_id, 'general', 'General', 'Chat with your neighbours', 'all_members', 1);
  end if;
end;
$$;

create or replace function public.ensure_discussion_channels_for_estate(p_estate_id uuid)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.discussion_channels where estate_id = p_estate_id and kind = 'announcements') then
    insert into public.discussion_channels (estate_id, kind, name, description, post_policy, sort_order)
    values (p_estate_id, 'announcements', 'Announcements', 'Official updates from estate management', 'managers_only', 0);
  end if;
  if not exists (select 1 from public.discussion_channels where estate_id = p_estate_id and kind = 'general') then
    insert into public.discussion_channels (estate_id, kind, name, description, post_policy, sort_order)
    values (p_estate_id, 'general', 'General', 'Chat with your neighbours', 'all_members', 1);
  end if;
end;
$$;

-- Extend platform module toggle
create or replace function public.platform_update_estate_modules(
  p_estate_id uuid,
  p_marketplace boolean default null,
  p_artisans boolean default null,
  p_governance boolean default null,
  p_discussions boolean default null
)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_modules jsonb;
begin
  if not public.is_platform_admin() then raise exception 'Platform admin access required'; end if;

  select coalesce(modules, '{}'::jsonb) into v_modules from public.estates where id = p_estate_id;
  if not found then raise exception 'Estate not found'; end if;

  if p_marketplace is not null then v_modules := v_modules || jsonb_build_object('marketplace', p_marketplace); end if;
  if p_artisans is not null then v_modules := v_modules || jsonb_build_object('artisans', p_artisans); end if;
  if p_governance is not null then v_modules := v_modules || jsonb_build_object('governance', p_governance); end if;
  if p_discussions is not null then v_modules := v_modules || jsonb_build_object('discussions', p_discussions); end if;

  update public.estates set modules = v_modules where id = p_estate_id;

  if coalesce((v_modules ->> 'discussions')::boolean, true) then
    perform public.ensure_discussion_channels_for_estate(p_estate_id);
  end if;

  perform public.platform_write_audit(
    'estate.modules', 'estate', p_estate_id, p_estate_id, v_modules
  );

  return v_modules;
end;
$$;

-- Seed defaults for existing estates with discussions enabled
insert into public.discussion_channels (estate_id, kind, name, description, post_policy, sort_order)
select e.id, 'announcements', 'Announcements', 'Official updates from estate management', 'managers_only', 0
from public.estates e
where coalesce((e.modules ->> 'discussions')::boolean, true)
  and not exists (
    select 1 from public.discussion_channels c where c.estate_id = e.id and c.kind = 'announcements'
  );

insert into public.discussion_channels (estate_id, kind, name, description, post_policy, sort_order)
select e.id, 'general', 'General', 'Chat with your neighbours', 'all_members', 1
from public.estates e
where coalesce((e.modules ->> 'discussions')::boolean, true)
  and not exists (
    select 1 from public.discussion_channels c where c.estate_id = e.id and c.kind = 'general'
  );

alter table public.discussion_channels enable row level security;
alter table public.discussion_messages enable row level security;

drop policy if exists "discussion_channels_select" on public.discussion_channels;
create policy "discussion_channels_select" on public.discussion_channels for select
  using (estate_id = public.current_estate_id() and public.is_discussions_enabled());

drop policy if exists "discussion_channels_manage" on public.discussion_channels;
create policy "discussion_channels_manage" on public.discussion_channels for all
  using (estate_id = public.current_estate_id() and public.current_member_role() = 'manager')
  with check (estate_id = public.current_estate_id() and public.current_member_role() = 'manager');

drop policy if exists "discussion_messages_select" on public.discussion_messages;
create policy "discussion_messages_select" on public.discussion_messages for select
  using (public.can_read_discussion_channel(channel_id));

drop policy if exists "discussion_messages_insert" on public.discussion_messages;
create policy "discussion_messages_insert" on public.discussion_messages for insert
  with check (
    member_id = public.current_member_id()
    and public.can_post_discussion_channel(channel_id)
  );

drop policy if exists "discussion_messages_delete_manager" on public.discussion_messages;
create policy "discussion_messages_delete_manager" on public.discussion_messages for delete
  using (
    public.current_member_role() = 'manager'
    and exists (
      select 1 from public.discussion_channels c
      where c.id = channel_id and c.estate_id = public.current_estate_id()
    )
  );

do $$
begin
  alter publication supabase_realtime add table public.discussion_messages;
exception when duplicate_object then null;
end $$;

grant execute on function public.ensure_discussion_channels() to authenticated;
grant execute on function public.is_discussions_enabled() to authenticated;


insert into supabase_migrations.schema_migrations(version,name) values ('20250610140000','estate_discussions');
COMMIT;


-- 20250610150000_visitor_entry_exit_codes.sql


BEGIN;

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


insert into supabase_migrations.schema_migrations(version,name) values ('20250610150000','visitor_entry_exit_codes');
COMMIT;


-- 20250622120000_artisan_verticals.sql


BEGIN;

-- Oya Fix / Med / Glow / Wash service verticals on artisans
alter table public.artisans
  add column if not exists vertical text not null default 'fix';

comment on column public.artisans.vertical is 'Service hub: fix | med | glow | wash';

create index if not exists artisans_vertical_idx on public.artisans (vertical);

update public.artisans set vertical = 'wash' where category ilike '%clean%' and vertical = 'fix';

-- Platform-wide providers (visible to all estates via estate_id is null)
insert into public.artisans (estate_id, name, category, vertical, rating, jobs_count, rate_from, eta, distance, verified, emergency, emoji)
select v.estate_id, v.name, v.category, v.vertical, v.rating, v.jobs_count, v.rate_from, v.eta, v.distance, v.verified, v.emergency, v.emoji
from (
  values
    (null::uuid, 'Nurse Amaka', 'Home nursing', 'med', 4.9, 186, 15000, '45 min', 'At home', true, true, '🩺'),
    (null, 'PhysioPlus Lagos', 'Physiotherapy', 'med', 4.8, 94, 18000, '1 hr', 'At home', true, false, '💪'),
    (null, 'MedDrop Pharmacy', 'Pharmacy delivery', 'med', 4.7, 320, 2500, '30 min', 'Estate gate', true, true, '💊'),
    (null, 'CareLink NG', 'Elder care', 'med', 4.9, 67, 22000, '2 hrs', 'At home', true, false, '❤️'),
    (null, 'Glow Studio by Titi', 'Hair styling', 'glow', 5.0, 412, 12000, '1 hr', 'At home', true, false, '💇'),
    (null, 'BeautyOnCall', 'Makeup & glam', 'glow', 4.9, 278, 18000, '1.5 hrs', 'At home', true, false, '💄'),
    (null, 'Zen Spa Mobile', 'Spa & massage', 'glow', 4.8, 156, 25000, '1 hr', 'At home', true, false, '🧖'),
    (null, 'Polished Nails NG', 'Nails', 'glow', 4.7, 203, 8000, '45 min', 'At home', true, false, '💅'),
    (null, 'FreshFold Laundry', 'Wash & fold', 'wash', 4.9, 890, 6000, '24 hrs', 'Pickup', true, false, '👕'),
    (null, 'Press & Go', 'Ironing only', 'wash', 4.8, 445, 4500, 'Same day', 'Pickup', true, false, '👔'),
    (null, 'Sparkle Deep Clean', 'Deep cleaning', 'wash', 4.9, 312, 18000, '3 hrs', 'At home', true, false, '✨'),
    (null, 'AutoShine Estate', 'Car wash', 'wash', 4.7, 128, 5000, '45 min', 'Parking', true, false, '🚗')
) as v(estate_id, name, category, vertical, rating, jobs_count, rate_from, eta, distance, verified, emergency, emoji)
where not exists (
  select 1 from public.artisans a
  where a.estate_id is not distinct from v.estate_id
    and a.name = v.name
    and a.vertical = v.vertical
);


insert into supabase_migrations.schema_migrations(version,name) values ('20250622120000','artisan_verticals');
COMMIT;


-- 20250622140000_platform_external_orders.sql


BEGIN;

-- Mirror OyaDrop (external marketplace) orders into MyVila orders for unified history.

alter table public.orders
  add column if not exists source text not null default 'marketplace',
  add column if not exists external_order_id text,
  add column if not exists label text,
  add column if not exists metadata jsonb not null default '{}'::jsonb;

comment on column public.orders.source is 'Order origin: marketplace, oya_buy, oya_eat, oya_med, oya_wash, oya_glow';
comment on column public.orders.external_order_id is 'OyaDrop order / appointment id when source is external';
comment on column public.orders.label is 'Human-readable title shown in order history';
comment on column public.orders.metadata is 'External order snapshot (status, payment, vendor, etc.)';

create unique index if not exists orders_member_source_external_uidx
  on public.orders (member_id, source, external_order_id)
  where external_order_id is not null;


insert into supabase_migrations.schema_migrations(version,name) values ('20250622140000','platform_external_orders');
COMMIT;


-- 20250714120000_manager_unsuspend.sql


BEGIN;

-- Manager-initiated resident unsuspend (manual override)

create or replace function public.manager_unsuspend_resident(p_member_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.current_member_role() != 'manager' then
    raise exception 'Manager access required';
  end if;

  if not exists (
    select 1 from public.estate_members
    where id = p_member_id
      and estate_id = public.current_estate_id()
      and role = 'resident'
  ) then
    raise exception 'Resident not found in your estate';
  end if;

  -- Grant 30-day manual service extension regardless of levy status
  update public.estate_members
    set service_active_until = now() + interval '30 days'
    where id = p_member_id;
end;
$$;

grant execute on function public.manager_unsuspend_resident(uuid) to authenticated;


insert into supabase_migrations.schema_migrations(version,name) values ('20250714120000','manager_unsuspend');
COMMIT;


-- 20261212120000_security_boundaries.sql


BEGIN;

-- Apply before deploying the updated payment and proxy code.

-- Profile edits cannot change authorization flags. Admin changes use definer RPCs.
revoke update on public.profiles from public, anon, authenticated;
grant update (full_name, phone, avatar_url) on public.profiles to authenticated;

drop policy if exists members_insert_self on public.estate_members;
revoke insert on public.estate_members from public, anon, authenticated;
drop policy if exists wallet_update_own on public.wallet_accounts;
drop policy if exists wallet_tx_insert on public.wallet_transactions;
revoke update on public.wallet_accounts from public, anon, authenticated;
revoke insert, update, delete on public.wallet_transactions from public, anon, authenticated;
revoke execute on function public.wallet_topup(numeric) from public, anon, authenticated;
revoke execute on function public.wallet_topup_paystack(text, numeric) from public, anon, authenticated;

drop function public.join_estate(text, text, jsonb, public.member_role);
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
  v_balance numeric := 0;
begin
  if auth.uid() is null then raise exception 'Not authenticated'; end if;
  if p_role = 'manager' then raise exception 'Managers must complete estate setup instead'; end if;

  select id into v_estate_id from public.estates where slug = lower(trim(p_slug));
  if not found then raise exception 'Estate not found'; end if;

  if exists (select 1 from public.estate_members where estate_id = v_estate_id and user_id = auth.uid()) then
    raise exception 'Already a member of this estate';
  end if;

  if p_role = 'guard' or exists (select 1 from public.estate_invites where estate_id = v_estate_id) then
    if p_invite_code is null or trim(p_invite_code) = '' then
      raise exception 'Invite code is required for this estate';
    end if;
    perform 1 from public.estate_invites where estate_id = v_estate_id and upper(code) = upper(trim(p_invite_code)) for update;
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


-- References are generated on the server before opening the payment popup.
create table public.wallet_topup_intents (
  reference text primary key,
  member_id uuid not null references public.estate_members(id),
  amount_kobo bigint not null check (amount_kobo > 0 and amount_kobo <= 999999999999),
  created_at timestamptz not null default now()
);
alter table public.wallet_topup_intents enable row level security;
revoke all on public.wallet_topup_intents from public, anon, authenticated;
grant all on public.wallet_topup_intents to service_role;

create function public.credit_verified_paystack_topup(
  p_reference text, p_user_id uuid, p_amount_kobo bigint
) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  v_intent public.wallet_topup_intents%rowtype;
  v_wallet public.wallet_accounts%rowtype;
begin
  select * into v_intent from public.wallet_topup_intents
    where reference = p_reference for update;
  if not found then raise exception 'Unknown payment reference'; end if;
  if not exists (select 1 from public.estate_members
    where id = v_intent.member_id and user_id = p_user_id and status = 'active') then
    raise exception 'Payment does not belong to an active membership of this user';
  end if;
  if p_amount_kobo is null or p_amount_kobo <> v_intent.amount_kobo then
    raise exception 'Payment amount mismatch';
  end if;
  select * into v_wallet from public.wallet_accounts
    where member_id = v_intent.member_id for update;
  if not found then raise exception 'Wallet not found'; end if;
  if exists (select 1 from public.paystack_topup_references where reference = p_reference) then
    return jsonb_build_object('ok', true, 'balance', v_wallet.balance, 'alreadyCredited', true);
  end if;
  insert into public.paystack_topup_references(reference, member_id, amount)
    values (p_reference, v_intent.member_id, p_amount_kobo / 100.0);
  update public.wallet_accounts set balance = balance + p_amount_kobo / 100.0
    where id = v_wallet.id returning * into v_wallet;
  insert into public.wallet_transactions(wallet_id, label, amount, kind)
    values (v_wallet.id, 'Wallet top-up (Paystack)', p_amount_kobo / 100.0, 'topup');
  return jsonb_build_object('ok', true, 'balance', v_wallet.balance);
end;
$$;
revoke all on function public.credit_verified_paystack_topup(text, uuid, bigint) from public, anon, authenticated;
grant execute on function public.credit_verified_paystack_topup(text, uuid, bigint) to service_role;


insert into supabase_migrations.schema_migrations(version,name) values ('20261212120000','security_boundaries');
COMMIT;


-- 20261212130000_governance_and_payment_access.sql


BEGIN;


-- Restoration is internal to the verified levy-payment trigger.
revoke execute on function public.restore_member_service(uuid, uuid) from public, anon, authenticated;
drop policy if exists levy_payments_insert_own on public.levy_payments;
revoke insert on public.levy_payments from public, anon, authenticated;

drop policy if exists order_items_select on public.order_items;
create policy order_items_select on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_items.order_id));

-- A lease prevents concurrent transcription starts and stale jobs overwriting newer recordings.
alter table public.estate_meetings
  add column if not exists transcription_job_id uuid,
  add column if not exists transcription_started_at timestamptz;
create or replace function public.claim_meeting_transcription(p_meeting_id uuid, p_storage_path text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_meeting public.estate_meetings%rowtype;
  v_job_id uuid := gen_random_uuid();
begin
  if auth.uid() is null or not coalesce(public.can_manage_governance(), false) then
    raise exception 'Governance write permission required';
  end if;
  select * into v_meeting from public.estate_meetings
    where id = p_meeting_id and estate_id = public.current_estate_id() for update;
  if not found then raise exception 'Meeting not found or access denied'; end if;
  if p_storage_path is null or p_storage_path is distinct from v_meeting.audio_storage_path
    or split_part(p_storage_path, '/', 1) <> v_meeting.estate_id::text
    or split_part(p_storage_path, '/', 2) <> v_meeting.id::text
    or p_storage_path like '%..%' or not coalesce(v_meeting.recording_disclosed, false) then
    raise exception 'Recording does not belong to this meeting or disclosure is missing';
  end if;
  if v_meeting.transcription_job_id is not null and
    v_meeting.transcription_started_at > now() - interval '15 minutes' then
    raise exception 'Transcription already in progress';
  end if;
  update public.estate_meetings set transcription_job_id = v_job_id,
    transcription_started_at = now(), transcript_status = 'processing', updated_at = now()
    where id = p_meeting_id;
  return v_job_id;
end;
$$;
revoke all on function public.claim_meeting_transcription(uuid, text) from public, anon;
grant execute on function public.claim_meeting_transcription(uuid, text) to authenticated;

create or replace function public.finish_meeting_transcription(p_meeting_id uuid, p_job_id uuid, p_storage_path text, p_transcript text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.estate_meetings set transcript_text = coalesce(p_transcript, transcript_text),
    transcript_status = case when p_transcript is null or p_transcript = '' then 'none' else 'draft' end::public.transcript_status,
    transcription_job_id = null, transcription_started_at = null, updated_at = now()
    where id = p_meeting_id and transcription_job_id = p_job_id
      and audio_storage_path = p_storage_path;
end;
$$;
revoke all on function public.finish_meeting_transcription(uuid, uuid, text, text) from public, anon, authenticated;
grant execute on function public.finish_meeting_transcription(uuid, uuid, text, text) to service_role;


insert into supabase_migrations.schema_migrations(version,name) values ('20261212130000','governance_and_payment_access');
COMMIT;


-- 20261213120000_estate_member_email_invitations.sql


BEGIN;


create table public.estate_member_invitations (
 id uuid primary key default gen_random_uuid(),
 estate_id uuid not null references public.estates(id) on delete cascade,
 email text not null check (email = lower(trim(email)) and length(email) <= 254),
 role public.member_role not null check (role in ('resident','guard')),
 unit_label text not null default '—',
 status text not null default 'pending' check (status in ('pending','accepted','cancelled')),
 created_by uuid references public.profiles(id) on delete set null,
 accepted_by uuid references public.profiles(id) on delete set null,
 created_at timestamptz not null default now(),
 accepted_at timestamptz,
 unique (estate_id,email)
);
create index estate_member_invitations_pending_email on public.estate_member_invitations(email) where status='pending';
alter table public.estate_member_invitations enable row level security;
revoke all on public.estate_member_invitations from public,anon,authenticated;
grant select on public.estate_member_invitations to authenticated;
grant all on public.estate_member_invitations to service_role;
create policy member_invitations_select_admin on public.estate_member_invitations for select to authenticated using (public.is_platform_admin());

create or replace function public.platform_add_member(p_estate_id uuid,p_email text,p_role public.member_role,p_unit_label text default '—')
returns jsonb language plpgsql security definer set search_path=public as $$
declare
 v_email text := lower(trim(p_email));
 v_unit text := coalesce(nullif(trim(p_unit_label),''),'—');
 v_user_id uuid;
 v_member_id uuid;
 v_invite_id uuid;
begin
 if not coalesce(public.is_platform_admin(),false) then raise exception 'Platform admin access required'; end if;
 if p_role is null or p_role not in ('resident','guard') then raise exception 'Use appoint manager for managers'; end if;
 if v_email is null or length(v_email)>254 or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then raise exception 'Enter a valid email address'; end if;
 if not exists(select 1 from public.estates where id=p_estate_id) then raise exception 'Estate not found'; end if;
 select id into v_user_id from auth.users where lower(email)=v_email;
 if v_user_id is null then
  insert into public.estate_member_invitations(estate_id,email,role,unit_label,created_by)
  values(p_estate_id,v_email,p_role,v_unit,auth.uid())
  on conflict(estate_id,email) do update set role=excluded.role,unit_label=excluded.unit_label,status='pending',created_by=excluded.created_by,accepted_by=null,accepted_at=null
  returning id into v_invite_id;
  return jsonb_build_object('invited',true,'invitation_id',v_invite_id,'email',v_email,'role',p_role);
 end if;
 if exists(select 1 from public.estate_members where estate_id=p_estate_id and user_id=v_user_id) then raise exception 'User is already a member of this estate'; end if;
 insert into public.estate_members(estate_id,user_id,role,unit_label,household,status)
 values(p_estate_id,v_user_id,p_role,v_unit,'{}','active') returning id into v_member_id;
 insert into public.wallet_accounts(estate_id,member_id,balance) values(p_estate_id,v_member_id,0);
 update public.estate_member_invitations set status='accepted',accepted_by=v_user_id,accepted_at=now() where estate_id=p_estate_id and email=v_email and status='pending';
 return jsonb_build_object('invited',false,'member_id',v_member_id,'user_id',v_user_id,'role',p_role);
end;
$$;
revoke all on function public.platform_add_member(uuid,text,public.member_role,text) from public,anon;
grant execute on function public.platform_add_member(uuid,text,public.member_role,text) to authenticated;

create function public.claim_estate_invitations()
returns integer language plpgsql security definer set search_path=public as $$
declare
 v_email text;
 v_member uuid;
 v_count integer := 0;
 invitation record;
begin
 if auth.uid() is null then raise exception 'Not authenticated'; end if;
 select lower(email) into v_email from auth.users where id=auth.uid() and email_confirmed_at is not null;
 if v_email is null then return 0; end if;
 for invitation in select * from public.estate_member_invitations where email=v_email and status='pending' order by id for update
 loop
  insert into public.estate_members(estate_id,user_id,role,unit_label,household,status)
  values(invitation.estate_id,auth.uid(),invitation.role,invitation.unit_label,'{}','active')
  on conflict(estate_id,user_id) do nothing returning id into v_member;
  if v_member is null then
   select id into v_member from public.estate_members where estate_id=invitation.estate_id and user_id=auth.uid();
  end if;
  insert into public.wallet_accounts(estate_id,member_id,balance) values(invitation.estate_id,v_member,0) on conflict(member_id) do nothing;
  update public.estate_member_invitations set status='accepted',accepted_by=auth.uid(),accepted_at=now() where id=invitation.id;
  v_count := v_count+1;
 end loop;
 return v_count;
end;
$$;
revoke all on function public.claim_estate_invitations() from public,anon;
grant execute on function public.claim_estate_invitations() to authenticated;

create function public.platform_cancel_member_invitation(p_invitation_id uuid)
returns void language plpgsql security definer set search_path=public as $$
begin
 if not coalesce(public.is_platform_admin(),false) then raise exception 'Platform admin access required'; end if;
 update public.estate_member_invitations set status='cancelled' where id=p_invitation_id and status='pending';
 if not found then raise exception 'Pending invitation not found'; end if;
end;
$$;
revoke all on function public.platform_cancel_member_invitation(uuid) from public,anon;
grant execute on function public.platform_cancel_member_invitation(uuid) to authenticated;

create or replace function public.platform_bulk_add_members(p_estate_id uuid,p_rows jsonb)
returns jsonb language plpgsql security definer set search_path=public as $$
declare
 v_row jsonb;
 v_result jsonb;
 v_added integer := 0;
 v_invited integer := 0;
 v_skipped integer := 0;
 v_errors jsonb := '[]';
begin
 if not coalesce(public.is_platform_admin(),false) then raise exception 'Platform admin access required'; end if;
 if not exists(select 1 from public.estates where id=p_estate_id) then raise exception 'Estate not found'; end if;
 for v_row in select * from jsonb_array_elements(coalesce(p_rows,'[]'))
 loop
  begin
   v_result := public.platform_add_member(p_estate_id,v_row->>'email',coalesce((v_row->>'role')::public.member_role,'resident'),v_row->>'unit_label');
   if (v_result->>'invited')::boolean then v_invited := v_invited+1; else v_added := v_added+1; end if;
  exception when others then
   v_skipped := v_skipped+1;
   v_errors := v_errors || jsonb_build_array(jsonb_build_object('email',v_row->>'email','error',sqlerrm));
  end;
 end loop;
 perform public.platform_write_audit('members.bulk_add','estate',p_estate_id,p_estate_id,jsonb_build_object('added',v_added,'invited',v_invited,'skipped',v_skipped));
 return jsonb_build_object('added',v_added,'invited',v_invited,'skipped',v_skipped,'errors',v_errors);
end;
$$;
revoke all on function public.platform_bulk_add_members(uuid,jsonb) from public,anon;
grant execute on function public.platform_bulk_add_members(uuid,jsonb) to authenticated;


insert into supabase_migrations.schema_migrations(version,name) values ('20261213120000','estate_member_email_invitations');
COMMIT;


-- 20261213130000_onboarding_hardening.sql


BEGIN;

-- Onboarding hardening: closed estates, estate lifecycle enforcement, invite codes, audit log.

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


insert into supabase_migrations.schema_migrations(version,name) values ('20261213130000','onboarding_hardening');
COMMIT;


-- 20261213140000_manager_people.sql


BEGIN;

-- Estate managers: resident & guard roster, email invitations, suspend/reactivate, unit edits.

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


insert into supabase_migrations.schema_migrations(version,name) values ('20261213140000','manager_people');
COMMIT;


-- 20261213150000_platform_hardening.sql

alter type public.notification_kind add value if not exists 'security_alert';
alter type public.txn_kind add value if not exists 'adjustment';

BEGIN;

-- Platform hardening from the December 2026 end-to-end review.
-- Numbers refer to review findings: privacy (1, 4, 7, 8), notifications (2, 3), service
-- suspension (5), gate (6, 16), orders (10), visitor passes (11), governance (12), minor items.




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


insert into supabase_migrations.schema_migrations(version,name) values ('20261213150000','platform_hardening');
COMMIT;


-- 20261213160000_estate_setup.sql

alter type public.estate_status add value if not exists 'pending';

BEGIN;

-- Estate setup: unit registry, approval of self-started estates, manager invitations by
-- email, and household details members can edit and managers can see.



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


insert into supabase_migrations.schema_migrations(version,name) values ('20261213160000','estate_setup');
COMMIT;


-- 20261216120000_gate_verification.sql


BEGIN;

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


insert into supabase_migrations.schema_migrations(version,name) values ('20261216120000','gate_verification');
COMMIT;


-- 20261216130000_membership_consistency.sql


BEGIN;

-- One deterministic membership for UI routing, RPCs, and row-level policies.
create or replace function public.current_member_id()
returns uuid language sql stable security definer set search_path = public as $$
  select em.id
  from public.estate_members em
  join public.estates e on e.id = em.estate_id
  where em.user_id = auth.uid() and em.status = 'active'
    and (e.status::text = 'active' or (e.status::text = 'pending' and em.role = 'manager'))
  order by em.created_at desc nulls last, em.id desc
  limit 1;
$$;

create or replace function public.current_estate_id()
returns uuid language sql stable security definer set search_path = public as $$
  select estate_id from public.estate_members where id = public.current_member_id();
$$;

create or replace function public.current_member_role()
returns member_role language sql stable security definer set search_path = public as $$
  select role from public.estate_members where id = public.current_member_id();
$$;


insert into supabase_migrations.schema_migrations(version,name) values ('20261216130000','membership_consistency');
COMMIT;


-- 20261216140000_complaint_status.sql


BEGIN;

-- Validate and cast the text API value before writing the complaint status enum.
create or replace function public.update_complaint_status(
  p_complaint_id uuid,
  p_status text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_status is null or p_status not in ('open', 'in_progress', 'resolved') then
    raise exception 'Invalid status';
  end if;

  if not public.can_handle_complaint(p_complaint_id) then
    raise exception 'Not authorized to update this complaint';
  end if;

  update public.complaints
  set
    status = p_status::public.complaint_status,
    resolved_at = case when p_status = 'resolved' then now() else null end
  where id = p_complaint_id
    and estate_id = public.current_estate_id();
end;
$$;


insert into supabase_migrations.schema_migrations(version,name) values ('20261216140000','complaint_status');
COMMIT;


-- 20261218120000_push_notifications.sql


BEGIN;

-- Push notifications for security alerts (panic alerts and incidents) on the Android app.

-- Devices that can receive pushes, one row per Firebase token.
create table public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  token text not null unique check (length(token) between 20 and 4096),
  platform text not null default 'android' check (platform in ('android')),
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
create index push_tokens_user_idx on public.push_tokens (user_id);
alter table public.push_tokens enable row level security;
revoke all on public.push_tokens from public, anon, authenticated;
grant all on public.push_tokens to service_role;

-- A token belongs to whoever is signed in on that device now.
create or replace function public.register_push_token(p_token text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Not authenticated'; end if;
  if p_token is null or length(p_token) not between 20 and 4096 then raise exception 'Invalid push token'; end if;
  insert into public.push_tokens (user_id, token) values (auth.uid(), p_token)
  on conflict (token) do update set user_id = excluded.user_id, last_seen_at = now();
  -- Keep a sane number of devices per person.
  delete from public.push_tokens where user_id = auth.uid() and id not in (
    select id from public.push_tokens where user_id = auth.uid() order by last_seen_at desc limit 10);
end;
$$;

create or replace function public.unregister_push_token(p_token text)
returns void language plpgsql security definer set search_path = public as $$
begin
  delete from public.push_tokens where token = p_token and user_id = auth.uid();
end;
$$;

revoke all on function public.register_push_token(text) from public, anon;
revoke all on function public.unregister_push_token(text) from public, anon;
grant execute on function public.register_push_token(text) to authenticated;
grant execute on function public.unregister_push_token(text) to authenticated;

-- Where to send: the send-push Edge Function URL and a shared secret, set by the operator.
-- The private schema is not exposed through the API.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table if not exists private.push_settings (
  id boolean primary key default true check (id),
  function_url text not null,
  webhook_secret text not null
);
revoke all on private.push_settings from public, anon, authenticated;

-- After a security alert is stored, ask the Edge Function to push it. Never blocks the alert:
-- if pushes are not configured, or the HTTP extension is unavailable, it does nothing.
create or replace function private.queue_security_push()
returns trigger language plpgsql security definer set search_path = public, private as $$
declare
  v_settings private.push_settings%rowtype;
begin
  if new.kind::text <> 'security_alert' then return new; end if;
  select * into v_settings from private.push_settings where id;
  if not found or to_regproc('net.http_post') is null then return new; end if;
  begin
    execute 'select net.http_post(url := $1, body := $2, headers := $3, timeout_milliseconds := 5000)'
    using v_settings.function_url,
          jsonb_build_object('notification_id', new.id),
          jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', v_settings.webhook_secret);
  exception when others then
    raise warning 'security push not queued: %', sqlerrm;
  end;
  return new;
end;
$$;
revoke all on function private.queue_security_push() from public, anon, authenticated;

drop trigger if exists estate_notifications_security_push on public.estate_notifications;
create trigger estate_notifications_security_push
  after insert on public.estate_notifications
  for each row execute function private.queue_security_push();


insert into supabase_migrations.schema_migrations(version,name) values ('20261218120000','push_notifications');
COMMIT;


-- 20261231120000_bike_riders.sql

alter type public.notification_kind add value if not exists 'rider_update';
alter type public.entry_type add value if not exists 'rider';

BEGIN;

-- Registered bike riders.
--
-- Commercial bikes are kept out of the estate by default. The estate office
-- registers riders it trusts, each with a tag number and a QR sticker. A
-- registered rider still needs a reason for every trip in:
--   * escorted:      the resident is on the bike; the guard confirms who.
--   * called:        the resident asked for a rider from inside the estate.
--   * gate_approved: the guard asked a resident, who approved in the app.
-- "called" and "gate_approved" are only possible when the manager turns on
-- rider_call_in_enabled. Exits are always allowed and close the trip.




alter table public.estates
  add column if not exists timezone text not null default 'Africa/Lagos',
  add column if not exists riders_enabled boolean not null default false,
  add column if not exists rider_call_in_enabled boolean not null default false,
  add column if not exists rider_max_trip_minutes int not null default 20,
  add column if not exists rider_hours_start time not null default '06:00',
  add column if not exists rider_hours_end time not null default '21:00';

do $$ begin
  alter table public.estates add constraint estates_rider_max_trip_minutes_check
    check (rider_max_trip_minutes between 5 and 240);
exception when duplicate_object then null; end $$;

create table if not exists public.estate_riders (
  id uuid primary key default gen_random_uuid(),
  estate_id uuid not null references public.estates (id) on delete cascade,
  tag_number text not null,
  full_name text not null check (length(trim(full_name)) between 2 and 120),
  phone text not null check (length(trim(phone)) between 7 and 20),
  bike_plate text not null check (length(trim(bike_plate)) between 3 and 20),
  bike_description text check (length(bike_description) <= 120),
  id_number text check (length(id_number) <= 40),
  guarantor_name text check (length(guarantor_name) <= 120),
  guarantor_phone text check (length(guarantor_phone) <= 20),
  notes text check (length(notes) <= 500),
  photo_path text,
  sticker_code text not null,
  status text not null default 'active' check (status in ('active', 'suspended', 'banned')),
  status_reason text check (length(status_reason) <= 300),
  expires_on date not null default (current_date + 365),
  consent_at timestamptz not null default now(),
  created_by uuid references public.estate_members (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (estate_id, tag_number),
  unique (estate_id, sticker_code)
);
create index if not exists idx_estate_riders_estate on public.estate_riders (estate_id, status);

create table if not exists public.rider_requests (
  id uuid primary key default gen_random_uuid(),
  estate_id uuid not null references public.estates (id) on delete cascade,
  member_id uuid not null references public.estate_members (id) on delete cascade,
  rider_id uuid references public.estate_riders (id) on delete cascade,
  source text not null check (source in ('resident', 'gate')),
  status text not null check (status in ('pending', 'approved', 'declined', 'used', 'expired', 'cancelled')),
  asked_by uuid references public.estate_members (id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  decided_at timestamptz
);
create index if not exists idx_rider_requests_estate on public.rider_requests (estate_id, status, expires_at);
create index if not exists idx_rider_requests_member on public.rider_requests (member_id, created_at desc);

create table if not exists public.rider_trips (
  id uuid primary key default gen_random_uuid(),
  estate_id uuid not null references public.estates (id) on delete cascade,
  rider_id uuid not null references public.estate_riders (id) on delete cascade,
  member_id uuid references public.estate_members (id) on delete set null,
  request_id uuid references public.rider_requests (id) on delete set null,
  mode text not null check (mode in ('escorted', 'called', 'gate_approved')),
  status text not null default 'inside' check (status in ('inside', 'exited')),
  entered_at timestamptz not null default now(),
  due_at timestamptz not null,
  exited_at timestamptz,
  entry_by uuid references public.estate_members (id) on delete set null,
  exit_by uuid references public.estate_members (id) on delete set null,
  overdue_alerted_at timestamptz
);
create unique index if not exists rider_trips_one_inside on public.rider_trips (rider_id) where status = 'inside';
create index if not exists idx_rider_trips_estate on public.rider_trips (estate_id, status, entered_at desc);

-- Clients never touch these tables directly; everything goes through the
-- functions below, which decide what each role may see.
alter table public.estate_riders enable row level security;
alter table public.rider_requests enable row level security;
alter table public.rider_trips enable row level security;
revoke all on public.estate_riders, public.rider_requests, public.rider_trips from public, anon, authenticated;

-- Rider photos: private bucket, one folder per estate.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('rider-photos', 'rider-photos', false, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Estate members can view rider photos" on storage.objects;
create policy "Estate members can view rider photos" on storage.objects for select to authenticated
  using (bucket_id = 'rider-photos' and (storage.foldername(name))[1] = public.current_estate_id()::text);

drop policy if exists "Managers can upload rider photos" on storage.objects;
create policy "Managers can upload rider photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'rider-photos' and public.current_member_role() = 'manager'
              and (storage.foldername(name))[1] = public.current_estate_id()::text);

drop policy if exists "Managers can replace rider photos" on storage.objects;
create policy "Managers can replace rider photos" on storage.objects for update to authenticated
  using (bucket_id = 'rider-photos' and public.current_member_role() = 'manager'
         and (storage.foldername(name))[1] = public.current_estate_id()::text);

drop policy if exists "Managers can delete rider photos" on storage.objects;
create policy "Managers can delete rider photos" on storage.objects for delete to authenticated
  using (bucket_id = 'rider-photos' and public.current_member_role() = 'manager'
         and (storage.foldername(name))[1] = public.current_estate_id()::text);

-- ---------------------------------------------------------------------------
-- Internal helpers
-- ---------------------------------------------------------------------------

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- A 6-character code that is unique across visitor passes, vehicle stickers
-- and rider stickers in the estate, so the one gate scanner can read them all.
create or replace function private.new_gate_code(p_estate_id uuid)
returns text language plpgsql volatile security definer set search_path = public as $$
declare v_code text; v_attempt int;
begin
  for v_attempt in 1..20 loop
    v_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
    if not exists (select 1 from public.visitors where estate_id = p_estate_id
                   and (upper(code) = v_code or upper(exit_code) = v_code))
       and not exists (select 1 from public.vehicle_stickers where estate_id = p_estate_id and upper(sticker_code) = v_code)
       and not exists (select 1 from public.estate_riders where estate_id = p_estate_id and sticker_code = v_code)
    then return v_code; end if;
  end loop;
  raise exception 'Could not generate a unique sticker code. Try again.';
end;
$$;

create or replace function private.rider_public_json(p_rider public.estate_riders)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', p_rider.id, 'tag_number', p_rider.tag_number, 'full_name', p_rider.full_name,
    'phone', p_rider.phone, 'bike_plate', p_rider.bike_plate,
    'bike_description', p_rider.bike_description, 'photo_path', p_rider.photo_path,
    'status', p_rider.status, 'expires_on', p_rider.expires_on);
$$;

-- Why a rider cannot come in right now, or null when entry is allowed.
create or replace function private.rider_entry_block(p_rider public.estate_riders)
returns text language plpgsql stable security definer set search_path = public as $$
declare v_estate public.estates%rowtype; v_now time; v_open boolean;
begin
  select * into v_estate from public.estates where id = p_rider.estate_id;
  if not v_estate.riders_enabled then return 'Bike rider access is turned off for this estate.'; end if;
  if p_rider.status = 'banned' then return 'This rider is banned from the estate.'; end if;
  if p_rider.status = 'suspended' then
    return 'This rider is suspended' || coalesce(': ' || nullif(p_rider.status_reason, ''), '') || '.';
  end if;
  if p_rider.expires_on < (now() at time zone v_estate.timezone)::date then
    return 'This rider''s registration expired on ' || to_char(p_rider.expires_on, 'DD Mon YYYY') || '.';
  end if;
  v_now := (now() at time zone v_estate.timezone)::time;
  v_open := case when v_estate.rider_hours_start <= v_estate.rider_hours_end
    then v_now >= v_estate.rider_hours_start and v_now < v_estate.rider_hours_end
    else v_now >= v_estate.rider_hours_start or v_now < v_estate.rider_hours_end end;
  if not v_open then
    return 'Bikes are allowed in only between ' || to_char(v_estate.rider_hours_start, 'HH24:MI')
      || ' and ' || to_char(v_estate.rider_hours_end, 'HH24:MI') || '.';
  end if;
  if exists (select 1 from public.rider_trips where rider_id = p_rider.id and status = 'inside') then
    return 'This rider is already inside. Scan again on the way out.';
  end if;
  return null;
end;
$$;

create or replace function private.member_label(p_member_id uuid)
returns text language sql stable security definer set search_path = public as $$
  select coalesce(nullif(p.full_name, ''), 'Resident') || coalesce(' · ' || nullif(em.unit_label, '—'), '')
  from public.estate_members em left join public.profiles p on p.id = em.user_id
  where em.id = p_member_id;
$$;

-- Starts a trip and writes the gate log. Caller has checked permissions.
create or replace function private.start_rider_trip(
  p_rider public.estate_riders, p_member_id uuid, p_mode text, p_request_id uuid, p_entry_by uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_minutes int; v_trip public.rider_trips%rowtype; v_unit text;
begin
  select rider_max_trip_minutes into v_minutes from public.estates where id = p_rider.estate_id;
  select unit_label into v_unit from public.estate_members where id = p_member_id;
  insert into public.rider_trips (estate_id, rider_id, member_id, request_id, mode, due_at, entry_by)
  values (p_rider.estate_id, p_rider.id, p_member_id, p_request_id, p_mode,
          now() + make_interval(mins => v_minutes), p_entry_by)
  returning * into v_trip;
  insert into public.entry_logs (estate_id, who, entry_type, unit_label, direction, code, verified_by)
  values (p_rider.estate_id, 'Rider ' || p_rider.tag_number || ' · ' || p_rider.full_name,
          'rider', v_unit, 'in', p_rider.sticker_code, p_entry_by);
  if p_mode = 'escorted' then
    perform public.notify_estate_member(p_member_id, p_rider.estate_id, 'rider_update',
      'Rider ' || p_rider.tag_number || ' brought you in',
      p_rider.full_name || ' was logged in with you at the gate. Tell the estate office if this wasn''t you.',
      '/app/riders', jsonb_build_object('trip_id', v_trip.id, 'rider_id', p_rider.id));
  end if;
  return jsonb_build_object('trip_id', v_trip.id, 'due_at', v_trip.due_at, 'minutes', v_minutes);
end;
$$;

revoke all on all functions in schema private from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Manager: settings and registry
-- ---------------------------------------------------------------------------

create or replace function public.manager_update_rider_settings(
  p_enabled boolean, p_call_in_enabled boolean, p_max_trip_minutes int,
  p_hours_start time, p_hours_end time)
returns void language plpgsql security definer set search_path = public as $$
begin
  if public.current_member_role() is distinct from 'manager' then raise exception 'Manager access required'; end if;
  if p_max_trip_minutes is null or p_max_trip_minutes not between 5 and 240 then
    raise exception 'Trip time limit must be between 5 and 240 minutes.';
  end if;
  if p_hours_start is null or p_hours_end is null or p_hours_start = p_hours_end then
    raise exception 'Choose different start and end times.';
  end if;
  update public.estates set riders_enabled = p_enabled, rider_call_in_enabled = p_call_in_enabled,
    rider_max_trip_minutes = p_max_trip_minutes, rider_hours_start = p_hours_start, rider_hours_end = p_hours_end
  where id = public.current_estate_id();
  -- Turning call-in off withdraws any request that has not been used yet.
  if not p_call_in_enabled then
    update public.rider_requests set status = 'cancelled', decided_at = now()
    where estate_id = public.current_estate_id() and status in ('pending', 'approved');
  end if;
end;
$$;

create or replace function public.manager_save_rider(
  p_id uuid, p_full_name text, p_phone text, p_bike_plate text, p_bike_description text,
  p_id_number text, p_guarantor_name text, p_guarantor_phone text, p_notes text,
  p_expires_on date, p_consent boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_estate_id uuid := public.current_estate_id(); v_rider public.estate_riders%rowtype; v_next int;
begin
  if public.current_member_role() is distinct from 'manager' then raise exception 'Manager access required'; end if;
  if length(trim(coalesce(p_full_name, ''))) < 2 then raise exception 'Enter the rider''s full name.'; end if;
  if length(regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g')) < 7 then raise exception 'Enter a valid phone number.'; end if;
  if length(trim(coalesce(p_bike_plate, ''))) < 3 then raise exception 'Enter the bike''s plate number.'; end if;
  if p_expires_on is not null and p_expires_on < current_date then raise exception 'Expiry date is in the past.'; end if;

  if p_id is null then
    if not coalesce(p_consent, false) then
      raise exception 'Confirm the rider agreed to be registered and photographed.';
    end if;
    perform pg_advisory_xact_lock(hashtext('rider_tag:' || v_estate_id::text));
    select coalesce(max(nullif(regexp_replace(tag_number, '[^0-9]', '', 'g'), '')::int), 0) + 1 into v_next
    from public.estate_riders where estate_id = v_estate_id;
    insert into public.estate_riders (estate_id, tag_number, full_name, phone, bike_plate, bike_description,
      id_number, guarantor_name, guarantor_phone, notes, sticker_code, expires_on, created_by)
    values (v_estate_id, 'R-' || lpad(v_next::text, 3, '0'), trim(p_full_name), trim(p_phone),
      upper(trim(p_bike_plate)), nullif(trim(p_bike_description), ''), nullif(trim(p_id_number), ''),
      nullif(trim(p_guarantor_name), ''), nullif(trim(p_guarantor_phone), ''), nullif(trim(p_notes), ''),
      private.new_gate_code(v_estate_id), coalesce(p_expires_on, current_date + 365), public.current_member_id())
    returning * into v_rider;
  else
    update public.estate_riders set full_name = trim(p_full_name), phone = trim(p_phone),
      bike_plate = upper(trim(p_bike_plate)), bike_description = nullif(trim(p_bike_description), ''),
      id_number = nullif(trim(p_id_number), ''), guarantor_name = nullif(trim(p_guarantor_name), ''),
      guarantor_phone = nullif(trim(p_guarantor_phone), ''), notes = nullif(trim(p_notes), ''),
      expires_on = coalesce(p_expires_on, expires_on), updated_at = now()
    where id = p_id and estate_id = v_estate_id returning * into v_rider;
    if not found then raise exception 'Rider not found'; end if;
  end if;
  return jsonb_build_object('id', v_rider.id, 'tag_number', v_rider.tag_number, 'sticker_code', v_rider.sticker_code);
end;
$$;

create or replace function public.manager_set_rider_photo(p_id uuid, p_photo_path text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if public.current_member_role() is distinct from 'manager' then raise exception 'Manager access required'; end if;
  if p_photo_path is not null and split_part(p_photo_path, '/', 1) <> public.current_estate_id()::text then
    raise exception 'Invalid photo path';
  end if;
  update public.estate_riders set photo_path = p_photo_path, updated_at = now()
  where id = p_id and estate_id = public.current_estate_id();
  if not found then raise exception 'Rider not found'; end if;
end;
$$;

create or replace function public.manager_set_rider_status(p_id uuid, p_status text, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if public.current_member_role() is distinct from 'manager' then raise exception 'Manager access required'; end if;
  if p_status not in ('active', 'suspended', 'banned') then raise exception 'Unknown status'; end if;
  update public.estate_riders set status = p_status,
    status_reason = case when p_status = 'active' then null else nullif(trim(p_reason), '') end, updated_at = now()
  where id = p_id and estate_id = public.current_estate_id();
  if not found then raise exception 'Rider not found'; end if;
  if p_status <> 'active' then
    update public.rider_requests set status = 'cancelled', decided_at = now()
    where rider_id = p_id and status in ('pending', 'approved');
  end if;
end;
$$;

-- A new code makes any copy of the old sticker useless.
create or replace function public.manager_reissue_rider_sticker(p_id uuid)
returns text language plpgsql security definer set search_path = public as $$
declare v_code text;
begin
  if public.current_member_role() is distinct from 'manager' then raise exception 'Manager access required'; end if;
  v_code := private.new_gate_code(public.current_estate_id());
  update public.estate_riders set sticker_code = v_code, updated_at = now()
  where id = p_id and estate_id = public.current_estate_id();
  if not found then raise exception 'Rider not found'; end if;
  return v_code;
end;
$$;

create or replace function public.manager_list_riders()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if public.current_member_role() is distinct from 'manager' then raise exception 'Manager access required'; end if;
  return coalesce((
    select jsonb_agg(private.rider_public_json(r) || jsonb_build_object(
      'sticker_code', r.sticker_code, 'id_number', r.id_number, 'guarantor_name', r.guarantor_name,
      'guarantor_phone', r.guarantor_phone, 'notes', r.notes, 'status_reason', r.status_reason,
      'created_at', r.created_at,
      'trips_30d', (select count(*) from public.rider_trips t where t.rider_id = r.id and t.entered_at > now() - interval '30 days'),
      'inside_since', (select t.entered_at from public.rider_trips t where t.rider_id = r.id and t.status = 'inside'))
      order by r.tag_number)
    from public.estate_riders r where r.estate_id = public.current_estate_id()), '[]'::jsonb);
end;
$$;

-- ---------------------------------------------------------------------------
-- Everyone in the estate: the registered riders (no ID numbers or guarantors)
-- ---------------------------------------------------------------------------

create or replace function public.list_estate_riders()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_estate public.estates%rowtype;
begin
  select * into v_estate from public.estates where id = public.current_estate_id();
  if not found then raise exception 'No estate membership'; end if;
  return jsonb_build_object(
    'enabled', v_estate.riders_enabled,
    'call_in_enabled', v_estate.riders_enabled and v_estate.rider_call_in_enabled,
    'max_trip_minutes', v_estate.rider_max_trip_minutes,
    'hours_start', to_char(v_estate.rider_hours_start, 'HH24:MI'),
    'hours_end', to_char(v_estate.rider_hours_end, 'HH24:MI'),
    'riders', case when not v_estate.riders_enabled then '[]'::jsonb else coalesce((
      select jsonb_agg(private.rider_public_json(r) order by r.tag_number)
      from public.estate_riders r
      where r.estate_id = v_estate.id and r.status = 'active'
        and r.expires_on >= (now() at time zone v_estate.timezone)::date), '[]'::jsonb) end);
end;
$$;

-- ---------------------------------------------------------------------------
-- Gate
-- ---------------------------------------------------------------------------

-- The scanner calls this for every code. Rider stickers are handled here;
-- every other code goes to verify_visitor_code unchanged.
create or replace function public.verify_gate_code(p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '[[:space:]-]', '', 'g'));
  v_estate_id uuid; v_member_id uuid;
  v_rider public.estate_riders%rowtype; v_trip public.rider_trips%rowtype;
  v_request public.rider_requests%rowtype; v_block text; v_started jsonb; v_call_in boolean;
begin
  v_estate_id := public.current_estate_id();
  v_member_id := public.current_member_id();
  if v_member_id is null or public.current_member_role() not in ('guard', 'manager') then
    return public.verify_visitor_code(p_code);
  end if;
  select * into v_rider from public.estate_riders where estate_id = v_estate_id and sticker_code = v_code for update;
  if not found then return public.verify_visitor_code(p_code); end if;

  -- Leaving: always allowed, even for a rider suspended while inside.
  select * into v_trip from public.rider_trips where rider_id = v_rider.id and status = 'inside' for update;
  if found then
    update public.rider_trips set status = 'exited', exited_at = now(), exit_by = v_member_id where id = v_trip.id;
    insert into public.entry_logs (estate_id, who, entry_type, unit_label, direction, code, verified_by)
    values (v_estate_id, 'Rider ' || v_rider.tag_number || ' · ' || v_rider.full_name, 'rider',
            (select unit_label from public.estate_members where id = v_trip.member_id), 'out', v_rider.sticker_code, v_member_id);
    return jsonb_build_object('status', 'ok',
      'message', 'Rider ' || v_rider.tag_number || ' exit logged after '
        || greatest(1, round(extract(epoch from now() - v_trip.entered_at) / 60))::int || ' min.',
      'visitor', jsonb_build_object('name', 'Rider ' || v_rider.tag_number || ' · ' || v_rider.full_name,
        'host_unit', (select unit_label from public.estate_members where id = v_trip.member_id),
        'kind', 'rider', 'direction', 'out'),
      'rider', private.rider_public_json(v_rider));
  end if;

  v_block := private.rider_entry_block(v_rider);
  if v_block is not null then
    return jsonb_build_object('status', 'denied', 'message', v_block, 'rider', private.rider_public_json(v_rider));
  end if;

  select riders_enabled and rider_call_in_enabled into v_call_in from public.estates where id = v_estate_id;

  -- A resident inside asked for this rider, or for any registered rider.
  if v_call_in then
    select * into v_request from public.rider_requests
    where estate_id = v_estate_id and source = 'resident' and status = 'approved' and expires_at > now()
      and (rider_id = v_rider.id or rider_id is null)
    order by (rider_id is null), created_at limit 1 for update skip locked;
    if found then
      update public.rider_requests set status = 'used', decided_at = now(), rider_id = v_rider.id where id = v_request.id;
      v_started := private.start_rider_trip(v_rider, v_request.member_id, 'called', v_request.id, v_member_id);
      perform public.notify_estate_member(v_request.member_id, v_estate_id, 'rider_update',
        'Rider ' || v_rider.tag_number || ' is on the way',
        v_rider.full_name || ' entered the estate for your request.', '/app/riders',
        jsonb_build_object('request_id', v_request.id, 'rider_id', v_rider.id));
      return jsonb_build_object('status', 'ok',
        'message', 'Entry approved: requested by ' || coalesce(private.member_label(v_request.member_id), 'a resident')
          || '. Must leave within ' || (v_started->>'minutes') || ' min.',
        'visitor', jsonb_build_object('name', 'Rider ' || v_rider.tag_number || ' · ' || v_rider.full_name,
          'host_unit', (select unit_label from public.estate_members where id = v_request.member_id),
          'kind', 'rider', 'direction', 'in'),
        'rider', private.rider_public_json(v_rider));
    end if;
  end if;

  return jsonb_build_object('status', 'rider_needs_reason',
    'message', case when v_call_in
      then 'No resident has asked for this rider. Confirm the resident on the bike, or ask a resident.'
      else 'Bikes come in only with a resident on board. Confirm who the resident is.' end,
    'rider', private.rider_public_json(v_rider),
    'call_in_enabled', v_call_in);
end;
$$;

create or replace function public.guard_start_escorted_rider_trip(p_rider_id uuid, p_member_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_rider public.estate_riders%rowtype; v_block text; v_started jsonb;
begin
  if coalesce(public.current_member_role()::text, '') not in ('guard', 'manager') then raise exception 'Security staff only'; end if;
  select * into v_rider from public.estate_riders where id = p_rider_id and estate_id = public.current_estate_id() for update;
  if not found then raise exception 'Rider not found'; end if;
  v_block := private.rider_entry_block(v_rider);
  if v_block is not null then raise exception '%', v_block; end if;
  if not exists (select 1 from public.estate_members where id = p_member_id and estate_id = v_rider.estate_id
                 and role = 'resident' and status = 'active') then
    raise exception 'Choose an active resident of this estate.';
  end if;
  v_started := private.start_rider_trip(v_rider, p_member_id, 'escorted', null, public.current_member_id());
  return v_started || jsonb_build_object('message',
    'Rider ' || v_rider.tag_number || ' logged in with ' || coalesce(private.member_label(p_member_id), 'resident')
    || '. Must leave within ' || (v_started->>'minutes') || ' min.');
end;
$$;

create or replace function public.guard_ask_resident_for_rider(p_rider_id uuid, p_member_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_rider public.estate_riders%rowtype; v_block text; v_request public.rider_requests%rowtype;
begin
  if coalesce(public.current_member_role()::text, '') not in ('guard', 'manager') then raise exception 'Security staff only'; end if;
  if not (select riders_enabled and rider_call_in_enabled from public.estates where id = public.current_estate_id()) then
    raise exception 'The estate only allows bikes with a resident on board.';
  end if;
  select * into v_rider from public.estate_riders where id = p_rider_id and estate_id = public.current_estate_id();
  if not found then raise exception 'Rider not found'; end if;
  v_block := private.rider_entry_block(v_rider);
  if v_block is not null then raise exception '%', v_block; end if;
  if not exists (select 1 from public.estate_members where id = p_member_id and estate_id = v_rider.estate_id
                 and role = 'resident' and status = 'active') then
    raise exception 'Choose an active resident of this estate.';
  end if;
  -- One open question per rider at a time.
  update public.rider_requests set status = 'cancelled', decided_at = now()
  where rider_id = v_rider.id and source = 'gate' and status = 'pending';
  insert into public.rider_requests (estate_id, member_id, rider_id, source, status, asked_by, expires_at)
  values (v_rider.estate_id, p_member_id, v_rider.id, 'gate', 'pending', public.current_member_id(), now() + interval '10 minutes')
  returning * into v_request;
  perform public.notify_estate_member(p_member_id, v_rider.estate_id, 'rider_update',
    'Rider ' || v_rider.tag_number || ' is at the gate for you',
    v_rider.full_name || ' (' || v_rider.bike_plate || ') says you called. Approve or decline in the app.',
    '/app/riders', jsonb_build_object('request_id', v_request.id, 'rider_id', v_rider.id));
  return jsonb_build_object('request_id', v_request.id, 'expires_at', v_request.expires_at);
end;
$$;

-- The guard's screen polls this while waiting for the resident.
create or replace function public.gate_rider_request_status(p_request_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_request public.rider_requests%rowtype;
begin
  if coalesce(public.current_member_role()::text, '') not in ('guard', 'manager') then raise exception 'Security staff only'; end if;
  select * into v_request from public.rider_requests where id = p_request_id and estate_id = public.current_estate_id();
  if not found then raise exception 'Request not found'; end if;
  return jsonb_build_object('status',
    case when v_request.status = 'pending' and v_request.expires_at <= now() then 'expired' else v_request.status end,
    'resident', private.member_label(v_request.member_id));
end;
$$;

create or replace function public.rider_trips_inside()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if coalesce(public.current_member_role()::text, '') not in ('guard', 'manager') then raise exception 'Security staff only'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'trip_id', t.id, 'mode', t.mode, 'entered_at', t.entered_at, 'due_at', t.due_at,
      'overdue', t.due_at < now(), 'resident', private.member_label(t.member_id),
      'rider', private.rider_public_json(r)) order by t.entered_at)
    from public.rider_trips t join public.estate_riders r on r.id = t.rider_id
    where t.estate_id = public.current_estate_id() and t.status = 'inside'), '[]'::jsonb);
end;
$$;

-- Alerts guards and managers once per trip that runs past its time limit.
-- Security screens call this every minute while open.
create or replace function public.flag_overdue_rider_trips()
returns int language plpgsql security definer set search_path = public as $$
declare v_trip record; v_staff record; v_count int := 0;
begin
  if coalesce(public.current_member_role()::text, '') not in ('guard', 'manager') then return 0; end if;
  for v_trip in
    update public.rider_trips t set overdue_alerted_at = now()
    from public.estate_riders r
    where r.id = t.rider_id and t.estate_id = public.current_estate_id() and t.status = 'inside'
      and t.due_at < now() and t.overdue_alerted_at is null
    returning t.id, t.estate_id, t.member_id, t.entered_at, r.tag_number, r.full_name, r.bike_plate
  loop
    for v_staff in
      select em.id, em.role from public.estate_members em
      where em.estate_id = v_trip.estate_id and em.status = 'active' and em.role in ('guard', 'manager')
    loop
      perform public.notify_estate_member(v_staff.id, v_trip.estate_id, 'security_alert',
        'Rider ' || v_trip.tag_number || ' has overstayed',
        v_trip.full_name || ' (' || v_trip.bike_plate || ') came in at '
          || to_char(v_trip.entered_at at time zone (select timezone from public.estates where id = v_trip.estate_id), 'HH24:MI')
          || coalesce(' for ' || private.member_label(v_trip.member_id), '') || ' and has not left.',
        case when v_staff.role = 'manager' then '/app/manager/riders' else '/app/guard' end,
        jsonb_build_object('trip_id', v_trip.id, 'kind', 'rider_overstay'));
    end loop;
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

-- ---------------------------------------------------------------------------
-- Residents
-- ---------------------------------------------------------------------------

create or replace function public.resident_request_rider(p_rider_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_estate public.estates%rowtype; v_member_id uuid := public.current_member_id();
  v_rider public.estate_riders%rowtype; v_request public.rider_requests%rowtype;
begin
  if public.current_member_role() is distinct from 'resident' then raise exception 'Only residents can call a rider.'; end if;
  select * into v_estate from public.estates where id = public.current_estate_id();
  if not (v_estate.riders_enabled and v_estate.rider_call_in_enabled) then
    raise exception 'Calling a rider from inside the estate is turned off.';
  end if;
  if public.is_member_service_suspended(v_member_id) then
    raise exception 'Your estate service is suspended for unpaid levies.';
  end if;
  if p_rider_id is not null then
    select * into v_rider from public.estate_riders where id = p_rider_id and estate_id = v_estate.id;
    if not found then raise exception 'Rider not found'; end if;
    if v_rider.status <> 'active' or v_rider.expires_on < (now() at time zone v_estate.timezone)::date then
      raise exception 'This rider can''t come in right now.';
    end if;
  end if;
  -- One open request per resident; a new one replaces the old.
  update public.rider_requests set status = 'cancelled', decided_at = now()
  where member_id = v_member_id and source = 'resident' and status = 'approved';
  insert into public.rider_requests (estate_id, member_id, rider_id, source, status, asked_by, expires_at, decided_at)
  values (v_estate.id, v_member_id, p_rider_id, 'resident', 'approved', v_member_id, now() + interval '30 minutes', now())
  returning * into v_request;
  return jsonb_build_object('request_id', v_request.id, 'expires_at', v_request.expires_at);
end;
$$;

create or replace function public.resident_respond_rider_request(p_request_id uuid, p_approve boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_request public.rider_requests%rowtype; v_rider public.estate_riders%rowtype; v_block text; v_started jsonb;
begin
  select * into v_request from public.rider_requests
  where id = p_request_id and member_id = public.current_member_id() and source = 'gate' for update;
  if not found then raise exception 'Request not found'; end if;
  if v_request.status <> 'pending' then raise exception 'This request has already been answered.'; end if;
  if v_request.expires_at <= now() then
    update public.rider_requests set status = 'expired', decided_at = now() where id = v_request.id;
    raise exception 'This request has expired. The guard can ask again.';
  end if;
  select * into v_rider from public.estate_riders where id = v_request.rider_id for update;

  if not p_approve then
    update public.rider_requests set status = 'declined', decided_at = now() where id = v_request.id;
    if v_request.asked_by is not null then
      perform public.notify_estate_member(v_request.asked_by, v_request.estate_id, 'rider_update',
        'Resident declined rider ' || v_rider.tag_number,
        coalesce(private.member_label(v_request.member_id), 'The resident') || ' did not call this rider.',
        '/app/security', jsonb_build_object('request_id', v_request.id));
    end if;
    return jsonb_build_object('status', 'declined');
  end if;

  v_block := private.rider_entry_block(v_rider);
  if v_block is not null then raise exception '%', v_block; end if;
  update public.rider_requests set status = 'used', decided_at = now() where id = v_request.id;
  v_started := private.start_rider_trip(v_rider, v_request.member_id, 'gate_approved', v_request.id, v_request.asked_by);
  if v_request.asked_by is not null then
    perform public.notify_estate_member(v_request.asked_by, v_request.estate_id, 'rider_update',
      'Rider ' || v_rider.tag_number || ' approved',
      coalesce(private.member_label(v_request.member_id), 'The resident') || ' approved. Let the rider in.',
      '/app/security', jsonb_build_object('request_id', v_request.id));
  end if;
  return jsonb_build_object('status', 'approved') || v_started;
end;
$$;

create or replace function public.resident_cancel_rider_request(p_request_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.rider_requests set status = 'cancelled', decided_at = now()
  where id = p_request_id and member_id = public.current_member_id() and source = 'resident' and status = 'approved';
  if not found then raise exception 'Request not found'; end if;
end;
$$;

create or replace function public.my_rider_activity()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_member_id uuid := public.current_member_id();
begin
  if v_member_id is null then raise exception 'No estate membership'; end if;
  return jsonb_build_object(
    'requests', coalesce((
      select jsonb_agg(jsonb_build_object('id', q.id, 'source', q.source, 'status', q.status,
        'created_at', q.created_at, 'expires_at', q.expires_at,
        'rider', case when r.id is null then null else private.rider_public_json(r) end) order by q.created_at desc)
      from public.rider_requests q left join public.estate_riders r on r.id = q.rider_id
      where q.member_id = v_member_id and q.status in ('pending', 'approved') and q.expires_at > now()), '[]'::jsonb),
    'trips', coalesce((
      select jsonb_agg(x.j order by x.entered_at desc) from (
        select t.entered_at, jsonb_build_object('id', t.id, 'mode', t.mode, 'status', t.status,
          'entered_at', t.entered_at, 'exited_at', t.exited_at, 'due_at', t.due_at,
          'rider', private.rider_public_json(r)) as j
        from public.rider_trips t join public.estate_riders r on r.id = t.rider_id
        where t.member_id = v_member_id order by t.entered_at desc limit 10) x), '[]'::jsonb));
end;
$$;

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------

revoke all on function public.manager_update_rider_settings(boolean, boolean, int, time, time) from public, anon;
revoke all on function public.manager_save_rider(uuid, text, text, text, text, text, text, text, text, date, boolean) from public, anon;
revoke all on function public.manager_set_rider_photo(uuid, text) from public, anon;
revoke all on function public.manager_set_rider_status(uuid, text, text) from public, anon;
revoke all on function public.manager_reissue_rider_sticker(uuid) from public, anon;
revoke all on function public.manager_list_riders() from public, anon;
revoke all on function public.list_estate_riders() from public, anon;
revoke all on function public.verify_gate_code(text) from public, anon;
revoke all on function public.guard_start_escorted_rider_trip(uuid, uuid) from public, anon;
revoke all on function public.guard_ask_resident_for_rider(uuid, uuid) from public, anon;
revoke all on function public.gate_rider_request_status(uuid) from public, anon;
revoke all on function public.rider_trips_inside() from public, anon;
revoke all on function public.flag_overdue_rider_trips() from public, anon;
revoke all on function public.resident_request_rider(uuid) from public, anon;
revoke all on function public.resident_respond_rider_request(uuid, boolean) from public, anon;
revoke all on function public.resident_cancel_rider_request(uuid) from public, anon;
revoke all on function public.my_rider_activity() from public, anon;

grant execute on function public.manager_update_rider_settings(boolean, boolean, int, time, time) to authenticated;
grant execute on function public.manager_save_rider(uuid, text, text, text, text, text, text, text, text, date, boolean) to authenticated;
grant execute on function public.manager_set_rider_photo(uuid, text) to authenticated;
grant execute on function public.manager_set_rider_status(uuid, text, text) to authenticated;
grant execute on function public.manager_reissue_rider_sticker(uuid) to authenticated;
grant execute on function public.manager_list_riders() to authenticated;
grant execute on function public.list_estate_riders() to authenticated;
grant execute on function public.verify_gate_code(text) to authenticated;
grant execute on function public.guard_start_escorted_rider_trip(uuid, uuid) to authenticated;
grant execute on function public.guard_ask_resident_for_rider(uuid, uuid) to authenticated;
grant execute on function public.gate_rider_request_status(uuid) to authenticated;
grant execute on function public.rider_trips_inside() to authenticated;
grant execute on function public.flag_overdue_rider_trips() to authenticated;
grant execute on function public.resident_request_rider(uuid) to authenticated;
grant execute on function public.resident_respond_rider_request(uuid, boolean) to authenticated;
grant execute on function public.resident_cancel_rider_request(uuid) to authenticated;
grant execute on function public.my_rider_activity() to authenticated;


insert into supabase_migrations.schema_migrations(version,name) values ('20261231120000','bike_riders');
COMMIT;


-- 20261231130000_gate_deliveries.sql


BEGIN;

-- Deliveries at the gate.
--
-- Replaces the free-text "Log delivery entry": the guard records the rider's
-- name, phone and plate (blank when on foot), the company, and the unit it is
-- going to, which must be a unit someone lives in. A rider with a MyVila QR sticker
-- can be scanned instead, which fills in their registered details and refuses
-- suspended, banned or expired riders. Everyone living in the unit is told a
-- delivery is at the gate. The delivery shows as inside until the guard logs it out (or the
-- registered rider scans out), and overstays alert security once.

alter table public.estates
  add column if not exists delivery_max_minutes int not null default 15;
do $$ begin
  alter table public.estates add constraint estates_delivery_max_minutes_check
    check (delivery_max_minutes between 5 and 240);
exception when duplicate_object then null; end $$;

create table if not exists public.gate_deliveries (
  id uuid primary key default gen_random_uuid(),
  estate_id uuid not null references public.estates (id) on delete cascade,
  member_id uuid references public.estate_members (id) on delete set null,
  unit_label text not null check (length(trim(unit_label)) between 1 and 40),
  rider_id uuid references public.estate_riders (id) on delete set null,
  rider_name text not null check (length(trim(rider_name)) between 2 and 120),
  rider_phone text not null check (length(trim(rider_phone)) between 7 and 20),
  plate text check (length(plate) <= 20),
  company text check (length(company) <= 80),
  status text not null default 'inside' check (status in ('inside', 'exited')),
  entered_at timestamptz not null default now(),
  due_at timestamptz not null,
  exited_at timestamptz,
  entry_by uuid references public.estate_members (id) on delete set null,
  exit_by uuid references public.estate_members (id) on delete set null,
  overdue_alerted_at timestamptz
);
create index if not exists idx_gate_deliveries_estate on public.gate_deliveries (estate_id, status, entered_at desc);
create unique index if not exists gate_deliveries_one_inside_per_rider
  on public.gate_deliveries (rider_id) where status = 'inside' and rider_id is not null;
alter table public.gate_deliveries enable row level security;
revoke all on public.gate_deliveries from public, anon, authenticated;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.delivery_label(p_delivery public.gate_deliveries)
returns text language sql stable security definer set search_path = public as $$
  select concat_ws(' · ', p_delivery.rider_name, nullif(p_delivery.company, ''), nullif(p_delivery.plate, ''));
$$;

create or replace function private.close_delivery(p_delivery public.gate_deliveries, p_by uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_unit text := p_delivery.unit_label;
begin
  update public.gate_deliveries set status = 'exited', exited_at = now(), exit_by = p_by where id = p_delivery.id;
  insert into public.entry_logs (estate_id, who, entry_type, unit_label, direction, verified_by)
  values (p_delivery.estate_id, 'Delivery · ' || private.delivery_label(p_delivery), 'delivery', v_unit, 'out', p_by);
  return jsonb_build_object('status', 'ok',
    'message', 'Delivery exit logged after '
      || greatest(1, round(extract(epoch from now() - p_delivery.entered_at) / 60))::int || ' min.',
    'visitor', jsonb_build_object('name', 'Delivery · ' || private.delivery_label(p_delivery),
      'host_unit', v_unit, 'kind', 'delivery', 'direction', 'out'));
end;
$$;

revoke all on all functions in schema private from public, anon, authenticated;

-- Guard looks up a rider's QR before logging a delivery.
create or replace function public.lookup_rider_code(p_code text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '[[:space:]-]', '', 'g'));
  v_rider public.estate_riders%rowtype; v_tz text; v_problem text;
begin
  if coalesce(public.current_member_role()::text, '') not in ('guard', 'manager') then raise exception 'Security staff only'; end if;
  select * into v_rider from public.estate_riders where estate_id = public.current_estate_id() and sticker_code = v_code;
  if not found then
    return jsonb_build_object('status', 'unknown', 'message', 'This QR isn''t a registered rider of this estate. Enter the rider''s details instead.');
  end if;
  select timezone into v_tz from public.estates where id = v_rider.estate_id;
  v_problem := case
    when v_rider.status = 'banned' then 'This rider is banned from the estate.'
    when v_rider.status = 'suspended' then 'This rider is suspended' || coalesce(': ' || nullif(v_rider.status_reason, ''), '') || '.'
    when v_rider.expires_on < (now() at time zone v_tz)::date then 'This rider''s registration has expired.'
    when exists (select 1 from public.gate_deliveries where rider_id = v_rider.id and status = 'inside')
      or exists (select 1 from public.rider_trips where rider_id = v_rider.id and status = 'inside')
      then 'This rider is already inside.'
  end;
  return jsonb_build_object('status', case when v_problem is null then 'ok' else 'denied' end,
    'message', coalesce(v_problem, 'Registered rider verified.'), 'rider', private.rider_public_json(v_rider));
end;
$$;

-- Unit labels compare without case or spaces: "flat 4b" finds "Flat 4B".
create or replace function private.unit_key(p_label text)
returns text language sql immutable as $$
  select upper(regexp_replace(coalesce(p_label, ''), '[[:space:]]', '', 'g'));
$$;
revoke all on function private.unit_key(text) from public, anon, authenticated;

create or replace function public.guard_log_delivery(
  p_unit_label text, p_rider_name text, p_rider_phone text, p_plate text, p_company text, p_rider_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_estate_id uuid := public.current_estate_id(); v_by uuid := public.current_member_id();
  v_lookup jsonb; v_rider_id uuid; v_name text; v_phone text; v_plate text; v_minutes int;
  v_delivery public.gate_deliveries%rowtype; v_unit text; v_first uuid; v_resident record;
begin
  if coalesce(public.current_member_role()::text, '') not in ('guard', 'manager') then raise exception 'Security staff only'; end if;
  select em.unit_label, em.id into v_unit, v_first from public.estate_members em
  where em.estate_id = v_estate_id and em.role = 'resident' and em.status = 'active'
    and private.unit_key(em.unit_label) = private.unit_key(p_unit_label) and private.unit_key(p_unit_label) <> ''
  order by em.created_at limit 1;
  if v_unit is null then
    raise exception 'No one lives in unit "%" yet. Check the unit with the rider.', trim(coalesce(p_unit_label, ''));
  end if;

  if nullif(trim(coalesce(p_rider_code, '')), '') is not null then
    v_lookup := public.lookup_rider_code(p_rider_code);
    if v_lookup->>'status' <> 'ok' then raise exception '%', v_lookup->>'message'; end if;
    v_rider_id := (v_lookup->'rider'->>'id')::uuid;
    v_name := v_lookup->'rider'->>'full_name';
    v_phone := v_lookup->'rider'->>'phone';
    v_plate := v_lookup->'rider'->>'bike_plate';
  else
    v_name := trim(coalesce(p_rider_name, ''));
    v_phone := trim(coalesce(p_rider_phone, ''));
    v_plate := nullif(upper(trim(coalesce(p_plate, ''))), '');
    if length(v_name) < 2 then raise exception 'Enter the rider''s name.'; end if;
    if length(regexp_replace(v_phone, '[^0-9]', '', 'g')) < 7 then raise exception 'Enter the rider''s phone number.'; end if;
    if v_plate is not null and length(v_plate) < 3 then raise exception 'Enter the full plate number, or leave it blank if on foot.'; end if;
  end if;

  select delivery_max_minutes into v_minutes from public.estates where id = v_estate_id;
  insert into public.gate_deliveries (estate_id, member_id, unit_label, rider_id, rider_name, rider_phone, plate, company, due_at, entry_by)
  values (v_estate_id, v_first, v_unit, v_rider_id, v_name, v_phone, v_plate, nullif(trim(coalesce(p_company, '')), ''),
          now() + make_interval(mins => v_minutes), v_by)
  returning * into v_delivery;
  insert into public.entry_logs (estate_id, who, entry_type, unit_label, direction, verified_by)
  values (v_estate_id, 'Delivery · ' || private.delivery_label(v_delivery), 'delivery', v_unit, 'in', v_by);
  for v_resident in
    select em.id from public.estate_members em
    where em.estate_id = v_estate_id and em.role = 'resident' and em.status = 'active'
      and private.unit_key(em.unit_label) = private.unit_key(v_unit)
  loop
    perform public.notify_estate_member(v_resident.id, v_estate_id, 'rider_update',
      'Delivery at the gate for ' || v_unit,
      concat_ws(' · ', v_name, nullif(v_delivery.company, ''), v_plate, v_phone) || '. Tell the gate if you weren''t expecting it.',
      '/app/resident', jsonb_build_object('delivery_id', v_delivery.id));
  end loop;
  return jsonb_build_object('delivery_id', v_delivery.id, 'minutes', v_minutes,
    'message', 'Delivery for ' || v_unit || ' logged. Log it out within ' || v_minutes || ' min.');
end;
$$;

create or replace function public.guard_log_delivery_exit(p_delivery_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_delivery public.gate_deliveries%rowtype;
begin
  if coalesce(public.current_member_role()::text, '') not in ('guard', 'manager') then raise exception 'Security staff only'; end if;
  select * into v_delivery from public.gate_deliveries
  where id = p_delivery_id and estate_id = public.current_estate_id() for update;
  if not found then raise exception 'Delivery not found'; end if;
  if v_delivery.status <> 'inside' then raise exception 'This delivery has already left.'; end if;
  return private.close_delivery(v_delivery, public.current_member_id());
end;
$$;

create or replace function public.deliveries_inside()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if coalesce(public.current_member_role()::text, '') not in ('guard', 'manager') then raise exception 'Security staff only'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', d.id, 'rider_name', d.rider_name, 'rider_phone', d.rider_phone,
      'plate', d.plate, 'company', d.company, 'registered_tag', r.tag_number, 'entered_at', d.entered_at,
      'due_at', d.due_at, 'overdue', d.due_at < now(), 'unit_label', d.unit_label)
      order by d.entered_at)
    from public.gate_deliveries d left join public.estate_riders r on r.id = d.rider_id
    where d.estate_id = public.current_estate_id() and d.status = 'inside'), '[]'::jsonb);
end;
$$;

create or replace function public.flag_overdue_deliveries()
returns int language plpgsql security definer set search_path = public as $$
declare v_d record; v_staff record; v_count int := 0;
begin
  if coalesce(public.current_member_role()::text, '') not in ('guard', 'manager') then return 0; end if;
  for v_d in
    update public.gate_deliveries d set overdue_alerted_at = now()
    where d.estate_id = public.current_estate_id() and d.status = 'inside'
      and d.due_at < now() and d.overdue_alerted_at is null
    returning d.*
  loop
    for v_staff in
      select em.id, em.role from public.estate_members em
      where em.estate_id = v_d.estate_id and em.status = 'active' and em.role in ('guard', 'manager')
    loop
      perform public.notify_estate_member(v_staff.id, v_d.estate_id, 'security_alert',
        'Delivery rider has overstayed',
        concat_ws(' · ', v_d.rider_name, nullif(v_d.company, ''), nullif(v_d.plate, ''), v_d.rider_phone)
          || ' · for ' || v_d.unit_label || '. Not logged out yet.',
        case when v_staff.role = 'manager' then '/app/manager/riders' else '/app/guard' end,
        jsonb_build_object('delivery_id', v_d.id, 'kind', 'delivery_overstay'));
    end loop;
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

-- The old free-text logger stays for walk-ins and artisans, but can no longer
-- write resident or rider entries that only the gate checks should create.
create or replace function public.log_gate_entry(
  p_who text,
  p_unit_label text,
  p_entry_type entry_type default 'delivery',
  p_direction entry_direction default 'in'
)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if coalesce(public.current_member_role()::text, '') not in ('guard', 'manager') then
    raise exception 'Only security staff can log gate entries';
  end if;
  if p_entry_type::text not in ('delivery', 'artisan', 'visitor') then
    raise exception 'Use the scanner for resident and rider entries.';
  end if;
  if length(trim(coalesce(p_who, ''))) < 2 then raise exception 'Enter who is at the gate.'; end if;
  insert into public.entry_logs (estate_id, who, entry_type, unit_label, direction, verified_by)
  values (public.current_estate_id(), trim(p_who), p_entry_type, nullif(trim(coalesce(p_unit_label, '')), ''),
          p_direction, public.current_member_id())
  returning id into v_id;
  return v_id;
end;
$$;

-- Registered riders scanning out after a delivery.
create or replace function public.verify_gate_code(p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '[[:space:]-]', '', 'g'));
  v_estate_id uuid; v_member_id uuid;
  v_rider public.estate_riders%rowtype; v_trip public.rider_trips%rowtype;
  v_request public.rider_requests%rowtype; v_block text; v_started jsonb; v_call_in boolean;
  v_delivery public.gate_deliveries%rowtype;
begin
  v_estate_id := public.current_estate_id();
  v_member_id := public.current_member_id();
  if v_member_id is null or public.current_member_role() not in ('guard', 'manager') then
    return public.verify_visitor_code(p_code);
  end if;
  select * into v_rider from public.estate_riders where estate_id = v_estate_id and sticker_code = v_code for update;
  if not found then return public.verify_visitor_code(p_code); end if;

  -- Leaving: always allowed, even for a rider suspended while inside.
  select * into v_trip from public.rider_trips where rider_id = v_rider.id and status = 'inside' for update;
  if found then
    update public.rider_trips set status = 'exited', exited_at = now(), exit_by = v_member_id where id = v_trip.id;
    insert into public.entry_logs (estate_id, who, entry_type, unit_label, direction, code, verified_by)
    values (v_estate_id, 'Rider ' || v_rider.tag_number || ' · ' || v_rider.full_name, 'rider',
            (select unit_label from public.estate_members where id = v_trip.member_id), 'out', v_rider.sticker_code, v_member_id);
    return jsonb_build_object('status', 'ok',
      'message', 'Rider ' || v_rider.tag_number || ' exit logged after '
        || greatest(1, round(extract(epoch from now() - v_trip.entered_at) / 60))::int || ' min.',
      'visitor', jsonb_build_object('name', 'Rider ' || v_rider.tag_number || ' · ' || v_rider.full_name,
        'host_unit', (select unit_label from public.estate_members where id = v_trip.member_id),
        'kind', 'rider', 'direction', 'out'),
      'rider', private.rider_public_json(v_rider));
  end if;

  -- A registered rider leaving after a delivery.
  select * into v_delivery from public.gate_deliveries
  where rider_id = v_rider.id and status = 'inside' for update;
  if found then
    return private.close_delivery(v_delivery, v_member_id)
      || jsonb_build_object('rider', private.rider_public_json(v_rider));
  end if;

  v_block := private.rider_entry_block(v_rider);
  if v_block is not null then
    return jsonb_build_object('status', 'denied', 'message', v_block, 'rider', private.rider_public_json(v_rider));
  end if;

  select riders_enabled and rider_call_in_enabled into v_call_in from public.estates where id = v_estate_id;

  -- A resident inside asked for this rider, or for any registered rider.
  if v_call_in then
    select * into v_request from public.rider_requests
    where estate_id = v_estate_id and source = 'resident' and status = 'approved' and expires_at > now()
      and (rider_id = v_rider.id or rider_id is null)
    order by (rider_id is null), created_at limit 1 for update skip locked;
    if found then
      update public.rider_requests set status = 'used', decided_at = now(), rider_id = v_rider.id where id = v_request.id;
      v_started := private.start_rider_trip(v_rider, v_request.member_id, 'called', v_request.id, v_member_id);
      perform public.notify_estate_member(v_request.member_id, v_estate_id, 'rider_update',
        'Rider ' || v_rider.tag_number || ' is on the way',
        v_rider.full_name || ' entered the estate for your request.', '/app/riders',
        jsonb_build_object('request_id', v_request.id, 'rider_id', v_rider.id));
      return jsonb_build_object('status', 'ok',
        'message', 'Entry approved: requested by ' || coalesce(private.member_label(v_request.member_id), 'a resident')
          || '. Must leave within ' || (v_started->>'minutes') || ' min.',
        'visitor', jsonb_build_object('name', 'Rider ' || v_rider.tag_number || ' · ' || v_rider.full_name,
          'host_unit', (select unit_label from public.estate_members where id = v_request.member_id),
          'kind', 'rider', 'direction', 'in'),
        'rider', private.rider_public_json(v_rider));
    end if;
  end if;

  return jsonb_build_object('status', 'rider_needs_reason',
    'message', case when v_call_in
      then 'No resident has asked for this rider. Confirm the resident on the bike, or ask a resident.'
      else 'Bikes come in only with a resident on board. Confirm who the resident is.' end,
    'rider', private.rider_public_json(v_rider),
    'call_in_enabled', v_call_in);
end;
$$;


revoke all on function public.lookup_rider_code(text) from public, anon;
revoke all on function public.guard_log_delivery(text, text, text, text, text, text) from public, anon;
revoke all on function public.guard_log_delivery_exit(uuid) from public, anon;
revoke all on function public.deliveries_inside() from public, anon;
revoke all on function public.flag_overdue_deliveries() from public, anon;
revoke all on function public.log_gate_entry(text, text, entry_type, entry_direction) from public, anon;
revoke all on function public.verify_gate_code(text) from public, anon;
grant execute on function public.lookup_rider_code(text) to authenticated;
grant execute on function public.guard_log_delivery(text, text, text, text, text, text) to authenticated;
grant execute on function public.guard_log_delivery_exit(uuid) to authenticated;
grant execute on function public.deliveries_inside() to authenticated;
grant execute on function public.flag_overdue_deliveries() to authenticated;
grant execute on function public.log_gate_entry(text, text, entry_type, entry_direction) to authenticated;
grant execute on function public.verify_gate_code(text) to authenticated;


insert into supabase_migrations.schema_migrations(version,name) values ('20261231130000','gate_deliveries');
COMMIT;
