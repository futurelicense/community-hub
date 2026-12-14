\set ON_ERROR_STOP on
\o /dev/null
-- Estate setup: pending approval, unit registry, manager invitations, household details.
begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('d1000000-0000-4000-8000-000000000001','es-admin@example.com',now()),
 ('d1000000-0000-4000-8000-000000000002','es-manager@example.com',now()),
 ('d1000000-0000-4000-8000-000000000003','es-resident@example.com',now()),
 ('d1000000-0000-4000-8000-000000000004','es-early@example.com',now());
update public.profiles set is_platform_admin=true where id='d1000000-0000-4000-8000-000000000001';
create temp table es(k text primary key, val text);
grant all on es to authenticated;
set local role authenticated;

-- The manager starts an estate: pending, but they can set it up.
select set_config('request.jwt.claim.sub','d1000000-0000-4000-8000-000000000002',true);
do $$ declare v_id uuid; v jsonb; begin
 v_id := public.create_estate_with_manager('Oak Gardens','oak-gardens');
 insert into es values ('estate', v_id::text);
 if (select status::text from public.estates where id=v_id) <> 'pending' then raise exception 'FAIL: new estate not pending'; end if;
 if public.current_estate_id() is distinct from v_id then raise exception 'FAIL: manager locked out of pending estate'; end if;
 v := public.manager_add_units(array['A1','A2',' a1 ','B1'],'Block A');
 if (v->>'added')::int <> 3 or (v->>'skipped')::int <> 1 then raise exception 'FAIL: unit add counts %', v; end if;
 if jsonb_array_length(public.manager_list_units()) <> 3 then raise exception 'FAIL: unit list'; end if;
 perform public.create_estate_invite('OAK-RES-01','resident',10,null);
end $$;

-- An admin-added resident of a pending estate is not active there yet.
select set_config('request.jwt.claim.sub','d1000000-0000-4000-8000-000000000001',true);
do $$ begin
 perform public.platform_add_member((select val::uuid from es where k='estate'),'es-early@example.com','resident','A2');
end $$;
select set_config('request.jwt.claim.sub','d1000000-0000-4000-8000-000000000004',true);
do $$ begin
 if public.current_estate_id() is not null then raise exception 'FAIL: resident active in pending estate'; end if;
end $$;

-- Approve, then join: units must be on the registry and are stored in its spelling.
select set_config('request.jwt.claim.sub','d1000000-0000-4000-8000-000000000001',true);
do $$ begin
 perform public.platform_set_estate_status((select val::uuid from es where k='estate'),'active');
 -- Managers can be invited before they have an account.
 if not (public.platform_appoint_manager((select val::uuid from es where k='estate'),'new-boss@example.com')->>'invited')::boolean then
  raise exception 'FAIL: manager invitation not created';
 end if;
end $$;
select set_config('request.jwt.claim.sub','d1000000-0000-4000-8000-000000000003',true);
do $$ begin
 begin
  perform public.join_estate('oak-gardens','Z9','{}','resident','OAK-RES-01');
  raise exception 'FAIL: unknown unit accepted';
 exception when raise_exception then
  if sqlerrm like 'FAIL:%' then raise; end if;
  if sqlerrm not like '%not on this estate%' then raise exception 'FAIL: unclear unit error: %', sqlerrm; end if;
 end;
 perform public.join_estate('oak-gardens','  a1 ','{}','resident','OAK-RES-01');
 if (select unit_label from public.estate_members where user_id=auth.uid()) <> 'A1' then raise exception 'FAIL: unit not canonicalised'; end if;
 perform public.update_my_household('{"household":[{"name":"Ada","relation":"Spouse"}],"vehicles":[{"plate":"LAG-123"}]}');
 if public.get_my_household()->'vehicles'->0->>'plate' <> 'LAG-123' then raise exception 'FAIL: own household not saved'; end if;
 begin
  perform public.update_my_household('[1,2]');
  raise exception 'FAIL: non-object household accepted';
 exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;
 begin
  perform public.manager_add_units(array['C1'],null);
  raise exception 'FAIL: resident added units';
 exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;
 if (select count(*) from public.estate_units) <> 3 then raise exception 'FAIL: resident cannot read units'; end if;
