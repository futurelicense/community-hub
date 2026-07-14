-- Manager-initiated resident unsuspend (manual override)

create or replace function public.manager_unsuspend_resident(p_member_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.current_member_role() != 'manager' then
    raise exception 'Manager access required';
  end if;

  if not exists (
    select 1 from public.estate_members
    where id = p_member_id
      and estate_id = public.current_estate_id()
      and role = 'resident'
  ) then
    raise exception 'Resident not found in your estate';
  end if;

  -- Grant 30-day manual service extension regardless of levy status
  update public.estate_members
    set service_active_until = now() + interval '30 days'
    where id = p_member_id;
end;
$$;

grant execute on function public.manager_unsuspend_resident(uuid) to authenticated;
