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
