\set ON_ERROR_STOP on
-- Estate onboarding: closed joins, lifecycle lock, invite codes, audit log and direct inserts.
begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('a1000000-0000-4000-8000-000000000001','onb-admin@example.com',now()),
 ('a1000000-0000-4000-8000-000000000002','onb-manager@example.com',now()),
 ('a1000000-0000-4000-8000-000000000003','onb-resident@example.com',now()),
 ('a1000000-0000-4000-8000-000000000004','onb-guard@example.com',now()),
 ('a1000000-0000-4000-8000-000000000005','onb-stranger@example.com',now());
update public.profiles set is_platform_admin=true where id='a1000000-0000-4000-8000-000000000001';
set local role authenticated;

-- Manager creates an estate; levies are created with it; duplicate slugs get a clear error.
select set_config('request.jwt.claim.sub','a1000000-0000-4000-8000-000000000002',true);
do $$ declare v_id uuid; begin
 v_id := public.create_estate_with_manager('Palm Court','palm-court','Lagos',null,'{}','{}',
   '{"levies":[{"name":"Service charge","amount":"25000","frequency":"Monthly"},{"name":"","amount":""}]}');
 if (select count(*) from public.levies where estate_id=v_id) <> 1 then raise exception 'FAIL: levies not created with estate'; end if;
 begin
  perform public.create_estate_with_manager('Palm Court','palm-court');
  raise exception 'FAIL: duplicate slug accepted';
 exception when raise_exception then
  if sqlerrm like 'FAIL:%' then raise; end if;
  if sqlerrm not like '%already exists%' then raise exception 'FAIL: unclear duplicate error: %', sqlerrm; end if;
 end;
 begin
  perform public.create_estate_with_manager('Bad Levy','bad-levy',null,null,'{}','{}','{"levies":[{"name":"Gate","amount":"abc"}]}');
  raise exception 'FAIL: non-numeric levy accepted';
 exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;
 if exists (select 1 from public.estates where slug='bad-levy') then raise exception 'FAIL: estate kept after levy error'; end if;
 begin
  perform public.create_estate_invite('ab1','resident');
  raise exception 'FAIL: weak invite code accepted';
 exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;
 perform public.create_estate_invite('PALM-RES-01','resident',10,null);
 perform public.create_estate_invite('PALM-GRD-01','guard',2,7);
 begin
  perform public.create_estate_invite('palm-res-01','guard');
  raise exception 'FAIL: duplicate invite code accepted';
 exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;
 if (select count(*) from public.estate_invites) <> 2 then raise exception 'FAIL: manager cannot read own invites'; end if;
end $$;

-- Self-started estates wait for platform approval before anyone can join.
select set_config('request.jwt.claim.sub','a1000000-0000-4000-8000-000000000005',true);
do $$ begin
 begin
  perform public.join_estate('palm-court','A1','{}','resident','PALM-RES-01');
  raise exception 'FAIL: joined a pending estate';
 exception when raise_exception then
  if sqlerrm like 'FAIL:%' then raise; end if;
  if sqlerrm not like '%still being set up%' then raise exception 'FAIL: unclear pending message: %', sqlerrm; end if;
 end;
end $$;
select set_config('request.jwt.claim.sub','a1000000-0000-4000-8000-000000000001',true);
do $$ begin
 perform public.platform_set_estate_status((select id from public.estates where slug='palm-court'),'active');
end $$;

-- A stranger cannot join without a code, with the wrong role, or read invite codes.
select set_config('request.jwt.claim.sub','a1000000-0000-4000-8000-000000000005',true);
do $$ begin
 begin
  perform public.join_estate('palm-court','A1','{}','resident',null);
  raise exception 'FAIL: joined without invite';
 exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;
 begin
  perform public.join_estate('palm-court','A1','{}','guard','PALM-RES-01');
  raise exception 'FAIL: resident code used as guard';
 exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;
 begin
  perform public.join_estate('palm-court','','{}','resident','PALM-RES-01');
  raise exception 'FAIL: resident joined without unit';
 exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;
 if exists (select 1 from public.estate_invites) then raise exception 'FAIL: invite codes visible to non-member'; end if;
 if has_function_privilege('authenticated','public.platform_write_audit(text,text,uuid,uuid,jsonb)','execute') then raise exception 'FAIL: audit log writable by clients'; end if;
 if has_function_privilege('authenticated','public.validate_estate_invite(uuid,text,member_role)','execute') then raise exception 'FAIL: invite oracle exposed'; end if;
 begin
  insert into public.estates(name,slug) values ('Squat','squat');
  raise exception 'FAIL: direct estate insert allowed';
 exception when insufficient_privilege then null; end;
end $$;

-- Resident and guard join with valid codes; residents cannot read invite codes.
select set_config('request.jwt.claim.sub','a1000000-0000-4000-8000-000000000003',true);
do $$ begin
 perform public.join_estate('palm-court','Block A, 4','{}','resident','palm-res-01');
 if exists (select 1 from public.estate_invites) then raise exception 'FAIL: resident can read invite codes'; end if;
 if public.current_estate_id() is null then raise exception 'FAIL: resident has no active estate'; end if;
end $$;
select set_config('request.jwt.claim.sub','a1000000-0000-4000-8000-000000000004',true);
do $$ begin
 perform public.join_estate('palm-court',null,'{}','guard','PALM-GRD-01');
end $$;

-- Platform admin: invite role conflicts are refused; suspension locks the estate.
select set_config('request.jwt.claim.sub','a1000000-0000-4000-8000-000000000001',true);
do $$ declare v_estate uuid := (select id from public.estates where slug='palm-court'); begin
 begin
  perform public.platform_create_invite(v_estate,'PALM-RES-01','guard');
  raise exception 'FAIL: invite role silently kept';
 exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;
 perform public.platform_set_estate_status(v_estate,'suspended');
end $$;

select set_config('request.jwt.claim.sub','a1000000-0000-4000-8000-000000000003',true);
do $$ begin
 if public.current_estate_id() is not null then raise exception 'FAIL: suspended estate still active for members'; end if;
 if not exists (select 1 from public.estates where slug='palm-court' and status='suspended') then raise exception 'FAIL: member cannot see estate status'; end if;
end $$;
select set_config('request.jwt.claim.sub','a1000000-0000-4000-8000-000000000005',true);
do $$ begin
 begin
  perform public.join_estate('palm-court','A9','{}','resident','PALM-RES-01');
  raise exception 'FAIL: joined suspended estate';
 exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;
end $$;
rollback;
