# Supabase setup (MyVila)

## 1. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) and create a project.
2. Copy **Project URL** and **anon public** key from Settings → API.

## 2. Configure the app

```bash
cp .env.example .env
# Edit .env with your URL and anon key
```

## 3. Run the database migration

**Option A — Supabase CLI (recommended)**

```bash
npm install -g supabase
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
```

**Option B — SQL Editor**

Run all files in `supabase/migrations/` in filename order in the SQL Editor (or use `supabase db push`).

## 4. Auth settings

In Supabase Dashboard → Authentication:

- Enable **Email** provider.
- For local dev, disable “Confirm email” or use the confirmation link from signup emails.

## 5. Run the app

```bash
npm install
npm run dev
```

## 6. Paystack (wallet top-up)

Add to `.env` (use **test** key for development):

```
VITE_PAYSTACK_PUBLIC_KEY=pk_test_...
```

Run every migration in filename order. The payment Edge Function and server secret must also be configured; see [payment deployment](deployment/PAYMENTS.md).

## 7. Test flows

Use an isolated estate and separate accounts for each role. Current verification results are
in [the platform review](review/PLATFORM-REVIEW.md).

| Account        | Steps                                                                                                                                                |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Resident       | Sign up, confirm email, then accept a manager-issued email invitation or join using the estate slug and a current resident invite code.              |
| Guard          | Sign up and use a manager-issued guard invitation for the resident's estate.                                                                         |
| Manager        | Use a manager invitation or start an estate at `/onboarding/estate`. A self-started estate remains pending approval while its manager configures it. |
| Platform admin | Sign in with an account explicitly granted platform-admin access. Ordinary signup never grants admin access.                                         |

### Platform admin

Apply all migrations in filename order. Platform-admin access is stored in the user's profile,
independently of estate membership. New admins are appointed by an existing platform admin.

Platform admins (`/app/admin`) can:

- **Estates & lifecycle:** create estates, suspend/archive, whitelabel branding (logo, colors, custom domain)
- **People:** appoint managers, add/suspend members, bulk CSV import, invite codes (revoke)
- **Finance:** cross-estate transactions, Paystack reference reconciliation, levy CRUD per estate, wallet adjustments
- **Operations:** support tickets, audit log (filter + CSV export), extended KPIs
- Grant other users platform admin

```sql
-- Manual grant
update public.profiles set is_platform_admin = true
where id = (select id from auth.users where email = 'you@example.com');
```

### Visitor QR scan fails (“Invalid or unknown code”)

Codes are **scoped to one estate**. The guard/manager account must belong to the **same estate** as the resident who created the invite.

| Symptom                            | Cause                                              | Fix                                                                                          |
| ---------------------------------- | -------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Invalid or unknown code            | Wrong 6 characters or code never saved             | Re-enter code from resident screen; use “Quick test” chips on scanner if visitors list loads |
| Valid-looking code remains unknown | Guard and resident may belong to different estates | Check both memberships; verification never discloses another estate's data.                  |
| Only security staff…               | Logged in as resident                              | Use guard/manager account on `/app/security`                                                 |
| Invite expired / not yet valid     | `valid_to` / `valid_from` window                   | Resident creates a new invite with wider window                                              |

Apply all current migrations. Invalid codes do not reveal other estates; the guard and guest must belong to the same estate.

### Estate governance (meetings & leadership)

Apply migration `20250531120000_estate_governance.sql` for:

- **Governance roles:** Chairman, Secretary, Treasurer, Security Lead, Block Head (seed via manager UI)
- **Meetings:** weekly / monthly / quarterly cadence, Zoom/Meet links, agendas, minutes, action items
- **Committee chat:** role-scoped channels for leadership teams

Managers and assigned governance leads can schedule meetings and assign roles. All residents can view meetings and published minutes when the **governance** module is enabled (default on).

Apply migration `20250531130000_governance_notifications_complaint_routing.sql` for:

