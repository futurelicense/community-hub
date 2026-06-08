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
