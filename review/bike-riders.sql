\set ON_ERROR_STOP on
begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('e1000000-0000-4000-8000-000000000001','rider-manager@example.com',now()),
 ('e1000000-0000-4000-8000-000000000002','rider-guard@example.com',now()),
 ('e1000000-0000-4000-8000-000000000003','rider-resident@example.com',now()),
 ('e1000000-0000-4000-8000-000000000004','rider-other@example.com',now());
insert into public.estates(id,name,slug) values ('e2000000-0000-4000-8000-000000000001','Rider test','rider-test');
insert into public.estate_members(id,estate_id,user_id,role,unit_label) values
 ('e3000000-0000-4000-8000-000000000001','e2000000-0000-4000-8000-000000000001','e1000000-0000-4000-8000-000000000001','manager','Office'),
 ('e3000000-0000-4000-8000-000000000002','e2000000-0000-4000-8000-000000000001','e1000000-0000-4000-8000-000000000002','guard','Gate'),
 ('e3000000-0000-4000-8000-000000000003','e2000000-0000-4000-8000-000000000001','e1000000-0000-4000-8000-000000000003','resident','B12'),
 ('e3000000-0000-4000-8000-000000000004','e2000000-0000-4000-8000-000000000001','e1000000-0000-4000-8000-000000000004','resident','C3');
insert into public.visitors(estate_id,host_member_id,name,phone,code,exit_code,valid_from,valid_to,status) values
 ('e2000000-0000-4000-8000-000000000001','e3000000-0000-4000-8000-000000000003','Guest','1','VIS111','VIS222',now()-interval '1 minute',now()+interval '1 hour','pending');

create temp table t_ids(k text primary key, v text);
grant all on t_ids to authenticated;
set local role authenticated;

-- Manager: settings and registry
select set_config('request.jwt.claim.sub','e1000000-0000-4000-8000-000000000001',true);
do $$ declare r jsonb; begin
 perform public.manager_update_rider_settings(true, false, 20, '00:01', '00:00');
 begin
  perform public.manager_save_rider(null,'Musa Bello','08030000001','ABC123XY',null,null,null,null,null,null,false);
  raise exception 'Saved without consent';
 exception when others then if sqlerrm not like 'Confirm the rider agreed%' then raise; end if; end;
 r := public.manager_save_rider(null,'Musa Bello','08030000001','abc123xy','Red Bajaj','NIN-123','Alhaji Bello','08039999999',null,null,true);
 if r->>'tag_number' <> 'R-001' then raise exception 'Unexpected tag %', r; end if;
 insert into t_ids values ('r1', r->>'id'), ('c1', r->>'sticker_code');
 r := public.manager_save_rider(null,'Tunde Ade','08030000002','KJA555XX',null,null,null,null,null,null,true);
 if r->>'tag_number' <> 'R-002' then raise exception 'Unexpected tag %', r; end if;
 insert into t_ids values ('r2', r->>'id'), ('c2', r->>'sticker_code');
 if jsonb_array_length(public.manager_list_riders()) <> 2 then raise exception 'Manager list wrong'; end if;
 if public.manager_list_riders()->0->>'id_number' <> 'NIN-123' then raise exception 'Manager cannot see ID number'; end if;
 if public.manager_list_riders()->0->>'bike_plate' <> 'ABC123XY' then raise exception 'Plate not normalised'; end if;
end $$;

-- Resident: sees riders without ID numbers; cannot read tables or manager list
select set_config('request.jwt.claim.sub','e1000000-0000-4000-8000-000000000003',true);
do $$ declare r jsonb; begin
 r := public.list_estate_riders();
 if jsonb_array_length(r->'riders') <> 2 or (r->>'call_in_enabled')::boolean then raise exception 'Resident list wrong %', r; end if;
 if (r->'riders'->0) ? 'id_number' or (r->'riders'->0) ? 'sticker_code' or (r->'riders'->0) ? 'guarantor_phone' then
   raise exception 'Resident sees private rider fields'; end if;
 begin perform public.manager_list_riders(); raise exception 'Resident read manager list';
 exception when others then if sqlerrm <> 'Manager access required' then raise; end if; end;
 begin perform count(*) from public.estate_riders; raise exception 'Resident read rider table';
 exception when insufficient_privilege then null; end;
 begin perform public.resident_request_rider(null); raise exception 'Call-in allowed while off';
 exception when others then if sqlerrm not like 'Calling a rider%' then raise; end if; end;
 begin perform public.guard_start_escorted_rider_trip((select v::uuid from t_ids where k='r1'), 'e3000000-0000-4000-8000-000000000003');
   raise exception 'Resident started a trip';
 exception when others then if sqlerrm <> 'Security staff only' then raise; end if; end;
