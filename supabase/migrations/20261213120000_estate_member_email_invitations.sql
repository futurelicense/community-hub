begin;
create table public.estate_member_invitations (
 id uuid primary key default gen_random_uuid(),
 estate_id uuid not null references public.estates(id) on delete cascade,
 email text not null check (email = lower(trim(email)) and length(email) <= 254),
 role public.member_role not null check (role in ('resident','guard')),
 unit_label text not null default '—',
 status text not null default 'pending' check (status in ('pending','accepted','cancelled')),
 created_by uuid references public.profiles(id) on delete set null,
 accepted_by uuid references public.profiles(id) on delete set null,
 created_at timestamptz not null default now(),
 accepted_at timestamptz,
 unique (estate_id,email)
);
create index estate_member_invitations_pending_email on public.estate_member_invitations(email) where status='pending';
alter table public.estate_member_invitations enable row level security;
revoke all on public.estate_member_invitations from public,anon,authenticated;
grant select on public.estate_member_invitations to authenticated;
grant all on public.estate_member_invitations to service_role;
create policy member_invitations_select_admin on public.estate_member_invitations for select to authenticated using (public.is_platform_admin());

create or replace function public.platform_add_member(p_estate_id uuid,p_email text,p_role public.member_role,p_unit_label text default '—')
returns jsonb language plpgsql security definer set search_path=public as $$
declare
 v_email text := lower(trim(p_email));
 v_unit text := coalesce(nullif(trim(p_unit_label),''),'—');
 v_user_id uuid;
 v_member_id uuid;
 v_invite_id uuid;
begin
 if not coalesce(public.is_platform_admin(),false) then raise exception 'Platform admin access required'; end if;
 if p_role is null or p_role not in ('resident','guard') then raise exception 'Use appoint manager for managers'; end if;
 if v_email is null or length(v_email)>254 or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then raise exception 'Enter a valid email address'; end if;
 if not exists(select 1 from public.estates where id=p_estate_id) then raise exception 'Estate not found'; end if;
 select id into v_user_id from auth.users where lower(email)=v_email;
 if v_user_id is null then
  insert into public.estate_member_invitations(estate_id,email,role,unit_label,created_by)
  values(p_estate_id,v_email,p_role,v_unit,auth.uid())
  on conflict(estate_id,email) do update set role=excluded.role,unit_label=excluded.unit_label,status='pending',created_by=excluded.created_by,accepted_by=null,accepted_at=null
  returning id into v_invite_id;
  return jsonb_build_object('invited',true,'invitation_id',v_invite_id,'email',v_email,'role',p_role);
 end if;
 if exists(select 1 from public.estate_members where estate_id=p_estate_id and user_id=v_user_id) then raise exception 'User is already a member of this estate'; end if;
 insert into public.estate_members(estate_id,user_id,role,unit_label,household,status)
 values(p_estate_id,v_user_id,p_role,v_unit,'{}','active') returning id into v_member_id;
 insert into public.wallet_accounts(estate_id,member_id,balance) values(p_estate_id,v_member_id,0);
 update public.estate_member_invitations set status='accepted',accepted_by=v_user_id,accepted_at=now() where estate_id=p_estate_id and email=v_email and status='pending';
 return jsonb_build_object('invited',false,'member_id',v_member_id,'user_id',v_user_id,'role',p_role);
end;
$$;
revoke all on function public.platform_add_member(uuid,text,public.member_role,text) from public,anon;
grant execute on function public.platform_add_member(uuid,text,public.member_role,text) to authenticated;

create function public.claim_estate_invitations()
returns integer language plpgsql security definer set search_path=public as $$
declare
 v_email text;
 v_member uuid;
 v_count integer := 0;
 invitation record;
begin
 if auth.uid() is null then raise exception 'Not authenticated'; end if;
 select lower(email) into v_email from auth.users where id=auth.uid() and email_confirmed_at is not null;
 if v_email is null then return 0; end if;
 for invitation in select * from public.estate_member_invitations where email=v_email and status='pending' order by id for update
 loop
  insert into public.estate_members(estate_id,user_id,role,unit_label,household,status)
  values(invitation.estate_id,auth.uid(),invitation.role,invitation.unit_label,'{}','active')
  on conflict(estate_id,user_id) do nothing returning id into v_member;
  if v_member is null then
   select id into v_member from public.estate_members where estate_id=invitation.estate_id and user_id=auth.uid();
  end if;
  insert into public.wallet_accounts(estate_id,member_id,balance) values(invitation.estate_id,v_member,0) on conflict(member_id) do nothing;
  update public.estate_member_invitations set status='accepted',accepted_by=auth.uid(),accepted_at=now() where id=invitation.id;
  v_count := v_count+1;
 end loop;
 return v_count;
end;
$$;
revoke all on function public.claim_estate_invitations() from public,anon;
grant execute on function public.claim_estate_invitations() to authenticated;

create function public.platform_cancel_member_invitation(p_invitation_id uuid)
returns void language plpgsql security definer set search_path=public as $$
begin
 if not coalesce(public.is_platform_admin(),false) then raise exception 'Platform admin access required'; end if;
 update public.estate_member_invitations set status='cancelled' where id=p_invitation_id and status='pending';
 if not found then raise exception 'Pending invitation not found'; end if;
end;
$$;
revoke all on function public.platform_cancel_member_invitation(uuid) from public,anon;
grant execute on function public.platform_cancel_member_invitation(uuid) to authenticated;

create or replace function public.platform_bulk_add_members(p_estate_id uuid,p_rows jsonb)
returns jsonb language plpgsql security definer set search_path=public as $$
declare
 v_row jsonb;
 v_result jsonb;
 v_added integer := 0;
 v_invited integer := 0;
 v_skipped integer := 0;
 v_errors jsonb := '[]';
begin
 if not coalesce(public.is_platform_admin(),false) then raise exception 'Platform admin access required'; end if;
 if not exists(select 1 from public.estates where id=p_estate_id) then raise exception 'Estate not found'; end if;
 for v_row in select * from jsonb_array_elements(coalesce(p_rows,'[]'))
 loop
  begin
   v_result := public.platform_add_member(p_estate_id,v_row->>'email',coalesce((v_row->>'role')::public.member_role,'resident'),v_row->>'unit_label');
   if (v_result->>'invited')::boolean then v_invited := v_invited+1; else v_added := v_added+1; end if;
  exception when others then
   v_skipped := v_skipped+1;
   v_errors := v_errors || jsonb_build_array(jsonb_build_object('email',v_row->>'email','error',sqlerrm));
  end;
 end loop;
 perform public.platform_write_audit('members.bulk_add','estate',p_estate_id,p_estate_id,jsonb_build_object('added',v_added,'invited',v_invited,'skipped',v_skipped));
 return jsonb_build_object('added',v_added,'invited',v_invited,'skipped',v_skipped,'errors',v_errors);
end;
$$;
revoke all on function public.platform_bulk_add_members(uuid,jsonb) from public,anon;
grant execute on function public.platform_bulk_add_members(uuid,jsonb) to authenticated;
commit;
