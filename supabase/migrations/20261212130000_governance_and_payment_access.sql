begin;
-- Restoration is internal to the verified levy-payment trigger.
revoke execute on function public.restore_member_service(uuid, uuid) from public, anon, authenticated;
drop policy if exists levy_payments_insert_own on public.levy_payments;
revoke insert on public.levy_payments from public, anon, authenticated;

drop policy if exists order_items_select on public.order_items;
create policy order_items_select on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_items.order_id));

-- A lease prevents concurrent transcription starts and stale jobs overwriting newer recordings.
alter table public.estate_meetings
  add column if not exists transcription_job_id uuid,
  add column if not exists transcription_started_at timestamptz;
create or replace function public.claim_meeting_transcription(p_meeting_id uuid, p_storage_path text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_meeting public.estate_meetings%rowtype;
  v_job_id uuid := gen_random_uuid();
begin
  if auth.uid() is null or not coalesce(public.can_manage_governance(), false) then
    raise exception 'Governance write permission required';
  end if;
  select * into v_meeting from public.estate_meetings
    where id = p_meeting_id and estate_id = public.current_estate_id() for update;
  if not found then raise exception 'Meeting not found or access denied'; end if;
  if p_storage_path is null or p_storage_path is distinct from v_meeting.audio_storage_path
    or split_part(p_storage_path, '/', 1) <> v_meeting.estate_id::text
    or split_part(p_storage_path, '/', 2) <> v_meeting.id::text
    or p_storage_path like '%..%' or not coalesce(v_meeting.recording_disclosed, false) then
    raise exception 'Recording does not belong to this meeting or disclosure is missing';
  end if;
  if v_meeting.transcription_job_id is not null and
    v_meeting.transcription_started_at > now() - interval '15 minutes' then
    raise exception 'Transcription already in progress';
  end if;
  update public.estate_meetings set transcription_job_id = v_job_id,
    transcription_started_at = now(), transcript_status = 'processing', updated_at = now()
    where id = p_meeting_id;
  return v_job_id;
end;
$$;
revoke all on function public.claim_meeting_transcription(uuid, text) from public, anon;
grant execute on function public.claim_meeting_transcription(uuid, text) to authenticated;

create or replace function public.finish_meeting_transcription(p_meeting_id uuid, p_job_id uuid, p_storage_path text, p_transcript text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.estate_meetings set transcript_text = coalesce(p_transcript, transcript_text),
    transcript_status = case when p_transcript is null or p_transcript = '' then 'none' else 'draft' end::public.transcript_status,
    transcription_job_id = null, transcription_started_at = null, updated_at = now()
    where id = p_meeting_id and transcription_job_id = p_job_id
      and audio_storage_path = p_storage_path;
end;
$$;
revoke all on function public.finish_meeting_transcription(uuid, uuid, text, text) from public, anon, authenticated;
grant execute on function public.finish_meeting_transcription(uuid, uuid, text, text) to service_role;
commit;
