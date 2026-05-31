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
