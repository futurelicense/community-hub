\set ON_ERROR_STOP on
begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('d1000000-0000-4000-8000-000000000001','gate-resident@example.com',now()),
 ('d1000000-0000-4000-8000-000000000002','gate-guard@example.com',now());
insert into public.estates(id,name,slug) values ('d2000000-0000-4000-8000-000000000001','Gate test','gate-test');
insert into public.estate_members(id,estate_id,user_id,role,unit_label) values
 ('d3000000-0000-4000-8000-000000000001','d2000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001','resident','A1'),
 ('d3000000-0000-4000-8000-000000000002','d2000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000002','guard','Gate');
insert into public.complaints(id,estate_id,member_id,title,description,category) values
 ('d4000000-0000-4000-8000-000000000001','d2000000-0000-4000-8000-000000000001','d3000000-0000-4000-8000-000000000001','Test complaint','Review lifecycle','general');
update public.estate_members set role='manager' where id='d3000000-0000-4000-8000-000000000002';
set local role authenticated;
select set_config('request.jwt.claim.sub','d1000000-0000-4000-8000-000000000002',true);
do $$ begin
 perform public.update_complaint_status('d4000000-0000-4000-8000-000000000001','in_progress');
 if (select status from public.complaints where id='d4000000-0000-4000-8000-000000000001') <> 'in_progress' then raise exception 'Progress not saved'; end if;
 perform public.update_complaint_status('d4000000-0000-4000-8000-000000000001','resolved');
 if not exists(select 1 from public.complaints where id='d4000000-0000-4000-8000-000000000001' and status='resolved' and resolved_at is not null) then raise exception 'Resolution not saved'; end if;
 perform public.update_complaint_status('d4000000-0000-4000-8000-000000000001','open');
 if exists(select 1 from public.complaints where id='d4000000-0000-4000-8000-000000000001' and resolved_at is not null) then raise exception 'Reopening retained resolution timestamp'; end if;
 begin
  perform public.update_complaint_status('d4000000-0000-4000-8000-000000000001','invalid');
  raise exception 'FAIL: invalid status accepted';
 exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;
end $$;
select set_config('request.jwt.claim.sub','d1000000-0000-4000-8000-000000000001',true);
do $$ begin
 begin
  perform public.update_complaint_status('d4000000-0000-4000-8000-000000000001','resolved');
  raise exception 'FAIL: resident can resolve own unassigned complaint';
 exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;
end $$;
rollback;
\echo Complaint lifecycle PASS
