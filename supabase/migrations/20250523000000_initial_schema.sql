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
