# Push notifications for security alerts

Guards and estate managers using the Android app get a push for every security alert in their
estate. Panic alerts use an alarm-style "Panic alerts" channel; other incidents use "Security
incidents". Tapping a notification opens the incident page.

How it works: a panic alert creates an `estate_notifications` row for each guard and manager →
the trigger `private.queue_security_push()` calls the `send-push` Edge Function (via `pg_net`) →
the function sends a Firebase Cloud Messaging message to that person's registered devices.
Nothing here can delay or block the alert itself.

## One-time setup

1. **Firebase project** — https://console.firebase.google.com → Add project (Analytics not needed).
2. **Android app in Firebase** — Add app → Android, package name `com.vilanow.myvila`.
   Download `google-services.json`, then save it as a GitHub secret:
   `base64 -w0 google-services.json | gh secret set GOOGLE_SERVICES_JSON_BASE64`
3. **Service account** — Firebase → Project settings → Service accounts → Generate new private key.
   Store the JSON as a Supabase secret, with a random webhook secret:
   ```
   supabase secrets set FCM_SERVICE_ACCOUNT="$(cat service-account.json)" PUSH_WEBHOOK_SECRET=<long random string>
   supabase functions deploy send-push --no-verify-jwt
   ```
   (`--no-verify-jwt`: the function is called by the database with its own secret, not a user token.)
4. **Database** — apply `supabase/migrations/20261218120000_push_notifications.sql`, enable the
   `pg_net` extension (Database → Extensions), then in the SQL Editor:
   ```sql
   insert into private.push_settings (function_url, webhook_secret)
   values ('https://<project-ref>.supabase.co/functions/v1/send-push', '<same PUSH_WEBHOOK_SECRET>');
   ```
5. **New APK** — run the "Android app" workflow; the build now includes Firebase.

## Checking it

Sign in on the app as a guard or manager and allow notifications. From another account, press
the panic button. Delivery logs: Supabase → Edge Functions → send-push → Logs; failed HTTP calls
from the trigger: `select * from net._http_response order by created desc limit 10;`
