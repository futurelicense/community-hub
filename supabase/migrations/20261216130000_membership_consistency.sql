-- One deterministic membership for UI routing, RPCs, and row-level policies.
create or replace function public.current_member_id()
returns uuid language sql stable security definer set search_path = public as $$
  select em.id
  from public.estate_members em
  join public.estates e on e.id = em.estate_id
  where em.user_id = auth.uid() and em.status = 'active'
    and (e.status::text = 'active' or (e.status::text = 'pending' and em.role = 'manager'))
  order by em.created_at desc nulls last, em.id desc
  limit 1;
$$;

create or replace function public.current_estate_id()
returns uuid language sql stable security definer set search_path = public as $$
  select estate_id from public.estate_members where id = public.current_member_id();
$$;

create or replace function public.current_member_role()
returns member_role language sql stable security definer set search_path = public as $$
  select role from public.estate_members where id = public.current_member_id();
$$;
