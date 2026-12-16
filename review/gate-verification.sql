\set ON_ERROR_STOP on
begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('d1000000-0000-4000-8000-000000000001','gate-resident@example.com',now()),
 ('d1000000-0000-4000-8000-000000000002','gate-guard@example.com',now());
insert into public.estates(id,name,slug) values ('d2000000-0000-4000-8000-000000000001','Gate test','gate-test');
insert into public.estate_members(id,estate_id,user_id,role,unit_label) values
 ('d3000000-0000-4000-8000-000000000001','d2000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001','resident','A1'),
 ('d3000000-0000-4000-8000-000000000002','d2000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000002','guard','Gate');
insert into public.visitors(estate_id,host_member_id,name,phone,code,exit_code,valid_from,valid_to,status) values
 ('d2000000-0000-4000-8000-000000000001','d3000000-0000-4000-8000-000000000001','Legacy Guest','1','A01IO9','B10OI8',now()-interval '1 minute',now()+interval '1 hour','pending');
set local role authenticated;
select set_config('request.jwt.claim.sub','d1000000-0000-4000-8000-000000000002',true);
do $$ declare r jsonb; begin
 r := public.verify_visitor_code('B10OI8');
 if r->>'status' <> 'denied' then raise exception 'Exit before entry allowed'; end if;
 r := public.verify_visitor_code(' a0-1 io9 ');
 if r->>'status' <> 'ok' or r->'visitor'->>'status' <> 'arrived' then raise exception 'Legacy entry failed: %',r; end if;
 r := public.verify_visitor_code('A01IO9');
 if r->>'status' <> 'denied' then raise exception 'Duplicate entry allowed'; end if;
 r := public.verify_visitor_code('B10OI8');
 if r->>'status' <> 'ok' or r->'visitor'->>'status' <> 'exited' then raise exception 'Legacy exit failed: %',r; end if;
 r := public.verify_visitor_code('B10OI8');
 if r->>'status' <> 'denied' then raise exception 'Duplicate exit allowed'; end if;
 if (select count(*) from public.entry_logs where code in ('A01IO9','B10OI8')) <> 2 then raise exception 'Unexpected log count'; end if;
 if public.verify_visitor_code('ENTRY-PREVIEW')->>'status' <> 'denied' then raise exception 'Invalid code allowed'; end if;
end $$;
rollback;
\echo Gate verification PASS
