\set ON_ERROR_STOP on
begin;
insert into auth.users(id,email,email_confirmed_at) values ('e1000000-0000-4000-8000-000000000001','membership-review@example.com',now());
insert into public.estates(id,name,slug,status) values
 ('e2000000-0000-4000-8000-000000000001','First','membership-first','active'),
 ('e2000000-0000-4000-8000-000000000002','Second','membership-second','active'),
 ('e2000000-0000-4000-8000-000000000003','Pending','membership-pending','pending');
insert into public.estate_members(id,estate_id,user_id,role,created_at) values
 ('e3000000-0000-4000-8000-000000000001','e2000000-0000-4000-8000-000000000001','e1000000-0000-4000-8000-000000000001','resident','2026-01-01'),
 ('e3000000-0000-4000-8000-000000000002','e2000000-0000-4000-8000-000000000002','e1000000-0000-4000-8000-000000000001','guard','2026-01-01'),
 ('e3000000-0000-4000-8000-000000000003','e2000000-0000-4000-8000-000000000003','e1000000-0000-4000-8000-000000000001','resident','2026-02-01');
set local role authenticated;
select set_config('request.jwt.claim.sub','e1000000-0000-4000-8000-000000000001',true);
do $$ begin
 if public.current_member_id() <> 'e3000000-0000-4000-8000-000000000002' or public.current_estate_id() <> 'e2000000-0000-4000-8000-000000000002' or public.current_member_role() <> 'guard' then raise exception 'Membership helpers disagree or chose an unavailable estate'; end if;
end $$;
reset role;
update public.estate_members set role='manager' where id='e3000000-0000-4000-8000-000000000003';
set local role authenticated;
do $$ begin
 if public.current_member_id() <> 'e3000000-0000-4000-8000-000000000003' or public.current_member_role() <> 'manager' then raise exception 'Pending estate manager cannot set up'; end if;
end $$;
rollback;
\echo Membership consistency PASS
