\set ON_ERROR_STOP on
\o /dev/null
-- End-to-end review fixes: privacy, notifications, panic alerts, service suspension, gate,
-- orders, visitor passes, governance roles, complaints, locations, ledger kinds.
begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('c1000000-0000-4000-8000-000000000001','ph-manager@example.com',now()),
 ('c1000000-0000-4000-8000-000000000002','ph-resident-a@example.com',now()),
 ('c1000000-0000-4000-8000-000000000003','ph-resident-b@example.com',now()),
 ('c1000000-0000-4000-8000-000000000004','ph-guard@example.com',now()),
 ('c1000000-0000-4000-8000-000000000005','ph-secretary@example.com',now()),
 ('c1000000-0000-4000-8000-000000000006','ph-admin@example.com',now());
update public.profiles set phone='+2348000000002' where id='c1000000-0000-4000-8000-000000000002';
update public.profiles set is_platform_admin=true where id='c1000000-0000-4000-8000-000000000006';
insert into public.estates(id,name,slug,vehicle_stickers_enabled,vehicle_sticker_resident_quota)
 values ('c2000000-0000-4000-8000-000000000001','Hardening','ph-estate',true,10),
        ('c2000000-0000-4000-8000-000000000002','Elsewhere','ph-elsewhere',true,10);
insert into public.estate_members(id,estate_id,user_id,role,unit_label,household) values
 ('c3000000-0000-4000-8000-000000000001','c2000000-0000-4000-8000-000000000001','c1000000-0000-4000-8000-000000000001','manager','Office','{}'),
 ('c3000000-0000-4000-8000-000000000002','c2000000-0000-4000-8000-000000000001','c1000000-0000-4000-8000-000000000002','resident','A1','{"staff":[{"name":"Private Driver"}]}'),
 ('c3000000-0000-4000-8000-000000000003','c2000000-0000-4000-8000-000000000001','c1000000-0000-4000-8000-000000000003','resident','B2','{}'),
 ('c3000000-0000-4000-8000-000000000004','c2000000-0000-4000-8000-000000000001','c1000000-0000-4000-8000-000000000004','guard','Gate','{}'),
 ('c3000000-0000-4000-8000-000000000005','c2000000-0000-4000-8000-000000000001','c1000000-0000-4000-8000-000000000005','resident','C3','{}');
insert into public.wallet_accounts(estate_id,member_id,balance)
 select estate_id,id,0 from public.estate_members where estate_id='c2000000-0000-4000-8000-000000000001';
insert into public.governance_roles(id,estate_id,title,role_key,can_manage_meetings,can_manage_roles)
 values ('c4000000-0000-4000-8000-000000000001','c2000000-0000-4000-8000-000000000001','Secretary','secretary',true,false);
insert into public.governance_assignments(governance_role_id,member_id,active)
 values ('c4000000-0000-4000-8000-000000000001','c3000000-0000-4000-8000-000000000005',true);
insert into public.vendors(id,name) values ('c5000000-0000-4000-8000-000000000001','Shop');
insert into public.products(id,vendor_id,name,price,category) values ('c5000000-0000-4000-8000-000000000002','c5000000-0000-4000-8000-000000000001','Bread',1000,'food');
insert into public.artisans(id,name,category,rate_from) values ('c5000000-0000-4000-8000-000000000003','Plumber','plumbing',5000);
insert into public.vehicle_stickers(estate_id,member_id,vehicle_plate,sticker_code)
 values ('c2000000-0000-4000-8000-000000000001','c3000000-0000-4000-8000-000000000002','ABC-123','STK123');
create temp table ph(k text primary key, val text);
grant all on ph to authenticated;
set local role authenticated;

