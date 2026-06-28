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
