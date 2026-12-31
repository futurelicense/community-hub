\set ON_ERROR_STOP on
\o /dev/null
-- Push tokens are private; security alerts queue exactly one push each, and never break alerts.
begin;
-- Stand-in for pg_net so the trigger's call can be observed.
create schema if not exists net;
create table net.calls(url text, body jsonb, headers jsonb);
create or replace function net.http_post(url text, body jsonb, headers jsonb, timeout_milliseconds int)
returns bigint language sql as $$ insert into net.calls values (url, body, headers); select 1::bigint; $$;
grant usage on schema net to authenticated;
grant insert, select on net.calls to authenticated;

insert into auth.users(id,email,email_confirmed_at) values
 ('e1000000-0000-4000-8000-000000000001','pn-manager@example.com',now()),
 ('e1000000-0000-4000-8000-000000000002','pn-resident@example.com',now()),
 ('e1000000-0000-4000-8000-000000000003','pn-guard@example.com',now());
insert into public.estates(id,name,slug) values ('e2000000-0000-4000-8000-000000000001','Push estate','pn-estate');
insert into public.estate_members(id,estate_id,user_id,role,unit_label) values
 ('e3000000-0000-4000-8000-000000000001','e2000000-0000-4000-8000-000000000001','e1000000-0000-4000-8000-000000000001','manager','Office'),
 ('e3000000-0000-4000-8000-000000000002','e2000000-0000-4000-8000-000000000001','e1000000-0000-4000-8000-000000000002','resident','A1'),
 ('e3000000-0000-4000-8000-000000000003','e2000000-0000-4000-8000-000000000001','e1000000-0000-4000-8000-000000000003','guard','Gate');
set local role authenticated;

-- Not configured yet: a panic alert still works and nothing is sent.
select set_config('request.jwt.claim.sub','e1000000-0000-4000-8000-000000000002',true);
do $$ begin
 perform public.report_security_incident('panic','Help');
 if (select count(*) from net.calls) <> 0 then raise exception 'FAIL: push sent without configuration'; end if;
end $$;

-- Devices register; tokens are not readable by anyone, and move with the signed-in user.
select set_config('request.jwt.claim.sub','e1000000-0000-4000-8000-000000000003',true);
do $$ begin
 perform public.register_push_token('guard-device-token-0123456789');
 begin
  perform 1 from public.push_tokens;
  raise exception 'FAIL: push tokens readable';
 exception when insufficient_privilege then null; end;
 begin
  perform public.register_push_token('short');
  raise exception 'FAIL: invalid token accepted';
 exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;
 begin
  insert into private.push_settings values (true,'https://evil.example','x');
  raise exception 'FAIL: client changed push settings';
 exception when insufficient_privilege then null; end;
end $$;

reset role;
insert into private.push_settings values (true,'https://example.supabase.co/functions/v1/send-push','test-secret');
set local role authenticated;

-- Configured: each staff alert queues one push; other notifications queue none.
select set_config('request.jwt.claim.sub','e1000000-0000-4000-8000-000000000002',true);
do $$ begin
 perform public.report_security_incident('panic','Help again');
 perform public.create_complaint_routed('Noise','Generator','noise');
end $$;
reset role;
do $$ begin
 if (select count(*) from net.calls) <> 2 then raise exception 'FAIL: expected one push per guard and manager, got %', (select count(*) from net.calls); end if;
 if exists (select 1 from net.calls where headers->>'x-push-secret' <> 'test-secret') then raise exception 'FAIL: secret header missing'; end if;
 if exists (select 1 from net.calls c join public.estate_notifications n on n.id = (c.body->>'notification_id')::uuid where n.kind::text <> 'security_alert') then
  raise exception 'FAIL: non-alert notification pushed';
 end if;
end $$;

-- Signing out removes only your own device.
set local role authenticated;
select set_config('request.jwt.claim.sub','e1000000-0000-4000-8000-000000000002',true);
do $$ begin perform public.unregister_push_token('guard-device-token-0123456789'); end $$;
reset role;
do $$ begin
 if (select count(*) from public.push_tokens) <> 1 then raise exception 'FAIL: another user removed a device'; end if;
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','e1000000-0000-4000-8000-000000000003',true);
do $$ begin perform public.unregister_push_token('guard-device-token-0123456789'); end $$;
reset role;
do $$ begin
 if (select count(*) from public.push_tokens) <> 0 then raise exception 'FAIL: own device not removed'; end if;
end $$;
rollback;
