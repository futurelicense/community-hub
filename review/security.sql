\set ON_ERROR_STOP on
begin;
insert into auth.users(id,email) values ('11111111-1111-4111-8111-111111111111','security-test@example.com');
insert into public.estates(id,name,slug) values ('22222222-2222-4222-8222-222222222222','Security test','security-test');
insert into public.estate_members(id,estate_id,user_id,role) values ('33333333-3333-4333-8333-333333333333','22222222-2222-4222-8222-222222222222','11111111-1111-4111-8111-111111111111','resident');
insert into public.wallet_accounts(estate_id,member_id,balance) values ('22222222-2222-4222-8222-222222222222','33333333-3333-4333-8333-333333333333',0);
select set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',true);
set local role authenticated;
do $$ begin
  begin
    update public.profiles set is_platform_admin=true where id=auth.uid();
    raise exception 'FAIL: admin escalation allowed';
  exception when insufficient_privilege then null; end;
  update public.profiles set full_name='Allowed profile edit' where id=auth.uid();
  begin
    update public.wallet_accounts set balance=1000000;
    raise exception 'FAIL: direct wallet funding allowed';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.estate_members(estate_id,user_id,role) values ('22222222-2222-4222-8222-222222222222',auth.uid(),'manager');
    raise exception 'FAIL: manager insertion allowed';
  exception when insufficient_privilege then null; end;
  if has_function_privilege(current_user,'public.wallet_topup(numeric)','execute') then raise exception 'FAIL: demo RPC allowed'; end if;
  if has_function_privilege(current_user,'public.wallet_topup_paystack(text,numeric)','execute') then raise exception 'FAIL: legacy RPC allowed'; end if;
  if has_function_privilege(current_user,'public.credit_verified_paystack_topup(text,uuid,bigint)','execute') then raise exception 'FAIL: credit RPC allowed'; end if;
  if to_regprocedure('public.join_estate(text,text,jsonb,member_role)') is not null then raise exception 'FAIL: invite bypass exists'; end if;
end $$;
reset role;
insert into public.wallet_topup_intents(reference,member_id,amount_kobo) values ('test-verified-reference','33333333-3333-4333-8333-333333333333',12345);
set local role service_role;
do $$ begin
  begin
    perform public.credit_verified_paystack_topup('test-verified-reference','44444444-4444-4444-8444-444444444444',12345);
    raise exception 'FAIL: wrong user accepted';
  exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;
  begin
    perform public.credit_verified_paystack_topup('test-verified-reference','11111111-1111-4111-8111-111111111111',1);
    raise exception 'FAIL: wrong amount accepted';
  exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;
  perform public.credit_verified_paystack_topup('test-verified-reference','11111111-1111-4111-8111-111111111111',12345);
  perform public.credit_verified_paystack_topup('test-verified-reference','11111111-1111-4111-8111-111111111111',12345);
end $$;
reset role;
do $$ begin
  if (select balance from public.wallet_accounts where member_id='33333333-3333-4333-8333-333333333333') <> 123.45 then raise exception 'FAIL: balance or idempotency'; end if;
  if (select count(*) from public.wallet_transactions where label='Wallet top-up (Paystack)' and wallet_id in (select id from public.wallet_accounts where member_id='33333333-3333-4333-8333-333333333333')) <> 1 then raise exception 'FAIL: duplicate ledger'; end if;
end $$;
rollback;
