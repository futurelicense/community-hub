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
