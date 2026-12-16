-- Validate and cast the text API value before writing the complaint status enum.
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
  if p_status is null or p_status not in ('open', 'in_progress', 'resolved') then
    raise exception 'Invalid status';
  end if;

  if not public.can_handle_complaint(p_complaint_id) then
    raise exception 'Not authorized to update this complaint';
  end if;

  update public.complaints
  set
    status = p_status::public.complaint_status,
    resolved_at = case when p_status = 'resolved' then now() else null end
  where id = p_complaint_id
    and estate_id = public.current_estate_id();
end;
$$;
