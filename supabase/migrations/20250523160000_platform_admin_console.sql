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