end $$;

-- Guard: escorted trip in and out; visitor codes still work
select set_config('request.jwt.claim.sub','e1000000-0000-4000-8000-000000000002',true);
do $$ declare r jsonb; c1 text := (select v from t_ids where k='c1'); r1 uuid := (select v::uuid from t_ids where k='r1'); begin
 r := public.verify_gate_code(lower(c1));
 if r->>'status' <> 'rider_needs_reason' or (r->>'call_in_enabled')::boolean then raise exception 'Expected needs reason: %', r; end if;
 if r->'rider' ? 'id_number' then raise exception 'Guard sees ID number'; end if;
 begin perform public.guard_ask_resident_for_rider(r1, 'e3000000-0000-4000-8000-000000000003'); raise exception 'Asked while call-in off';
 exception when others then if sqlerrm not like 'The estate only allows%' then raise; end if; end;
 begin perform public.guard_start_escorted_rider_trip(r1, 'e3000000-0000-4000-8000-000000000002'); raise exception 'Guard as resident';
 exception when others then if sqlerrm not like 'Choose an active resident%' then raise; end if; end;
 r := public.guard_start_escorted_rider_trip(r1, 'e3000000-0000-4000-8000-000000000003');
 if (r->>'minutes')::int <> 20 then raise exception 'Bad trip %', r; end if;
 begin perform public.guard_start_escorted_rider_trip(r1, 'e3000000-0000-4000-8000-000000000003'); raise exception 'Double entry';
 exception when others then if sqlerrm not like '%already inside%' then raise; end if; end;
 if jsonb_array_length(public.rider_trips_inside()) <> 1 then raise exception 'Inside list wrong'; end if;
 r := public.verify_gate_code(c1);
 if r->>'status' <> 'ok' or r->'visitor'->>'direction' <> 'out' then raise exception 'Exit failed %', r; end if;
 if jsonb_array_length(public.rider_trips_inside()) <> 0 then raise exception 'Trip not closed'; end if;
 r := public.verify_gate_code('VIS111');
 if r->>'status' <> 'ok' or r->'visitor'->>'status' <> 'arrived' then raise exception 'Visitor code broken %', r; end if;
 if public.verify_gate_code('ZZZ999')->>'status' <> 'denied' then raise exception 'Unknown code allowed'; end if;
end $$;

-- Manager turns call-in on
select set_config('request.jwt.claim.sub','e1000000-0000-4000-8000-000000000001',true);
select public.manager_update_rider_settings(true, true, 20, '00:01', '00:00');

-- Resident calls any rider from inside; the first registered rider to scan uses it
select set_config('request.jwt.claim.sub','e1000000-0000-4000-8000-000000000003',true);
do $$ declare r jsonb; begin
 if not (public.list_estate_riders()->>'call_in_enabled')::boolean then raise exception 'Call-in not shown'; end if;
 r := public.resident_request_rider(null);
 insert into t_ids values ('q1', r->>'request_id');
 if jsonb_array_length(public.my_rider_activity()->'requests') <> 1 then raise exception 'Request not listed'; end if;
end $$;
select set_config('request.jwt.claim.sub','e1000000-0000-4000-8000-000000000002',true);
do $$ declare r jsonb; begin
 r := public.verify_gate_code((select v from t_ids where k='c2'));
 if r->>'status' <> 'ok' or r->'visitor'->>'host_unit' <> 'B12' then raise exception 'Called entry failed %', r; end if;
 r := public.verify_gate_code((select v from t_ids where k='c1'));
 if r->>'status' <> 'rider_needs_reason' then raise exception 'Request used twice %', r; end if;
end $$;

-- Gate asks a resident: decline, then approve
do $$ declare r jsonb; r1 uuid := (select v::uuid from t_ids where k='r1'); begin
 r := public.guard_ask_resident_for_rider(r1, 'e3000000-0000-4000-8000-000000000004');
 insert into t_ids values ('g1', r->>'request_id');
 r := public.guard_ask_resident_for_rider(r1, 'e3000000-0000-4000-8000-000000000003');
 insert into t_ids values ('g2', r->>'request_id');
 if public.gate_rider_request_status((select v::uuid from t_ids where k='g1'))->>'status' <> 'cancelled' then
   raise exception 'Older gate question not replaced'; end if;
end $$;
select set_config('request.jwt.claim.sub','e1000000-0000-4000-8000-000000000004',true);
do $$ begin
 perform public.resident_respond_rider_request((select v::uuid from t_ids where k='g2'), true);
 raise exception 'Other resident answered';
