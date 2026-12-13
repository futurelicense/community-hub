\set ON_ERROR_STOP on
begin;
insert into auth.users(id,email) values
 ('10000000-0000-4000-8000-000000000001','access-resident@example.com'),
 ('10000000-0000-4000-8000-000000000002','access-manager@example.com'),
 ('10000000-0000-4000-8000-000000000003','other-resident@example.com');
insert into public.estates(id,name,slug) values
 ('20000000-0000-4000-8000-000000000001','Access test','access-test'),
 ('20000000-0000-4000-8000-000000000002','Other test','access-other');
insert into public.estate_members(id,estate_id,user_id,role) values
 ('30000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','resident'),
 ('30000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002','manager'),
 ('30000000-0000-4000-8000-000000000003','20000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000003','resident');
insert into public.wallet_accounts(estate_id,member_id,balance) values ('20000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001',500);
insert into public.levies(id,estate_id,name,amount,due_at) values
 ('40000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','Access levy',100,now());
insert into public.orders(id,estate_id,member_id,total) values
 ('50000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001',100),
 ('50000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000003',100);
insert into public.vendors(id,name) values ('60000000-0000-4000-8000-000000000001','Access vendor');
insert into public.products(id,vendor_id,name,price,category) values ('70000000-0000-4000-8000-000000000001','60000000-0000-4000-8000-000000000001','Access product',100,'Test');
insert into public.order_items(order_id,product_id,qty,unit_price) values
 ('50000000-0000-4000-8000-000000000001','70000000-0000-4000-8000-000000000001',1,100),
 ('50000000-0000-4000-8000-000000000002','70000000-0000-4000-8000-000000000001',1,100);
insert into public.estate_meetings(id,estate_id,title,scheduled_at,audio_storage_path,recording_disclosed) values
 ('80000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','Access meeting',now(),
 '20000000-0000-4000-8000-000000000001/80000000-0000-4000-8000-000000000001/recording.webm',true);
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
set local role authenticated;
do $$ begin
 if has_function_privilege(current_user,'public.restore_member_service(uuid,uuid)','execute') then raise exception 'FAIL: restoration executable'; end if;
 begin
  insert into public.levy_payments(levy_id,member_id) values ('40000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001');
  raise exception 'FAIL: unpaid levy accepted';
 exception when insufficient_privilege then null; end;
 perform public.wallet_pay_levy('40000000-0000-4000-8000-000000000001');
 if (select balance from public.wallet_accounts where member_id='30000000-0000-4000-8000-000000000001') <> 400 then raise exception 'FAIL: verified levy not debited'; end if;
 if not exists(select 1 from public.estate_members where id='30000000-0000-4000-8000-000000000001' and service_active_until > now()) then raise exception 'FAIL: paid levy did not restore service'; end if;
 if (select count(*) from public.order_items where order_id in ('50000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000002')) <> 1 then raise exception 'FAIL: cross-estate items exposed'; end if;
 begin
  perform public.claim_meeting_transcription('80000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001/80000000-0000-4000-8000-000000000001/recording.webm');
  raise exception 'FAIL: resident claimed transcription';
 exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;
end $$;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',true);
do $$ declare v_job uuid; begin
 if (select count(*) from public.order_items where order_id in ('50000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000002')) <> 1 then raise exception 'FAIL: manager item scope incorrect'; end if;
 begin
  perform public.claim_meeting_transcription('80000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001/another-meeting/audio.webm');
  raise exception 'FAIL: arbitrary recording accepted';
 exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;
 v_job := public.claim_meeting_transcription('80000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001/80000000-0000-4000-8000-000000000001/recording.webm');
 if v_job is null then raise exception 'FAIL: no job token'; end if;
 begin
  perform public.claim_meeting_transcription('80000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001/80000000-0000-4000-8000-000000000001/recording.webm');
  raise exception 'FAIL: duplicate transcription accepted';
 exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;
 if has_function_privilege(current_user,'public.finish_meeting_transcription(uuid,uuid,text,text)','execute') then raise exception 'FAIL: client can finish job'; end if;
end $$;
reset role;
do $$ declare v_job uuid; v_path text; begin
 select transcription_job_id,audio_storage_path into v_job,v_path from public.estate_meetings where id='80000000-0000-4000-8000-000000000001';
 perform public.finish_meeting_transcription('80000000-0000-4000-8000-000000000001',gen_random_uuid(),v_path,'Stale transcript');
 if exists(select 1 from public.estate_meetings where id='80000000-0000-4000-8000-000000000001' and transcript_text='Stale transcript') then raise exception 'FAIL: stale token updated meeting'; end if;
 perform public.finish_meeting_transcription('80000000-0000-4000-8000-000000000001',v_job,v_path,'Verified transcript');
 if not exists(select 1 from public.estate_meetings where id='80000000-0000-4000-8000-000000000001' and transcript_text='Verified transcript' and transcription_job_id is null) then raise exception 'FAIL: completion failed'; end if;
end $$;
rollback;
