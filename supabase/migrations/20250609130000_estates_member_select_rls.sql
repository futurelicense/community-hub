-- Let members read their estate row when joining estate_members (fixes null estates(*) on SSR)

drop policy if exists "estates_select_member" on public.estates;

create policy "estates_select_member" on public.estates for select
  using (
    id in (
      select em.estate_id
      from public.estate_members em
      where em.user_id = auth.uid()
        and em.status = 'active'
    )
  );