- **In-app notifications** (bell icon) for meetings and routed complaints
- **Complaint routing** by category → Security Lead, Treasurer, Block Head, Chairman
- **Meeting reminders** — 24h and 1h before (requires scheduled job)

Schedule meeting reminders in Supabase SQL Editor or pg_cron:

```sql
-- Run every 15 minutes (Supabase Dashboard → Database → Extensions → pg_cron)
select cron.schedule(
  'meeting-reminders',
  '*/15 * * * *',
  $$ select public.process_meeting_reminders(); $$
);
```

Or call manually during testing: `select public.process_meeting_reminders();`

Seed data includes **Verdant Heights** (`verdant-heights`) with products, artisans, levies, and sample gate entries.

### Estate ops (panic GPS, service suspension, levy reconciliation, transcripts)

Apply migration `20250608120000_estate_ops_enhancements.sql` for:

- **Panic alerts** with resident reason + GPS (`latitude` / `longitude` on `security_incidents`)
- **Service suspension** when levy/service expires — residents keep wallet access only until they pay
- **Levy reconciliation** for managers (`/app/manager/reconciliation`)
- **Manager operations** feed (`/app/manager/operations`) — panic alerts & suspended residents
- **Meeting audio → transcript** via Hugging Face (`transcribe-meeting` edge function)

Add to `.env`:

```
VITE_LOCATIONIQ_KEY=...
```

Deploy the edge function and set secrets in Supabase Dashboard → Edge Functions:

```
HUGGINGFACE_API_KEY=hf_...
```

Storage bucket `meeting-recordings` is created by the migration.

### Platform god-eye map

Apply migration `20250609120000_platform_geomap.sql` for:

- **Estate geofence** (`center_latitude`, `center_longitude`, `geofence_radius_m`)
- **Resident live locations** while the app is open (`member_location_latest`)
- **Platform admin map** at `/app/admin/map` — all estates + active residents
- **Off-site pipeline** — residents outside the geofence with distance from estate centre
- **Manager map** at `/app/manager/map` for a single estate

Residents share foreground GPS every ~90s when the app tab is visible (browser permission required).

### Vehicle stickers & visitor gate pass images

Apply migration `20250610120000_vehicle_stickers.sql` for:

- **Platform admin:** Estate → Modules → enable vehicle stickers + set resident quota
- **Manager:** `/app/manager/vehicle-stickers` — issue printable QR stickers per resident vehicle
- **Resident:** Visitor invite shares a **gate pass PNG** (code + QR + validity + house details) like a digital sticker
- Gate scanner accepts vehicle sticker codes alongside visitor codes

## Deploy

### Vercel (recommended for this repo)

The app is **SSR** (TanStack Start + Nitro), not a static `index.html` SPA.

1. Push latest `main` (includes `nitro`, updated `vite.config.ts`, `vercel.json`).
2. In Vercel → Project → Settings → General: **Framework Preset** = **TanStack Start** (or leave auto-detect).
3. Remove any custom **Output Directory** (`dist/client` is wrong and causes `404 NOT_FOUND`).
4. Set env vars: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_PAYSTACK_PUBLIC_KEY`.
5. Redeploy.

Vercel sets `VERCEL=1` at build time so the Nitro plugin runs instead of the Cloudflare Worker build.

### Cloudflare Workers

```bash
npm run build   # without VERCEL=1
npx wrangler deploy
```

Uses `src/server.ts` + `wrangler.jsonc` and outputs `dist/server` + `dist/client` assets.

## Architecture

- **Auth:** Supabase Auth (`profiles` on signup)
- **Tenancy:** `estates` + `estate_members` (role: resident | guard | manager)
- **Data:** Postgres + RLS; React Query hooks in `src/hooks/`
- **RPCs:** `verify_visitor_code`, `wallet_topup`, `wallet_pay_levy`, `checkout_cart`, `join_estate`, `create_estate_with_manager`
- **Realtime:** `entry_logs` and `visitors` (gate log live updates)