-- Resident A creates a pass (11) and reports panic (3).
select set_config('request.jwt.claim.sub','c1000000-0000-4000-8000-000000000002',true);
do $$ declare v jsonb; begin
 v := public.create_visitor_pass('Guest One','+2348011111111',null,now(),now()+interval '4 hours');
 if (v->>'code') !~ '^[A-HJKMNP-Z2-9]{6}$' or (v->>'exit_code') !~ '^[A-HJKMNP-Z2-9]{6}$' then raise exception 'FAIL: weak codes %', v; end if;
 insert into ph values ('pass_code', v->>'code'), ('exit_code', v->>'exit_code');
 begin
  perform public.create_visitor_pass('Forever','+234',null,now(),now()+interval '30 days');
  raise exception 'FAIL: 30-day pass accepted';
 exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;
 begin
  insert into public.visitors(estate_id,host_member_id,name,phone,code,valid_from,valid_to,status)
  values ('c2000000-0000-4000-8000-000000000001','c3000000-0000-4000-8000-000000000002','X','1','AAAAAA',now(),now()+interval '1 year','arrived');
  raise exception 'FAIL: direct visitor insert';
 exception when insufficient_privilege then null; end;
 perform public.report_security_incident('panic','Help','Intruder at back gate','Block A',6.45,3.39);
 begin
  perform public.notify_estate_member('c3000000-0000-4000-8000-000000000003','c2000000-0000-4000-8000-000000000001','complaint_routed','Pay here','x','https://evil.example',null);
  raise exception 'FAIL: notification spoofing';
 exception when insufficient_privilege then null; end;
 if has_function_privilege('authenticated','public.notify_meeting_scheduled(uuid)','execute')
    or has_function_privilege('authenticated','public.process_meeting_reminders()','execute')
    or has_function_privilege('authenticated','public.ensure_discussion_channels_for_estate(uuid)','execute') then
  raise exception 'FAIL: internal notification functions callable';
 end if;
 if (select (public.get_my_profile()->>'phone')) <> '+2348000000002' then raise exception 'FAIL: own phone unavailable'; end if;
 perform public.create_complaint_routed('Noise','Loud generator at night','noise');
 -- (10) Orders only through the RPC; updates now sync.
 begin
  insert into public.orders(estate_id,member_id,total,status) values ('c2000000-0000-4000-8000-000000000001','c3000000-0000-4000-8000-000000000002',1,'completed');
  raise exception 'FAIL: direct order insert';
 exception when insufficient_privilege then null; end;
 perform public.record_external_order('oya_eat','EXT-1','Lunch',4500,'pending','{}');
 perform public.record_external_order('oya_eat','EXT-1','Lunch',4500,'delivered','{}');
 if (select status from public.orders where external_order_id='EXT-1') <> 'completed' or (select count(*) from public.orders) <> 1 then
  raise exception 'FAIL: external order status did not sync';
 end if;
 begin
  perform public.record_external_order('marketplace','EXT-2','Fake',1,'paid','{}');
  raise exception 'FAIL: internal source accepted';
 exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;
 begin
  insert into public.member_location_latest(member_id,estate_id,latitude,longitude) values ('c3000000-0000-4000-8000-000000000002','c2000000-0000-4000-8000-000000000002',0,0);
  raise exception 'FAIL: direct location write';
 exception when insufficient_privilege then null; end;
 perform public.record_member_location(6.45,3.39,10);
end $$;

-- Resident B: cannot see A's pass, incident, complaint, household or phone (1, 4, 7, minor).
select set_config('request.jwt.claim.sub','c1000000-0000-4000-8000-000000000003',true);
do $$ begin
 if exists (select 1 from public.visitors) then raise exception 'FAIL: resident sees another household''s visitors'; end if;
 if exists (select 1 from public.security_incidents) then raise exception 'FAIL: resident sees other incidents'; end if;
 if exists (select 1 from public.complaints) then raise exception 'FAIL: resident sees other complaints'; end if;
 if (select count(*) from public.estate_members) < 4 then raise exception 'FAIL: member list no longer readable'; end if;
 if (select count(*) from public.profiles where full_name is not null) < 2 then raise exception 'FAIL: peer names no longer readable'; end if;
 begin
  perform household from public.estate_members limit 1;
  raise exception 'FAIL: household readable';
 exception when insufficient_privilege then null; end;
 begin
  perform phone from public.profiles limit 1;
  raise exception 'FAIL: phone readable';
 exception when insufficient_privilege then null; end;
 begin
  update public.estate_notifications set title='changed';
  raise exception 'FAIL: notification title editable';
 exception when insufficient_privilege then null; end;
end $$;

-- Guard: sees the pass and incident, got the panic alert, cannot see locations (3, 4, 8).
select set_config('request.jwt.claim.sub','c1000000-0000-4000-8000-000000000004',true);
do $$ declare v jsonb; begin
 if (select count(*) from public.visitors) <> 1 then raise exception 'FAIL: guard cannot see passes'; end if;
 if (select count(*) from public.security_incidents) <> 1 then raise exception 'FAIL: guard cannot see incident'; end if;
 if not exists (select 1 from public.estate_notifications where kind='security_alert' and title like 'PANIC ALERT%' and link='/app/security') then
  raise exception 'FAIL: guard not alerted';
 end if;
 if exists (select 1 from public.member_location_latest) then raise exception 'FAIL: guard sees resident locations'; end if;
 update public.estate_notifications set read_at = now();
 -- (16) Other estates' codes are not revealed.
 v := public.verify_visitor_code('ZZZZZZ');
 if v->>'message' <> 'Invalid or unknown code.' then raise exception 'FAIL: unknown code message %', v; end if;
 -- Sticker alternates in/out.
 v := public.verify_visitor_code('STK123');
 if v->'visitor'->>'direction' <> 'in' then raise exception 'FAIL: sticker first scan %', v; end if;
 v := public.verify_visitor_code('stk123');
 if v->'visitor'->>'direction' <> 'out' then raise exception 'FAIL: sticker second scan %', v; end if;
end $$;

-- Manager: alerted, sees complaint and locations.
select set_config('request.jwt.claim.sub','c1000000-0000-4000-8000-000000000001',true);
do $$ begin
 if not exists (select 1 from public.estate_notifications where kind='security_alert' and link='/app/manager/operations') then
  raise exception 'FAIL: manager not alerted';
 end if;
 if (select count(*) from public.complaints) <> 1 then raise exception 'FAIL: manager cannot see complaint'; end if;
 if (select count(*) from public.member_location_latest) <> 1 then raise exception 'FAIL: manager cannot see locations'; end if;
 begin
  update public.complaints set title='edited';
  raise exception 'FAIL: direct complaint edit';
 exception when insufficient_privilege then null; end;
