-- Fix: gen_random_bytes requires pgcrypto; use gen_random_uuid() for sticker codes

create extension if not exists pgcrypto;

create or replace function public.manager_issue_vehicle_sticker(p_member_id uuid, p_vehicle_plate text)
returns jsonb
language plpgsql security definer set search_path = public as $$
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
