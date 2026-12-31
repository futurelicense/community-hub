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

alter type public.notification_kind add value if not exists 'rider_update';
alter type public.entry_type add value if not exists 'rider';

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
