-- Platform god-eye map: estate geofences + resident live locations

alter table public.estates
  add column if not exists center_latitude double precision,
  add column if not exists center_longitude double precision,
  add column if not exists geofence_radius_m int not null default 500;

create table if not exists public.member_location_latest (
  member_id uuid primary key references public.estate_members (id) on delete cascade,
  estate_id uuid not null references public.estates (id) on delete cascade,
  latitude double precision not null,
  longitude double precision not null,
  accuracy_m double precision,
  recorded_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_member_location_estate_recorded
  on public.member_location_latest (estate_id, recorded_at desc);

alter table public.member_location_latest enable row level security;

create or replace function public.haversine_m(
  lat1 double precision,
  lon1 double precision,
  lat2 double precision,
  lon2 double precision
)
returns double precision
language sql
immutable
as $$
  select 2 * 6371000 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2) +
    cos(radians(lat1)) * cos(radians(lat2)) *
    power(sin(radians(lon2 - lon1) / 2), 2)
  ));
$$;

create or replace function public.record_member_location(
  p_latitude double precision,
  p_longitude double precision,
  p_accuracy_m double precision default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_member_id uuid;
  v_estate_id uuid;
begin
  v_member_id := public.current_member_id();
  v_estate_id := public.current_estate_id();
  if v_member_id is null then raise exception 'Not authenticated'; end if;
  if public.current_member_role() <> 'resident' then
    raise exception 'Residents only';
  end if;

  insert into public.member_location_latest (
    member_id, estate_id, latitude, longitude, accuracy_m, recorded_at, updated_at
  )
  values (
    v_member_id,
    v_estate_id,
    p_latitude,
    p_longitude,
    p_accuracy_m,
    now(),
    now()
  )
  on conflict (member_id) do update set
    estate_id = excluded.estate_id,
    latitude = excluded.latitude,
    longitude = excluded.longitude,
    accuracy_m = excluded.accuracy_m,
    recorded_at = excluded.recorded_at,
    updated_at = now();
end;
$$;

create or replace function public.platform_geomap_snapshot(p_active_within_minutes int default 15)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_cutoff timestamptz := now() - make_interval(mins => greatest(p_active_within_minutes, 1));
begin
  if not public.is_platform_admin() then
    raise exception 'Platform admin access required';
  end if;

  return jsonb_build_object(
    'estates', coalesce((
      select jsonb_agg(row_to_json(t) order by t.name)
      from (
        select
          e.id,
          e.name,
          e.slug,
          e.city,
          e.status::text as status,
          e.address,
          e.center_latitude,
          e.center_longitude,
          e.geofence_radius_m,
          (
            select count(*)::int from public.estate_members em
            where em.estate_id = e.id and em.role = 'resident' and em.status = 'active'
          ) as resident_count,
          (
            select count(*)::int
            from public.member_location_latest ml
            join public.estate_members em on em.id = ml.member_id
            where ml.estate_id = e.id
              and em.role = 'resident'
              and em.status = 'active'
              and ml.recorded_at >= v_cutoff
          ) as active_resident_count
        from public.estates e
        order by e.name
      ) t
    ), '[]'::jsonb),
    'residents', coalesce((
      select jsonb_agg(row_to_json(r) order by r.outside_radius desc, r.distance_m desc nulls last)
      from (
        select
          ml.member_id,
          ml.estate_id,
          e.name as estate_name,
          em.unit_label,
          p.full_name,
          ml.latitude,
          ml.longitude,
          ml.accuracy_m,
          ml.recorded_at,
          case
            when e.center_latitude is null or e.center_longitude is null then null
            else public.haversine_m(e.center_latitude, e.center_longitude, ml.latitude, ml.longitude)
          end as distance_m,
          case
            when e.center_latitude is null or e.center_longitude is null then null
            else public.haversine_m(e.center_latitude, e.center_longitude, ml.latitude, ml.longitude)
              <= e.geofence_radius_m
          end as inside_geofence,
          case
            when e.center_latitude is null or e.center_longitude is null then false
            else public.haversine_m(e.center_latitude, e.center_longitude, ml.latitude, ml.longitude)
              > e.geofence_radius_m
          end as outside_radius
        from public.member_location_latest ml
        join public.estate_members em on em.id = ml.member_id
        join public.estates e on e.id = ml.estate_id
        left join public.profiles p on p.id = em.user_id
        where em.role = 'resident'
          and em.status = 'active'
          and ml.recorded_at >= v_cutoff
      ) r
    ), '[]'::jsonb),
    'generated_at', to_jsonb(now())
  );
end;
$$;

create or replace function public.manager_geomap_snapshot(p_active_within_minutes int default 15)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_estate_id uuid;
  v_cutoff timestamptz := now() - make_interval(mins => greatest(p_active_within_minutes, 1));
begin
  v_estate_id := public.current_estate_id();
  if public.current_member_role() <> 'manager' then
    raise exception 'Manager access required';
  end if;

  return jsonb_build_object(
    'estates', coalesce((
      select jsonb_agg(row_to_json(t))
      from (
        select
          e.id,
          e.name,
          e.slug,
          e.city,
          e.status::text as status,
          e.address,
          e.center_latitude,
          e.center_longitude,
          e.geofence_radius_m,
          (
            select count(*)::int from public.estate_members em
            where em.estate_id = e.id and em.role = 'resident' and em.status = 'active'
          ) as resident_count,
          (
            select count(*)::int
            from public.member_location_latest ml
            where ml.estate_id = e.id and ml.recorded_at >= v_cutoff
          ) as active_resident_count
        from public.estates e
        where e.id = v_estate_id
      ) t
    ), '[]'::jsonb),
    'residents', coalesce((
      select jsonb_agg(row_to_json(r) order by r.outside_radius desc, r.distance_m desc nulls last)
      from (
        select
          ml.member_id,
          ml.estate_id,
          e.name as estate_name,
          em.unit_label,
          p.full_name,
          ml.latitude,
          ml.longitude,
          ml.accuracy_m,
          ml.recorded_at,
          public.haversine_m(e.center_latitude, e.center_longitude, ml.latitude, ml.longitude) as distance_m,
          public.haversine_m(e.center_latitude, e.center_longitude, ml.latitude, ml.longitude)
            <= e.geofence_radius_m as inside_geofence,
          public.haversine_m(e.center_latitude, e.center_longitude, ml.latitude, ml.longitude)
            > e.geofence_radius_m as outside_radius
        from public.member_location_latest ml
        join public.estate_members em on em.id = ml.member_id
        join public.estates e on e.id = ml.estate_id
        left join public.profiles p on p.id = em.user_id
        where ml.estate_id = v_estate_id
          and em.role = 'resident'
          and em.status = 'active'
          and ml.recorded_at >= v_cutoff
          and e.center_latitude is not null
          and e.center_longitude is not null
      ) r
    ), '[]'::jsonb),
    'generated_at', to_jsonb(now())
  );
end;
$$;

create or replace function public.platform_update_estate_geofence(
  p_estate_id uuid,
  p_latitude double precision,
  p_longitude double precision,
  p_radius_m int default 500
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_platform_admin() then
    raise exception 'Platform admin access required';
  end if;
  if p_radius_m < 50 or p_radius_m > 50000 then
    raise exception 'Radius must be between 50m and 50km';
  end if;

  update public.estates
  set
    center_latitude = p_latitude,
    center_longitude = p_longitude,
    geofence_radius_m = p_radius_m
  where id = p_estate_id;
end;
$$;

create or replace function public.manager_update_estate_geofence(
  p_latitude double precision,
  p_longitude double precision,
  p_radius_m int default 500
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare v_estate_id uuid;
begin
  v_estate_id := public.current_estate_id();
  if public.current_member_role() <> 'manager' then
    raise exception 'Manager access required';
  end if;
  if p_radius_m < 50 or p_radius_m > 50000 then
    raise exception 'Radius must be between 50m and 50km';
  end if;

  update public.estates
  set
    center_latitude = p_latitude,
    center_longitude = p_longitude,
    geofence_radius_m = p_radius_m
  where id = v_estate_id;
end;
$$;

drop policy if exists "member_location_select_staff" on public.member_location_latest;
create policy "member_location_select_staff" on public.member_location_latest for select
  using (
    public.is_platform_admin()
    or (
      estate_id = public.current_estate_id()
      and public.current_member_role() in ('manager', 'guard')
    )
  );

drop policy if exists "member_location_upsert_own" on public.member_location_latest;
create policy "member_location_upsert_own" on public.member_location_latest for all
  using (member_id = public.current_member_id())
  with check (member_id = public.current_member_id());

update public.estates
set
  center_latitude = coalesce(center_latitude, 6.4550),
  center_longitude = coalesce(center_longitude, 3.3941),
  geofence_radius_m = coalesce(nullif(geofence_radius_m, 0), 800)
where slug = 'verdant-heights';

grant execute on function public.record_member_location(double precision, double precision, double precision) to authenticated;
grant execute on function public.platform_geomap_snapshot(int) to authenticated;
grant execute on function public.manager_geomap_snapshot(int) to authenticated;
grant execute on function public.platform_update_estate_geofence(uuid, double precision, double precision, int) to authenticated;
grant execute on function public.manager_update_estate_geofence(double precision, double precision, int) to authenticated;

do $$ begin
  alter publication supabase_realtime add table public.member_location_latest;
exception when duplicate_object then null;
end $$;
