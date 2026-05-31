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
