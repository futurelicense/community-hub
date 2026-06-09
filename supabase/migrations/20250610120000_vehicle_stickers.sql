-- Vehicle parking stickers: platform admin policy + manager issuance

create extension if not exists pgcrypto;

alter table public.estates
  add column if not exists vehicle_stickers_enabled boolean not null default false,
  add column if not exists vehicle_sticker_resident_quota int not null default 0;

create table if not exists public.vehicle_stickers (
  id uuid primary key default gen_random_uuid(),
  estate_id uuid not null references public.estates (id) on delete cascade,
  member_id uuid not null references public.estate_members (id) on delete cascade,
  vehicle_plate text not null,
  sticker_code text not null,
  status text not null default 'active' check (status in ('active', 'revoked')),
  issued_by uuid references public.estate_members (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (estate_id, sticker_code),
  unique (estate_id, member_id)
);

create index if not exists idx_vehicle_stickers_estate on public.vehicle_stickers (estate_id, status);
alter table public.vehicle_stickers enable row level security;

drop policy if exists "vehicle_stickers_select_estate" on public.vehicle_stickers;
create policy "vehicle_stickers_select_estate" on public.vehicle_stickers for select
  using (
    estate_id = public.current_estate_id()
    and (
      public.current_member_role() in ('manager', 'guard')
      or member_id = public.current_member_id()
      or public.is_platform_admin()
    )
  );

create or replace function public.platform_set_vehicle_sticker_policy(
  p_estate_id uuid,
  p_enabled boolean,
  p_resident_quota int
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_platform_admin() then raise exception 'Platform admin access required'; end if;
  if p_resident_quota < 0 or p_resident_quota > 10000 then
    raise exception 'Quota must be between 0 and 10000';
  end if;
  update public.estates
  set vehicle_stickers_enabled = p_enabled, vehicle_sticker_resident_quota = p_resident_quota
  where id = p_estate_id;
  perform public.platform_write_audit(
    'estate.vehicle_stickers_policy', 'estate', p_estate_id, p_estate_id,
    jsonb_build_object('enabled', p_enabled, 'resident_quota', p_resident_quota)
  );
end;
$$;

create or replace function public.vehicle_sticker_summary()
returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare v_estate_id uuid; v_enabled boolean; v_quota int; v_used int;
begin
  v_estate_id := public.current_estate_id();
  if v_estate_id is null then raise exception 'No estate membership'; end if;
  select vehicle_stickers_enabled, vehicle_sticker_resident_quota into v_enabled, v_quota
  from public.estates where id = v_estate_id;
  select count(distinct member_id)::int into v_used from public.vehicle_stickers
  where estate_id = v_estate_id and status = 'active';
  return jsonb_build_object(
    'enabled', coalesce(v_enabled, false),
    'resident_quota', coalesce(v_quota, 0),
    'residents_issued', coalesce(v_used, 0),
    'remaining', greatest(coalesce(v_quota, 0) - coalesce(v_used, 0), 0)
  );
end;
$$;

create or replace function public.manager_issue_vehicle_sticker(p_member_id uuid, p_vehicle_plate text)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  v_estate_id uuid; v_enabled boolean; v_quota int; v_used int;
  v_code text; v_id uuid; v_attempt int; v_plate text;
begin
  v_estate_id := public.current_estate_id();
  if public.current_member_role() <> 'manager' then raise exception 'Manager access required'; end if;
  v_plate := upper(trim(p_vehicle_plate));
  if length(v_plate) < 3 then raise exception 'Enter a valid vehicle plate'; end if;
  select vehicle_stickers_enabled, vehicle_sticker_resident_quota into v_enabled, v_quota
  from public.estates where id = v_estate_id;
  if not coalesce(v_enabled, false) then
    raise exception 'Vehicle stickers not enabled. Contact platform admin.';
  end if;
  if not exists (
    select 1 from public.estate_members
    where id = p_member_id and estate_id = v_estate_id and role = 'resident' and status = 'active'
  ) then raise exception 'Resident not found'; end if;
  select count(distinct member_id)::int into v_used from public.vehicle_stickers
  where estate_id = v_estate_id and status = 'active';
  if v_used >= v_quota and not exists (
    select 1 from public.vehicle_stickers where estate_id = v_estate_id and member_id = p_member_id and status = 'active'
  ) then raise exception 'Resident sticker quota reached (%).', v_quota; end if;
  v_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
  for v_attempt in 1..8 loop
    begin
      insert into public.vehicle_stickers (estate_id, member_id, vehicle_plate, sticker_code, issued_by)
      values (v_estate_id, p_member_id, v_plate, v_code, public.current_member_id())
      on conflict (estate_id, member_id) do update set
        vehicle_plate = excluded.vehicle_plate, sticker_code = excluded.sticker_code,
        status = 'active', issued_by = excluded.issued_by, created_at = now()
      returning id, sticker_code into v_id, v_code;
      exit;
    exception when unique_violation then
      v_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
    end;
  end loop;
  return jsonb_build_object('id', v_id, 'sticker_code', v_code, 'vehicle_plate', v_plate, 'member_id', p_member_id);
end;
$$;

create or replace function public.manager_revoke_vehicle_sticker(p_sticker_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if public.current_member_role() <> 'manager' then raise exception 'Manager access required'; end if;
  update public.vehicle_stickers set status = 'revoked'
  where id = p_sticker_id and estate_id = public.current_estate_id();
end;
$$;

create or replace function public.verify_visitor_code(p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_visitor public.visitors%rowtype; v_other public.visitors%rowtype; v_sticker public.vehicle_stickers%rowtype;
  v_member_id uuid; v_estate_id uuid; v_estate_name text; v_other_estate_name text;
  v_direction entry_direction; v_next_status visitor_status; v_entry_id uuid; v_normalized text;
  v_resident_name text; v_unit text;
begin
  v_normalized := upper(trim(p_code));
  if v_normalized is null or length(v_normalized) < 4 then
    return jsonb_build_object('status', 'denied', 'message', 'Enter a valid 6-character visitor code.');
  end if;
  v_member_id := public.current_member_id();
  if v_member_id is null then return jsonb_build_object('status', 'denied', 'message', 'Not authenticated.'); end if;
  if public.current_member_role() not in ('guard', 'manager') then
    return jsonb_build_object('status', 'denied', 'message', 'Only security staff can verify codes.');
  end if;
  v_estate_id := public.current_estate_id();
  select name into v_estate_name from public.estates where id = v_estate_id;
  select * into v_visitor from public.visitors v where v.estate_id = v_estate_id and upper(v.code) = v_normalized;
  if not found then
    select * into v_sticker from public.vehicle_stickers vs
    where vs.estate_id = v_estate_id and upper(vs.sticker_code) = v_normalized and vs.status = 'active';
    if found then
      select p.full_name, em.unit_label into v_resident_name, v_unit
      from public.estate_members em left join public.profiles p on p.id = em.user_id where em.id = v_sticker.member_id;
      insert into public.entry_logs (estate_id, visitor_id, who, entry_type, unit_label, direction, code, verified_by)
      values (v_estate_id, null, coalesce(v_resident_name, 'Resident') || ' · ' || v_sticker.vehicle_plate,
        'resident', v_unit, 'in', v_sticker.sticker_code, v_member_id) returning id into v_entry_id;
      return jsonb_build_object('status', 'ok', 'message', 'Vehicle sticker verified.',
        'visitor', jsonb_build_object('name', coalesce(v_resident_name, 'Resident'), 'code', v_sticker.sticker_code,
          'status', 'arrived', 'host_unit', v_unit, 'vehicle', v_sticker.vehicle_plate, 'kind', 'vehicle_sticker'));
    end if;
    select v.* into v_other from public.visitors v where upper(v.code) = v_normalized order by v.created_at desc limit 1;
    if found then
      select name into v_other_estate_name from public.estates where id = v_other.estate_id;
      return jsonb_build_object('status', 'denied', 'message',
        format('Code belongs to "%s", not "%s".', coalesce(v_other_estate_name, 'another estate'), coalesce(v_estate_name, 'your estate')));
    end if;
    return jsonb_build_object('status', 'denied', 'message', 'Invalid or unknown code.');
  end if;
  if v_visitor.status = 'exited' then return jsonb_build_object('status', 'denied', 'message', 'Code already used.'); end if;
  if now() < v_visitor.valid_from then return jsonb_build_object('status', 'denied', 'message', 'Invite not yet valid.'); end if;
  if now() > v_visitor.valid_to then return jsonb_build_object('status', 'denied', 'message', 'Invite expired.'); end if;
  if v_visitor.status = 'pending' then v_direction := 'in'; v_next_status := 'arrived'; else v_direction := 'out'; v_next_status := 'exited'; end if;
  update public.visitors set status = v_next_status where id = v_visitor.id;
  insert into public.entry_logs (estate_id, visitor_id, who, entry_type, unit_label, direction, code, verified_by)
  select v_visitor.estate_id, v_visitor.id, v_visitor.name, 'visitor', em.unit_label, v_direction, v_visitor.code, v_member_id
  from public.estate_members em where em.id = v_visitor.host_member_id returning id into v_entry_id;
  return jsonb_build_object('status', 'ok',
    'message', case when v_direction = 'in' then 'Entry approved.' else 'Exit logged.' end,
    'visitor', jsonb_build_object('id', v_visitor.id, 'name', v_visitor.name, 'code', v_visitor.code,
      'status', v_next_status, 'host_unit', (select unit_label from public.estate_members where id = v_visitor.host_member_id),
      'vehicle', v_visitor.vehicle, 'kind', 'visitor'));
end;
$$;

grant execute on function public.platform_set_vehicle_sticker_policy(uuid, boolean, int) to authenticated;
grant execute on function public.vehicle_sticker_summary() to authenticated;
grant execute on function public.manager_issue_vehicle_sticker(uuid, text) to authenticated;
grant execute on function public.manager_revoke_vehicle_sticker(uuid) to authenticated;
