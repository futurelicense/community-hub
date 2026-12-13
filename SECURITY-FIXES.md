Live database deployment: 2026-12-13 12:13 UTC. Project `bfybeukwfttfqgnjshgf` has all 25 migrations applied and 38 application tables with RLS enabled. Edge Functions and application hosting still require separate deployment.

Security and reliability fixes — December 12, 2026

Deployment order

1. Apply `supabase/migrations/20261212120000_security_boundaries.sql` if it has not
   already been applied.
2. Apply `supabase/migrations/20261212130000_governance_and_payment_access.sql`.
3. Deploy the updated `verify-paystack-topup` and `transcribe-meeting` Edge Functions.
4. Install the updated locked dependencies and deploy the application.

These source changes do not deploy either migration or Edge Function to a live project.

Access and payments

Direct changes to profile authorization flags, membership inserts, wallet balances,
ledger inserts, and unverified funding RPCs are revoked. The older join_estate overload
is removed; enrollment keeps invite validation and starts with zero funds. Guards need
a valid guard invite. Existing platform administration continues through privileged RPCs.
Residents cannot insert levy-payment rows or call service restoration directly. A
legitimate wallet levy payment still debits the wallet and restores service through
its internal trigger. Order-item reads now follow the parent order's visibility.

Paystack creates a server-generated intent before opening the payment popup. Verification
requires its owner, NGN currency, reference, and exact amount. A service-only transaction
locks the intent and wallet, credits once, and records the ledger. Retries return success
without another credit. Older successful payments without an intent require manual
reconciliation; they cannot be claimed through the new flow.

Marketplace calls derive identity from the verified Supabase session, ignore caller
public-route claims, replace identity aliases, and enforce allowed routes and methods.
Shared VITE_OYADROP_CLERK_USER_ID identities are no longer used. Previous shared carts
and orders remain under their old upstream identity. Mutations are not automatically
retried after ambiguous network failures.

Transcription

Both entry points authenticate the user and claim a transcription through the same
RPC. The claim requires governance write permission, the current estate, the exact
recording path attached to the meeting, and recording disclosure. Concurrent jobs are
blocked for 15 minutes, after which a failed or abandoned job may be retried. Completion
requires the job token and unchanged recording path; stale jobs cannot overwrite newer
recordings. Provider calls have a timeout. Normal clients cannot finish jobs directly.

Application behavior

Recorder cleanup is stable: stopping retains the preview; resetting and unmounting
release the microphone, timers, and object URL. Governance permissions no longer change
React hook order. Entry-query cache keys include their limit. Location consent is per
account on each browser, legacy shared consent is ignored, and settings can revoke it.
Revocation stops new beacon requests, including a GPS lookup that is still pending.
Existing last-known locations remain subject to the map's freshness window.

Wallet, visitor, and order histories start with 50 records and offer load-more controls.
Residents' visitor lists are scoped to their own invitations. Membership cache keys are
also account-specific.

Types, checks, and CI

`src/lib/supabase/schema.generated.ts` is generated from all migrated public-schema
columns, constraints, relationships, functions, and enums. Domain-specific types remain
in database.types.ts. The SSR adapter was updated to match the installed client library;
see the upstream changelog: https://github.com/supabase/ssr/blob/main/CHANGELOG.md.

- `npm ci` installs the locked dependencies.
- `npm run typecheck` checks the application and build configuration.
- `npm run lint` checks code style and hook rules. Nine existing fast-refresh export
  warnings remain; there are no lint errors.
- `npm test` runs proxy, payment, transcription, recorder, consent, cache, and pagination
  regression tests.
- `npm run build` builds the production application.

The GitHub Actions workflow also applies every migration to a disposable PostgreSQL
service, runs SQL privilege and ownership checks, verifies concurrent duplicate credits,
and ensures database types regenerate without drift.

Local database tests require a DISPOSABLE database. `review/database-bootstrap.sql`
emulates supporting Supabase roles and schemas; it is not a production migration.
Set PGHOST, PGPORT, PGDATABASE, PGUSER, and PGPASSWORD as appropriate, then run:

    python3 review/migrate.py
    psql -v ON_ERROR_STOP=1 -f review/security.sql
    psql -v ON_ERROR_STOP=1 -f review/access-control.sql
    python3 review/concurrency.py
    npm run types:generate

Fresh project deployment

`deployment/community-hub-fresh-install.sql` combines all 25 migrations for a new,
empty Supabase project. It records migration history so subsequent CLI migrations
can continue normally. Do not rerun it against an installed application. Regenerate
it with `python3 scripts/build-sql-deployment.py` after changing migration files.
The avatar migration timestamp is `20250609121000`, keeping all versions unique.

TanStack Start security update

The application pins `@tanstack/react-start` to `1.168.60`; the lockfile resolves
`@tanstack/start-server-core` to `1.169.39`. These are patched versions for
CVE-2026-102989. Advisory: https://github.com/TanStack/router/security/advisories/GHSA-qx66-fv34-fjm8.

Estate member invitations

New resident and guard email addresses can be added before account creation. They
remain pending until the person signs up and verifies that exact email. The admin
can copy a prefilled sign-up link or cancel the invitation. No email is sent by this
action. Existing accounts are added immediately. CSV imports follow the same flow,
and all new member wallets start at zero. Authenticated membership reads and login
claim matching invitations idempotently; invitation records are visible only to
platform administrators. `review/member-invitations.sql` covers ownership, verification,
roles, duplicates, existing users, CSV results, cancellation, and wallet balances.