end $$;

-- (12) Secretary (meetings only) can schedule meetings but not create roles.
select set_config('request.jwt.claim.sub','c1000000-0000-4000-8000-000000000005',true);
do $$ begin
 insert into public.estate_meetings(estate_id,title,scheduled_at) values ('c2000000-0000-4000-8000-000000000001','AGM',now()+interval '7 days');
 begin
  insert into public.governance_roles(estate_id,title,role_key,can_manage_roles) values ('c2000000-0000-4000-8000-000000000001','Boss','boss',true);
  raise exception 'FAIL: meetings-only role created a role';
 exception when insufficient_privilege then null; end;
 begin
  insert into public.governance_assignments(governance_role_id,member_id) values ('c4000000-0000-4000-8000-000000000001','c3000000-0000-4000-8000-000000000003');
  raise exception 'FAIL: meetings-only role assigned a role';
 exception when insufficient_privilege then null; end;
end $$;

-- (5, 6) Suspend resident A's levy service, then the governance module.
reset role;
update public.estate_members set service_active_until = now() - interval '1 day' where id='c3000000-0000-4000-8000-000000000002';
insert into public.discussion_channels(estate_id,name,post_policy) values ('c2000000-0000-4000-8000-000000000001','General','all_members');
set local role authenticated;
select set_config('request.jwt.claim.sub','c1000000-0000-4000-8000-000000000002',true);
do $$ begin
 begin
  perform public.create_visitor_pass('Late Guest','+234',null,now(),now()+interval '1 hour');
  raise exception 'FAIL: suspended resident created a pass';
 exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;
 begin
  insert into public.artisan_bookings(estate_id,member_id,artisan_id,scheduled_for) values ('c2000000-0000-4000-8000-000000000001','c3000000-0000-4000-8000-000000000002','c5000000-0000-4000-8000-000000000003',now()+interval '1 day');
  raise exception 'FAIL: suspended resident booked artisan';
 exception when insufficient_privilege then null; end;
 begin
  insert into public.cart_items(member_id,product_id,qty) values ('c3000000-0000-4000-8000-000000000002','c5000000-0000-4000-8000-000000000002',1);
  raise exception 'FAIL: suspended resident added to cart';
 exception when insufficient_privilege then null; end;
 begin
  insert into public.discussion_messages(channel_id,member_id,body) select id,'c3000000-0000-4000-8000-000000000002','hi' from public.discussion_channels limit 1;
  raise exception 'FAIL: suspended resident posted';
 exception when insufficient_privilege then null; end;
 -- Panic is never blocked.
 perform public.report_security_incident('panic','Help again');
end $$;
select set_config('request.jwt.claim.sub','c1000000-0000-4000-8000-000000000004',true);
do $$ declare v jsonb; begin
 v := public.verify_visitor_code((select val from ph where k='pass_code'));
 if v->>'status' <> 'denied' or v->>'message' not like '%suspended%' then raise exception 'FAIL: suspended host''s guest admitted %', v; end if;
end $$;
reset role;
update public.estate_members set service_active_until = now() + interval '30 days' where id='c3000000-0000-4000-8000-000000000002';
set local role authenticated;
do $$ declare v jsonb; begin
 v := public.verify_visitor_code((select val from ph where k='pass_code'));
 if v->>'status' <> 'ok' then raise exception 'FAIL: valid guest denied %', v; end if;
end $$;
reset role;
update public.estate_members set status='suspended' where id='c3000000-0000-4000-8000-000000000002';
set local role authenticated;
do $$ declare v jsonb; begin
 v := public.verify_visitor_code('STK123');
 if v->>'status' <> 'denied' then raise exception 'FAIL: suspended resident''s sticker admitted'; end if;
 -- The guest already inside can still leave.
 v := public.verify_visitor_code((select val from ph where k='exit_code'));
 if v->>'status' <> 'ok' or v->'visitor'->>'direction' <> 'out' then raise exception 'FAIL: guest trapped inside %', v; end if;
end $$;

reset role;
update public.estates set modules = coalesce(modules,'{}') || '{"governance":false}' where id='c2000000-0000-4000-8000-000000000001';
set local role authenticated;
select set_config('request.jwt.claim.sub','c1000000-0000-4000-8000-000000000003',true);
do $$ begin
 if exists (select 1 from public.estate_meetings) then raise exception 'FAIL: governance data visible with module off'; end if;
end $$;

-- Minor: admin wallet debit is labelled as an adjustment.
select set_config('request.jwt.claim.sub','c1000000-0000-4000-8000-000000000006',true);
do $$ begin
 perform public.platform_wallet_adjust('c3000000-0000-4000-8000-000000000003',500,'Goodwill');
 perform public.platform_wallet_adjust('c3000000-0000-4000-8000-000000000003',-200,'Correction');
 if (select count(*) from public.wallet_transactions where kind='adjustment') <> 2 then raise exception 'FAIL: adjustment kind'; end if;
end $$;
rollback;