end $$;

-- Manager: sees household, unit edits use the registry, occupied units cannot be deleted.
select set_config('request.jwt.claim.sub','d1000000-0000-4000-8000-000000000002',true);
do $$ declare v jsonb; v_res uuid; begin
 v := public.manager_list_people();
 select (m->>'member_id')::uuid into v_res from jsonb_array_elements(v->'members') m where m->>'email'='es-resident@example.com';
 if (select m->'household'->'household'->0->>'name' from jsonb_array_elements(v->'members') m where m->>'email'='es-resident@example.com') <> 'Ada' then
  raise exception 'FAIL: manager cannot see household';
 end if;
 perform public.manager_update_member(v_res,null,'b1');
 if (select unit_label from public.estate_members where id=v_res) <> 'B1' then raise exception 'FAIL: unit edit not canonicalised'; end if;
 begin
  perform public.manager_update_member(v_res,null,'Nowhere');
  raise exception 'FAIL: unit edit off-registry';
 exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;
 begin
  perform public.manager_delete_unit((select id from public.estate_units where label='B1'));
  raise exception 'FAIL: occupied unit deleted';
 exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;
 perform public.manager_delete_unit((select id from public.estate_units where label='A1'));
end $$;

-- Incidents can be resolved by staff only.
select set_config('request.jwt.claim.sub','d1000000-0000-4000-8000-000000000003',true);
do $$ begin
 perform public.report_security_incident('panic','Help');
 begin
  perform public.resolve_incident((select id from public.security_incidents limit 1));
  raise exception 'FAIL: resident resolved an incident';
 exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;
end $$;
select set_config('request.jwt.claim.sub','d1000000-0000-4000-8000-000000000002',true);
do $$ begin
 perform public.resolve_incident((select id from public.security_incidents limit 1));
 if (select status::text from public.security_incidents limit 1) <> 'resolved' then raise exception 'FAIL: incident not resolved'; end if;
end $$;

-- Manager edits estate details; residents can read the rules and contacts.
select set_config('request.jwt.claim.sub','d1000000-0000-4000-8000-000000000002',true);
do $$ begin
 perform public.manager_update_estate('Oak Gardens Estate','1 Oak Road','Abuja','Quiet hours 10pm-6am.','+2348000000000','Office@Example.com');
 begin
  perform public.manager_update_estate('','','','',null,null);
  raise exception 'FAIL: blank estate name accepted';
 exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;
end $$;
select set_config('request.jwt.claim.sub','d1000000-0000-4000-8000-000000000003',true);
do $$ begin
 if (select security_rules->>'rules' from public.estates where slug='oak-gardens') <> 'Quiet hours 10pm-6am.'
    or (select branding->>'support_email' from public.estates where slug='oak-gardens') <> 'office@example.com' then
  raise exception 'FAIL: estate details not saved or not readable by residents';
 end if;
 begin
  perform public.manager_update_estate('Hijack','','','',null,null);
  raise exception 'FAIL: resident edited the estate';
 exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;
end $$;

-- Joining with just an invite code finds the estate.
reset role;
insert into auth.users(id,email,email_confirmed_at) values ('d1000000-0000-4000-8000-000000000006','es-codeonly@example.com',now());
set local role authenticated;
select set_config('request.jwt.claim.sub','d1000000-0000-4000-8000-000000000006',true);
do $$ begin
 perform public.join_estate(null,'A2','{}','resident','oak-res-01');
 if (select e.slug from public.estate_members em join public.estates e on e.id=em.estate_id where em.user_id=auth.uid()) <> 'oak-gardens' then
  raise exception 'FAIL: code-only join went to the wrong estate';
 end if;
end $$;

-- The invited manager signs up and claims the invitation.
reset role;
insert into auth.users(id,email,email_confirmed_at) values ('d1000000-0000-4000-8000-000000000005','new-boss@example.com',now());
set local role authenticated;
select set_config('request.jwt.claim.sub','d1000000-0000-4000-8000-000000000005',true);
do $$ begin
 perform public.claim_estate_invitations();
 if public.current_member_role() is distinct from 'manager' then raise exception 'FAIL: invited manager not appointed'; end if;
end $$;
rollback;
