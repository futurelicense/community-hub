\set ON_ERROR_STOP on
begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('f1000000-0000-4000-8000-000000000001','dl-manager@example.com',now()),
 ('f1000000-0000-4000-8000-000000000002','dl-guard@example.com',now()),
 ('f1000000-0000-4000-8000-000000000003','dl-resident@example.com',now());
insert into public.estates(id,name,slug,riders_enabled) values ('f2000000-0000-4000-8000-000000000001','Delivery test','delivery-test',true);
insert into auth.users(id,email,email_confirmed_at) values ('f1000000-0000-4000-8000-000000000004','dl-flatmate@example.com',now());
insert into public.estate_members(id,estate_id,user_id,role,unit_label) values
 ('f3000000-0000-4000-8000-000000000004','f2000000-0000-4000-8000-000000000001','f1000000-0000-4000-8000-000000000004','resident','B12');
insert into public.estate_members(id,estate_id,user_id,role,unit_label) values
 ('f3000000-0000-4000-8000-000000000001','f2000000-0000-4000-8000-000000000001','f1000000-0000-4000-8000-000000000001','manager','Office'),
 ('f3000000-0000-4000-8000-000000000002','f2000000-0000-4000-8000-000000000001','f1000000-0000-4000-8000-000000000002','guard','Gate'),
 ('f3000000-0000-4000-8000-000000000003','f2000000-0000-4000-8000-000000000001','f1000000-0000-4000-8000-000000000003','resident','B12');
insert into public.estate_riders(id,estate_id,tag_number,full_name,phone,bike_plate,sticker_code,status) values
 ('f4000000-0000-4000-8000-000000000001','f2000000-0000-4000-8000-000000000001','R-001','Musa Bello','08030000001','ABC123XY','DLV001','active'),
 ('f4000000-0000-4000-8000-000000000002','f2000000-0000-4000-8000-000000000001','R-002','Banned Rider','08030000002','BAD999XX','DLV002','banned');

create temp table t_ids(k text primary key, v text);
grant all on t_ids to authenticated;
set local role authenticated;

-- Resident cannot log deliveries or read them
select set_config('request.jwt.claim.sub','f1000000-0000-4000-8000-000000000003',true);
do $$ begin
 begin perform public.guard_log_delivery('B12','A','0803','',null,null); raise exception 'Resident logged delivery';
 exception when others then if sqlerrm <> 'Security staff only' then raise; end if; end;
 begin perform count(*) from public.gate_deliveries; raise exception 'Resident read deliveries';
 exception when insufficient_privilege then null; end;
end $$;