exception when others then if sqlerrm <> 'Request not found' then raise; end if; end $$;
select set_config('request.jwt.claim.sub','e1000000-0000-4000-8000-000000000003',true);
do $$ declare r jsonb; begin
 r := public.resident_respond_rider_request((select v::uuid from t_ids where k='g2'), true);
 if r->>'status' <> 'approved' then raise exception 'Approve failed %', r; end if;
 begin perform public.resident_respond_rider_request((select v::uuid from t_ids where k='g2'), false); raise exception 'Answered twice';
 exception when others then if sqlerrm not like 'This request has already%' then raise; end if; end;
 if jsonb_array_length(public.my_rider_activity()->'trips') <> 3 then raise exception 'Trips not listed %', public.my_rider_activity(); end if;
end $$;
select set_config('request.jwt.claim.sub','e1000000-0000-4000-8000-000000000002',true);
do $$ begin
 if public.gate_rider_request_status((select v::uuid from t_ids where k='g2'))->>'status' <> 'used' then raise exception 'Guard not told'; end if;
 if jsonb_array_length(public.rider_trips_inside()) <> 2 then raise exception 'Expected two riders inside'; end if;
end $$;

-- Overstay alert fires once per trip, to guards and managers
reset role;
update public.rider_trips set due_at = now() - interval '1 minute' where rider_id = (select v::uuid from t_ids where k='r2');
set local role authenticated;
do $$ begin
 if public.flag_overdue_rider_trips() <> 1 then raise exception 'Overstay not flagged'; end if;
 if public.flag_overdue_rider_trips() <> 0 then raise exception 'Overstay flagged twice'; end if;
end $$;
reset role;
do $$ begin
 if (select count(*) from public.estate_notifications where kind = 'security_alert' and title like 'Rider R-002 has overstayed') <> 2 then
   raise exception 'Overstay alert recipients wrong'; end if;
 if (select count(*) from public.estate_notifications where member_id = 'e3000000-0000-4000-8000-000000000003' and kind = 'rider_update') < 2 then
   raise exception 'Resident not notified'; end if;
 if (select count(*) from public.entry_logs where entry_type = 'rider') <> 4 then raise exception 'Gate log wrong'; end if;
end $$;
set local role authenticated;

-- Suspending blocks entry but never traps a rider inside; reissue kills the old sticker
select set_config('request.jwt.claim.sub','e1000000-0000-4000-8000-000000000001',true);
do $$ declare old text := (select v from t_ids where k='c2'); fresh text; begin
 perform public.manager_set_rider_status((select v::uuid from t_ids where k='r2'), 'suspended', 'Rude to guards');
 if public.verify_gate_code(old)->>'status' <> 'ok' then raise exception 'Suspended rider trapped inside'; end if;
 if public.verify_gate_code(old)->>'message' not like 'This rider is suspended: Rude%' then raise exception 'Suspended rider let in'; end if;
 perform public.manager_set_rider_status((select v::uuid from t_ids where k='r2'), 'active', null);
 fresh := public.manager_reissue_rider_sticker((select v::uuid from t_ids where k='r2'));
 if public.verify_gate_code(old)->>'message' <> 'Invalid or unknown code.' then raise exception 'Old sticker still works'; end if;
 if public.verify_gate_code(fresh)->>'status' <> 'rider_needs_reason' then raise exception 'New sticker broken'; end if;
 -- Outside allowed hours
 perform public.manager_update_rider_settings(true, true, 20,
   ((now() at time zone 'Africa/Lagos') + interval '2 hours')::time, ((now() at time zone 'Africa/Lagos') + interval '3 hours')::time);
 if public.verify_gate_code(fresh)->>'message' not like 'Bikes are allowed in only between%' then raise exception 'Hours not enforced'; end if;
 -- Turning call-in off withdraws open requests
 perform public.manager_update_rider_settings(true, false, 20, '00:01', '00:00');
 perform public.manager_update_rider_settings(false, false, 20, '00:01', '00:00');
 if public.verify_gate_code(fresh)->>'message' <> 'Bike rider access is turned off for this estate.' then raise exception 'Off switch ignored'; end if;
end $$;
select set_config('request.jwt.claim.sub','e1000000-0000-4000-8000-000000000003',true);
do $$ begin
 if jsonb_array_length(public.list_estate_riders()->'riders') <> 0 then raise exception 'Riders listed while off'; end if;
end $$;

-- Anonymous visitors get nothing
reset role;
set local role anon;
do $$ begin
 perform public.verify_gate_code('ABCDEF'); raise exception 'Anon ran verify_gate_code';
exception when insufficient_privilege then null; end $$;
rollback;
\echo Bike riders PASS
