-- Apply before deploying the updated payment and proxy code.
begin;

-- Profile edits cannot change authorization flags. Admin changes use definer RPCs.
revoke update on public.profiles from public, anon, authenticated;
grant update (full_name, phone, avatar_url) on public.profiles to authenticated;

drop policy if exists members_insert_self on public.estate_members;
revoke insert on public.estate_members from public, anon, authenticated;
drop policy if exists wallet_update_own on public.wallet_accounts;
drop policy if exists wallet_tx_insert on public.wallet_transactions;
revoke update on public.wallet_accounts from public, anon, authenticated;
revoke insert, update, delete on public.wallet_transactions from public, anon, authenticated;
revoke execute on function public.wallet_topup(numeric) from public, anon, authenticated;
revoke execute on function public.wallet_topup_paystack(text, numeric) from public, anon, authenticated;

drop function public.join_estate(text, text, jsonb, public.member_role);
create or replace function public.join_estate(
  p_slug text,
  p_unit_label text,
  p_household jsonb default '{}',
  p_role member_role default 'resident',
  p_invite_code text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_estate_id uuid;
  v_member_id uuid;
  v_balance numeric := 0;
begin
  if auth.uid() is null then raise exception 'Not authenticated'; end if;
  if p_role = 'manager' then raise exception 'Managers must complete estate setup instead'; end if;

  select id into v_estate_id from public.estates where slug = lower(trim(p_slug));
  if not found then raise exception 'Estate not found'; end if;

  if exists (select 1 from public.estate_members where estate_id = v_estate_id and user_id = auth.uid()) then
    raise exception 'Already a member of this estate';
  end if;

  if p_role = 'guard' or exists (select 1 from public.estate_invites where estate_id = v_estate_id) then
    if p_invite_code is null or trim(p_invite_code) = '' then
      raise exception 'Invite code is required for this estate';
    end if;
    perform 1 from public.estate_invites where estate_id = v_estate_id and upper(code) = upper(trim(p_invite_code)) for update;
    if not public.validate_estate_invite(v_estate_id, p_invite_code, p_role) then
      raise exception 'Invalid or expired invite code for this estate';
    end if;
    update public.estate_invites
    set uses_count = uses_count + 1
    where estate_id = v_estate_id and upper(code) = upper(trim(p_invite_code));
  end if;

  if p_role = 'guard' then v_balance := 0; end if;

  insert into public.estate_members (estate_id, user_id, role, unit_label, household)
  values (v_estate_id, auth.uid(), p_role, p_unit_label, p_household)
  returning id into v_member_id;

  insert into public.wallet_accounts (estate_id, member_id, balance)
  values (v_estate_id, v_member_id, v_balance);

  return v_member_id;
end;
$$;


-- References are generated on the server before opening the payment popup.
create table public.wallet_topup_intents (
  reference text primary key,
  member_id uuid not null references public.estate_members(id),
  amount_kobo bigint not null check (amount_kobo > 0 and amount_kobo <= 999999999999),
  created_at timestamptz not null default now()
);
alter table public.wallet_topup_intents enable row level security;
revoke all on public.wallet_topup_intents from public, anon, authenticated;
grant all on public.wallet_topup_intents to service_role;

create function public.credit_verified_paystack_topup(
  p_reference text, p_user_id uuid, p_amount_kobo bigint
) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  v_intent public.wallet_topup_intents%rowtype;
  v_wallet public.wallet_accounts%rowtype;
begin
  select * into v_intent from public.wallet_topup_intents
    where reference = p_reference for update;
  if not found then raise exception 'Unknown payment reference'; end if;
  if not exists (select 1 from public.estate_members
    where id = v_intent.member_id and user_id = p_user_id and status = 'active') then
    raise exception 'Payment does not belong to an active membership of this user';
  end if;
  if p_amount_kobo is null or p_amount_kobo <> v_intent.amount_kobo then
    raise exception 'Payment amount mismatch';
  end if;
  select * into v_wallet from public.wallet_accounts
    where member_id = v_intent.member_id for update;
  if not found then raise exception 'Wallet not found'; end if;
  if exists (select 1 from public.paystack_topup_references where reference = p_reference) then
    return jsonb_build_object('ok', true, 'balance', v_wallet.balance, 'alreadyCredited', true);
  end if;
  insert into public.paystack_topup_references(reference, member_id, amount)
    values (p_reference, v_intent.member_id, p_amount_kobo / 100.0);
  update public.wallet_accounts set balance = balance + p_amount_kobo / 100.0
    where id = v_wallet.id returning * into v_wallet;
  insert into public.wallet_transactions(wallet_id, label, amount, kind)
    values (v_wallet.id, 'Wallet top-up (Paystack)', p_amount_kobo / 100.0, 'topup');
  return jsonb_build_object('ok', true, 'balance', v_wallet.balance);
end;
$$;
revoke all on function public.credit_verified_paystack_topup(text, uuid, bigint) from public, anon, authenticated;
grant execute on function public.credit_verified_paystack_topup(text, uuid, bigint) to service_role;
commit;
