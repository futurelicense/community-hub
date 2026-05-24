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
