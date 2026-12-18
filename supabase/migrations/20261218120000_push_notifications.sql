-- Push notifications for security alerts (panic alerts and incidents) on the Android app.
begin;

-- Devices that can receive pushes, one row per Firebase token.
create table public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  token text not null unique check (length(token) between 20 and 4096),
  platform text not null default 'android' check (platform in ('android')),
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
create index push_tokens_user_idx on public.push_tokens (user_id);
alter table public.push_tokens enable row level security;
revoke all on public.push_tokens from public, anon, authenticated;
grant all on public.push_tokens to service_role;

-- A token belongs to whoever is signed in on that device now.
create or replace function public.register_push_token(p_token text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Not authenticated'; end if;
  if p_token is null or length(p_token) not between 20 and 4096 then raise exception 'Invalid push token'; end if;
  insert into public.push_tokens (user_id, token) values (auth.uid(), p_token)
  on conflict (token) do update set user_id = excluded.user_id, last_seen_at = now();
  -- Keep a sane number of devices per person.
  delete from public.push_tokens where user_id = auth.uid() and id not in (
    select id from public.push_tokens where user_id = auth.uid() order by last_seen_at desc limit 10);
end;
$$;

create or replace function public.unregister_push_token(p_token text)
returns void language plpgsql security definer set search_path = public as $$
begin
  delete from public.push_tokens where token = p_token and user_id = auth.uid();
end;
$$;

revoke all on function public.register_push_token(text) from public, anon;
revoke all on function public.unregister_push_token(text) from public, anon;
grant execute on function public.register_push_token(text) to authenticated;
grant execute on function public.unregister_push_token(text) to authenticated;

-- Where to send: the send-push Edge Function URL and a shared secret, set by the operator.
-- The private schema is not exposed through the API.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table if not exists private.push_settings (
  id boolean primary key default true check (id),
  function_url text not null,
  webhook_secret text not null
);
revoke all on private.push_settings from public, anon, authenticated;

-- After a security alert is stored, ask the Edge Function to push it. Never blocks the alert:
-- if pushes are not configured, or the HTTP extension is unavailable, it does nothing.
create or replace function private.queue_security_push()
returns trigger language plpgsql security definer set search_path = public, private as $$
declare
  v_settings private.push_settings%rowtype;
begin
  if new.kind::text <> 'security_alert' then return new; end if;
  select * into v_settings from private.push_settings where id;
  if not found or to_regproc('net.http_post') is null then return new; end if;
  begin
    execute 'select net.http_post(url := $1, body := $2, headers := $3, timeout_milliseconds := 5000)'
    using v_settings.function_url,
          jsonb_build_object('notification_id', new.id),
          jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', v_settings.webhook_secret);
  exception when others then
    raise warning 'security push not queued: %', sqlerrm;
  end;
  return new;
end;
$$;
revoke all on function private.queue_security_push() from public, anon, authenticated;

drop trigger if exists estate_notifications_security_push on public.estate_notifications;
create trigger estate_notifications_security_push
  after insert on public.estate_notifications
  for each row execute function private.queue_security_push();

commit;