select set_config('request.jwt.claim.sub','f1000000-0000-4000-8000-000000000002',true);
do $$ declare r jsonb; begin
 -- Validation
 begin perform public.guard_log_delivery('Gate','Ade','08031112222',null,null,null); raise exception 'Delivery to guard unit';
 exception when others then if sqlerrm not like 'No one lives in unit "Gate"%' then raise; end if; end;
 begin perform public.guard_log_delivery('Z99','Ade','08031112222',null,null,null); raise exception 'Delivery to empty unit';
 exception when others then if sqlerrm not like 'No one lives in unit%' then raise; end if; end;
 begin perform public.guard_log_delivery('B12','Ade','12',null,null,null); raise exception 'Bad phone accepted';
 exception when others then if sqlerrm <> 'Enter the rider''s phone number.' then raise; end if; end;

 -- Manual delivery on foot, then by bike
 r := public.guard_log_delivery(' b 12 ',' Ade Chowdeck ','0803 111 2222','','Chowdeck',null);
 insert into t_ids values ('d1', r->>'delivery_id');
 if (r->>'minutes')::int <> 15 then raise exception 'Default limit wrong %', r; end if;
 r := public.guard_log_delivery('B12','Ola','08034445555','kja 12 abc','Glovo',null);
 insert into t_ids values ('d2', r->>'delivery_id');
 if jsonb_array_length(public.deliveries_inside()) <> 2 then raise exception 'Inside list wrong'; end if;
 if (select e->>'plate' from jsonb_array_elements(public.deliveries_inside()) e where e->>'id' = (select v from t_ids where k='d2')) <> 'KJA 12 ABC' then
   raise exception 'Plate not normalised'; end if;
 if (select e->>'unit_label' from jsonb_array_elements(public.deliveries_inside()) e where e->>'id' = (select v from t_ids where k='d1')) <> 'B12' then
   raise exception 'Unit not normalised to the real label'; end if;
 if (select e->>'plate' from jsonb_array_elements(public.deliveries_inside()) e where e->>'id' = (select v from t_ids where k='d1')) is not null then
   raise exception 'On-foot plate not blank'; end if;

 -- Registered rider by QR: details come from the registry
 r := public.lookup_rider_code('dlv-001');
 if r->>'status' <> 'ok' or r->'rider'->>'tag_number' <> 'R-001' then raise exception 'Lookup failed %', r; end if;
 if public.lookup_rider_code('DLV002')->>'status' <> 'denied' then raise exception 'Banned rider verified'; end if;
 if public.lookup_rider_code('ZZZ999')->>'status' <> 'unknown' then raise exception 'Unknown code verified'; end if;
 begin perform public.guard_log_delivery('B12',null,null,null,null,'DLV002'); raise exception 'Banned rider delivered';
 exception when others then if sqlerrm <> 'This rider is banned from the estate.' then raise; end if; end;
 r := public.guard_log_delivery('B12','ignored','0000000',null,'Jumia','DLV001');
 if (select e->>'rider_name' || '|' || (e->>'registered_tag') from jsonb_array_elements(public.deliveries_inside()) e
     where e->>'id' = r->>'delivery_id') <> 'Musa Bello|R-001' then
   raise exception 'Registry details not used'; end if;
 if public.lookup_rider_code('DLV001')->>'message' <> 'This rider is already inside.' then raise exception 'Double entry allowed'; end if;

 -- Registered rider scans out at the gate: closes the delivery
 r := public.verify_gate_code('DLV001');
 if r->>'status' <> 'ok' or r->'visitor'->>'kind' <> 'delivery' or r->'visitor'->>'direction' <> 'out' then
   raise exception 'Scan-out failed %', r; end if;

 -- Guard logs a manual delivery out
 r := public.guard_log_delivery_exit((select v::uuid from t_ids where k='d1'));
 if r->>'status' <> 'ok' then raise exception 'Exit failed'; end if;
 begin perform public.guard_log_delivery_exit((select v::uuid from t_ids where k='d1')); raise exception 'Exit twice';
 exception when others then if sqlerrm <> 'This delivery has already left.' then raise; end if; end;
 if jsonb_array_length(public.deliveries_inside()) <> 1 then raise exception 'Expected one inside'; end if;

 -- The free-text logger can no longer forge resident or rider entries
 begin perform public.log_gate_entry('Fake','B12','resident','in'); raise exception 'Forged resident entry';
 exception when others then if sqlerrm <> 'Use the scanner for resident and rider entries.' then raise; end if; end;
 perform public.log_gate_entry('Plumber Joe','B12','artisan','in');
end $$;

-- Overstay alert once, to guard and manager
reset role;
update public.gate_deliveries set due_at = now() - interval '1 minute' where id = (select v::uuid from t_ids where k='d2');
set local role authenticated;
do $$ begin
 if public.flag_overdue_deliveries() <> 1 then raise exception 'Overstay not flagged'; end if;
 if public.flag_overdue_deliveries() <> 0 then raise exception 'Overstay flagged twice'; end if;
end $$;
reset role;
do $$ begin
 if (select count(*) from public.estate_notifications where kind = 'security_alert' and title = 'Delivery rider has overstayed') <> 2 then
   raise exception 'Overstay recipients wrong'; end if;
 if (select count(*) from public.estate_notifications where member_id = 'f3000000-0000-4000-8000-000000000003' and title = 'Delivery at the gate for B12') <> 3 then
   raise exception 'Resident not told about deliveries'; end if;
 if (select count(*) from public.estate_notifications where member_id = 'f3000000-0000-4000-8000-000000000004' and title = 'Delivery at the gate for B12') <> 3 then
   raise exception 'Flatmate not told about deliveries'; end if;
 if (select count(*) from public.entry_logs where entry_type = 'delivery' and estate_id = 'f2000000-0000-4000-8000-000000000001') <> 5 then raise exception 'Gate log count wrong'; end if;
end $$;
rollback;
\echo Gate deliveries PASS
