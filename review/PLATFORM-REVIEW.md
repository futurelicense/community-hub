# Platform review — 16 December 2026

## Outcome

The core resident, gate, manager, and platform-admin flows passed the checks below.
This is a verified snapshot, not a claim that every external service is configured.
Wallet card/bank top-up remains blocked by an undeployed payment Edge Function.

## Verified

| Area                  | Evidence                                                                                                                                                                                                                                                         |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Database alignment    | Live and locally migrated databases match across 39 tables, 123 application functions, columns, policies, table/column privileges, indexes, constraints, triggers, and realtime publication. Supabase's managed `rls_auto_enable()` helper is an expected extra. |
| Migration history     | Reconciled four already-applied migrations after verifying their schema effects. All 32 repository migrations are recorded live.                                                                                                                                 |
| Role pages            | Browser checks across 39 resident, guard, manager, and admin page/role combinations. No application exceptions or failed application data requests.                                                                                                              |
| Access control        | Anonymous users redirect to sign-in. Resident and manager accounts cannot open platform admin, and guards cannot open the manager dashboard.                                                                                                                     |
| Resident navigation   | Fixed the More route rendering Home instead of More options. Verified on a mobile viewport.                                                                                                                                                                      |
| Guest lifecycle       | Resident creates an immediate pass in Lagos local time, reopens the saved QR, guard decodes the actual generated QR image, approval persists, and manual exit completes the pass.                                                                                |
| Gate concurrency      | 20 simultaneous verification requests produce exactly one entry and one exit.                                                                                                                                                                                    |
| Wallet and levies     | Manager creates a levy; resident pays from a seeded isolated test wallet; collection is visible to the manager. No real payment was charged.                                                                                                                     |
| Complaints            | Resident creates a routed complaint; manager resolves it; resident receives the status live without refreshing. Progress, reopening, invalid statuses, and unauthorized resolution have SQL regression coverage.                                                 |
| External catalogs     | Oya Buy, Eat, Glow, Wash, and Med pages render without application exceptions or failed HTTP responses during the check. This does not verify order placement or delivery.                                                                                       |
| Automated regressions | 33 JavaScript tests, 10 SQL suites, wallet-credit and gate concurrency tests. Type checking, lint, generated database types, and Vercel production build checked.                                                                                                |

## Fixes made

- Made the resident home an index route so More renders as a sibling page.
- Made the app use the same deterministic membership as database RPCs and access policies.
- Corrected complaint status enum writes, exposed errors, and subscribed to live complaint updates.
- Refreshed manager unit lists and setup progress after people, invite, unit, and levy changes.
- Surfaced setup/collection request failures instead of displaying empty lists or zero collection.
- Aligned payment initialization with the database-selected membership.
- Applied dependency security updates and refreshed the npm lockfile; the final registry audit reports zero vulnerabilities. Nitro and Zod were upgraded to patched releases ([Nitro advisory](https://github.com/advisories/GHSA-5w89-w975-hf9q), [Zod advisory](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5)).
- Aligned default canonical URLs, robots, and sitemap with `myvila.vilanow.com`, and enabled root server rendering so public-page content and metadata are present without JavaScript. Private child routes retain the default client rendering.

## Remaining deployment and acceptance work

1. **Payment top-up:** `verify-paystack-topup` returned HTTP 404. The current Supabase CLI
   account receives HTTP 403 for project function management, so deployment needs an
   authorized login. Deployment instructions are in [PAYMENTS.md](../deployment/PAYMENTS.md).
   Paystack test payment, cancellation, duplicate callback, and delayed verification need
   acceptance testing after deployment and matching keys are configured.
2. **Meeting transcription:** the current hook uses the app server, not the optional legacy
   Edge Function. Verify Vercel's service-role and transcription-provider secrets, then test
   a permitted meeting recording. No provider request or recording upload was made in this review.
3. **Physical devices and delivery:** QR image decoding was tested; rear-camera permission,
   camera focus in gate lighting, native share/download, email delivery, and real third-party
   order fulfillment still need device/provider acceptance checks.

## Test isolation

Browser tests used a dedicated temporary estate and four synthetic accounts. They did not
change existing residents, guests, levies, or wallet balances. Temporary accounts, estate,
records, sessions, and credential files are removed after verification.
