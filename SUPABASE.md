# Supabase setup (ThumbIt)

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

Paste and run `supabase/migrations/20250523000000_initial_schema.sql` in the Supabase SQL Editor.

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

Run migration `20250523100000_incidents_wallet_send_paystack.sql` for Paystack reference tracking.

## 7. Test flows

| Account | Steps |
|---------|--------|
| **Resident** | Sign up → `/onboarding/resident` → slug `verdant-heights` → role Resident |
| **Guard** | Sign up (different email) → join `verdant-heights` → role Security / Guard |
| **Manager** | Sign up → `/onboarding/estate` → create a new estate |

Seed data includes **Verdant Heights** (`verdant-heights`) with products, artisans, levies, and sample gate entries.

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
