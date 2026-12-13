\set ON_ERROR_STOP on
begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('11000000-0000-4000-8000-000000000001','invite-admin@example.com',now()),
 ('11000000-0000-4000-8000-000000000002','existing-resident@example.com',now()),
 ('11000000-0000-4000-8000-000000000003','unrelated@example.com',now());
update public.profiles set is_platform_admin=true where id='11000000-0000-4000-8000-000000000001';
insert into public.estates(id,name,slug) values ('22000000-0000-4000-8000-000000000001','Invitation test','invitation-test');
select set_config('request.jwt.claim.sub','11000000-0000-4000-8000-000000000001',true);
set local role authenticated;
do $$ declare v jsonb; begin
 v := public.platform_add_member('22000000-0000-4000-8000-000000000001',' New-Resident@Example.com ','resident','A-12');
 if not (v->>'invited')::boolean then raise exception 'FAIL: new email did not create invitation'; end if;
 perform public.platform_add_member('22000000-0000-4000-8000-000000000001','new-resident@example.com','resident','A-12');
 if (select count(*) from public.estate_member_invitations where email='new-resident@example.com') <> 1 then raise exception 'FAIL: duplicate invitations'; end if;
 v := public.platform_add_member('22000000-0000-4000-8000-000000000001','existing-resident@example.com','resident','B-2');
 if (v->>'invited')::boolean then raise exception 'FAIL: existing user not added'; end if;
 if not exists(select 1 from public.wallet_accounts where member_id=(v->>'member_id')::uuid and balance=0) then raise exception 'FAIL: initial wallet balance is not zero'; end if;
 v := public.platform_bulk_add_members('22000000-0000-4000-8000-000000000001','[{"email":"bulk-new@example.com","role":"guard"},{"email":"invalid"},{"email":"existing-resident@example.com"}]');
 if (v->>'invited')::int <> 1 or (v->>'skipped')::int <> 2 then raise exception 'FAIL: bulk invitation accounting'; end if;
end $$;
select set_config('request.jwt.claim.sub','11000000-0000-4000-8000-000000000003',true);
do $$ begin
 if public.claim_estate_invitations() <> 0 then raise exception 'FAIL: unrelated email claimed invitation'; end if;
 if exists(select 1 from public.estate_member_invitations) then raise exception 'FAIL: invitations exposed to non-admin'; end if;
 begin
  perform public.platform_add_member('22000000-0000-4000-8000-000000000001','another@example.com','resident','C');
  raise exception 'FAIL: non-admin added user';
 exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;
 if has_function_privilege('anon','public.claim_estate_invitations()','execute') then raise exception 'FAIL: anonymous claim allowed'; end if;
end $$;
reset role;
insert into auth.users(id,email) values ('11000000-0000-4000-8000-000000000004','new-resident@example.com');
select set_config('request.jwt.claim.sub','11000000-0000-4000-8000-000000000004',true);
set local role authenticated;
do $$ begin
 if public.claim_estate_invitations() <> 0 then raise exception 'FAIL: unverified email accepted'; end if;
end $$;
reset role;
update auth.users set email_confirmed_at=now() where id='11000000-0000-4000-8000-000000000004';
set local role authenticated;
do $$ begin
 if public.claim_estate_invitations() <> 1 then raise exception 'FAIL: verified invitation was not claimed'; end if;
 if public.claim_estate_invitations() <> 0 then raise exception 'FAIL: duplicate acceptance'; end if;
 if not exists(select 1 from public.estate_members where user_id=auth.uid() and unit_label='A-12' and role='resident') then raise exception 'FAIL: membership incorrect'; end if;
 if not exists(select 1 from public.wallet_accounts where member_id=public.current_member_id() and balance=0) then raise exception 'FAIL: claimed wallet incorrect'; end if;
end $$;
select set_config('request.jwt.claim.sub','11000000-0000-4000-8000-000000000001',true);
do $$ declare v_id uuid; begin
 select id into v_id from public.estate_member_invitations where email='bulk-new@example.com';
 perform public.platform_cancel_member_invitation(v_id);
end $$;
reset role;
insert into auth.users(id,email,email_confirmed_at) values ('11000000-0000-4000-8000-000000000005','bulk-new@example.com',now());
select set_config('request.jwt.claim.sub','11000000-0000-4000-8000-000000000005',true);
set local role authenticated;
do $$ begin
 if public.claim_estate_invitations() <> 0 then raise exception 'FAIL: cancelled invitation claimed'; end if;
end $$;
reset role;
rollback;
