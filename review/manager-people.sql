\set ON_ERROR_STOP on
\o /dev/null
-- Estate managers: roster, invitations, suspend/reactivate, unit edits, estate isolation.
begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('b1000000-0000-4000-8000-000000000001','mp-manager@example.com',now()),
 ('b1000000-0000-4000-8000-000000000002','mp-resident@example.com',now()),
 ('b1000000-0000-4000-8000-000000000003','mp-guard@example.com',now()),
 ('b1000000-0000-4000-8000-000000000004','mp-other-manager@example.com',now()),
 ('b1000000-0000-4000-8000-000000000005','mp-co-manager@example.com',now());
set local role authenticated;

select set_config('request.jwt.claim.sub','b1000000-0000-4000-8000-000000000004',true);
select public.create_estate_with_manager('Other Estate','mp-other');
select set_config('request.jwt.claim.sub','b1000000-0000-4000-8000-000000000001',true);
select public.create_estate_with_manager('Roster Estate','mp-roster');
reset role;
-- A second manager in the same estate (platform-appointed in practice).
insert into public.estate_members(estate_id,user_id,role,unit_label)
select id,'b1000000-0000-4000-8000-000000000005','manager','Office' from public.estates where slug='mp-roster';
set local role authenticated;

select set_config('request.jwt.claim.sub','b1000000-0000-4000-8000-000000000001',true);
do $$ declare v jsonb; v_people jsonb; v_res uuid; v_guard uuid; v_co uuid; v_self uuid; begin
 v := public.manager_add_member(' MP-Resident@Example.com ','resident','Block A, 4');
 if (v->>'invited')::boolean then raise exception 'FAIL: existing account was invited instead of added'; end if;
 v := public.manager_add_member('mp-guard@example.com','guard',null);
 v := public.manager_add_member('new-person@example.com','resident','B2');
 if not (v->>'invited')::boolean then raise exception 'FAIL: new email not invited'; end if;
 begin
  perform public.manager_add_member('mp-resident@example.com','resident','A4');
  raise exception 'FAIL: duplicate member added';
 exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;
 begin
  perform public.manager_add_member('boss@example.com','manager','Office');
  raise exception 'FAIL: manager added a manager';
 exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;

 v := public.manager_bulk_add_members('[{"email":"bulk1@example.com","role":"guard","unit_label":"Gate 1"},{"email":"broken"},{"email":"mp-guard@example.com","role":"guard"}]');
 if (v->>'invited')::int <> 1 or (v->>'skipped')::int <> 2 then raise exception 'FAIL: bulk accounting %', v; end if;

 v_people := public.manager_list_people();
 if jsonb_array_length(v_people->'members') <> 4 then raise exception 'FAIL: roster size %', jsonb_array_length(v_people->'members'); end if;
 if jsonb_array_length(v_people->'invitations') <> 2 then raise exception 'FAIL: pending invitations'; end if;
 if exists (select 1 from jsonb_array_elements(v_people->'members') m where m->>'email' like 'mp-other%') then
  raise exception 'FAIL: roster leaks other estate';
 end if;
 select (m->>'member_id')::uuid into v_res from jsonb_array_elements(v_people->'members') m where m->>'email'='mp-resident@example.com';
 select (m->>'member_id')::uuid into v_guard from jsonb_array_elements(v_people->'members') m where m->>'email'='mp-guard@example.com';
 select (m->>'member_id')::uuid into v_co from jsonb_array_elements(v_people->'members') m where m->>'email'='mp-co-manager@example.com';
 select (m->>'member_id')::uuid into v_self from jsonb_array_elements(v_people->'members') m where (m->>'is_self')::boolean;

 perform public.manager_update_member(v_guard,'suspended',null);
 perform public.manager_update_member(v_res,null,'Block A, 5');
 begin
  perform public.manager_update_member(v_co,'suspended',null);
  raise exception 'FAIL: manager suspended another manager';
 exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;
 begin
  perform public.manager_update_member(v_self,'suspended',null);
  raise exception 'FAIL: manager suspended self';
 exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;
 begin
  perform public.manager_update_member(v_res,'deleted',null);
  raise exception 'FAIL: invalid status accepted';
 exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;

 perform public.manager_cancel_member_invitation(((v_people->'invitations')->0->>'id')::uuid);
 if jsonb_array_length(public.manager_list_people()->'invitations') <> 1 then raise exception 'FAIL: invitation not cancelled'; end if;
end $$;

-- The suspended guard is locked out; the resident's unit changed.
select set_config('request.jwt.claim.sub','b1000000-0000-4000-8000-000000000003',true);
do $$ begin
 if public.current_estate_id() is not null then raise exception 'FAIL: suspended guard still active'; end if;
end $$;
select set_config('request.jwt.claim.sub','b1000000-0000-4000-8000-000000000002',true);
do $$ begin
 if (select unit_label from public.estate_members where user_id=auth.uid()) <> 'Block A, 5' then raise exception 'FAIL: unit not updated'; end if;
 -- Residents cannot use manager functions.
 begin
  perform public.manager_list_people();
  raise exception 'FAIL: resident listed people';
 exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;
 begin
  perform public.manager_add_member('x@example.com','resident','C1');
  raise exception 'FAIL: resident added member';
 exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;
 if has_function_privilege('authenticated','public.estate_add_member_internal(uuid,text,member_role,text)','execute') then
  raise exception 'FAIL: internal add-member callable by clients';
 end if;
 if has_function_privilege('anon','public.manager_list_people()','execute') then raise exception 'FAIL: anon can list people'; end if;
end $$;

-- A manager of another estate cannot touch this estate's members.
select set_config('request.jwt.claim.sub','b1000000-0000-4000-8000-000000000004',true);
do $$ declare v_res uuid := (select id from public.estate_members where user_id='b1000000-0000-4000-8000-000000000002'); begin
 begin
  perform public.manager_update_member(v_res,'suspended',null);
  raise exception 'FAIL: cross-estate suspend';
 exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;
 if jsonb_array_length(public.manager_list_people()->'members') <> 1 then raise exception 'FAIL: other estate roster wrong'; end if;
end $$;
rollback;
