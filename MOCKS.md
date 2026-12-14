# ThumbIt — Mock vs real implementation audit

Last updated after full Supabase wiring pass.

## Legend

| Status | Meaning |
|--------|---------|
| **REAL** | Persisted in Supabase; production-ready flow |
| **PARTIAL** | Works but needs hardening (e.g. payment verify) |
| **DEV** | Intentionally limited to development |
| **MARKETING** | Landing page only; not in app routes |
| **DEFERRED** | Out of scope (e.g. phone OTP) |

---

## Previously mock → now REAL

| Item | Was | Now |
|------|-----|-----|
| All app data | localStorage | Supabase + RLS |
| Role picker / auth | localStorage role | `estate_members` + Supabase Auth |
| Visitors + QR | localStorage | `visitors` table + RPC verify |
| Gate scanner camera | CSS mock | `QrScanner` + `html5-qrcode` |
| Wallet top-up (Paystack) | N/A | Paystack popup + `wallet_topup_paystack` |
| Wallet send | No handler | `wallet_send` RPC |
| Panic / incidents | No handler | `security_incidents` + RPC |
| Share visitor | No handler | Web Share API + clipboard |
| Marketplace cart/checkout | localStorage | `cart_items` + `checkout_cart` |
| Artisan bookings | localStorage | `artisan_bookings` |
| Levies paid state | React useState | `levy_payments` |
| **Complaints** | Landing only | `/app/complaints` + `complaints` table |
| **Invite codes** | Cosmetic `VH-9421` | `estate_invites` validated on `join_estate` |
| **Delivery gate log** | Not built | `log_gate_entry` RPC + security UI |
| **Manager levy KPIs** | Hardcoded ₦ amounts | `estate_levy_collection_summary` RPC |
| **Orders history** | Fake success message | `/app/orders` + `orders` table |
| **Resident panic** | Missing | Panic button → `report_security_incident` |
| **Emergency artisan** | Dead button | Opens emergency booking modal |
| **Resident → security link** | Wrong route (403) | Links to `/app/visitors` |

---

## PARTIAL / DEV (documented)

| Item | Notes |
|------|--------|
| **Instant wallet top-up** | `wallet_topup` RPC — shown only when `VITE_ALLOW_DEMO_TOPUP=true` or `import.meta.env.DEV` |
| **Paystack credit** | Client success callback credits wallet; production should add Paystack webhook + secret verify |
| **Join as guard from onboarding** | Requires a guard invite code (manager or platform admin issues it) |
| **Seed gate entries** | Demo rows in migration for `verdant-heights` |

---

## DEFERRED (agreed)

| Item | Notes |
|------|--------|
| Phone OTP | Email auth only for now |
| Push/SMS notifications | No FCM/Termii yet |
| Vendor / rider apps | Not separate portals |
| Real-time rider tracking | Orders are `placed` only |

---

## MARKETING (landing only)

- Delivery rider tracking UI
- Vendor dashboards
- Real estate intelligence module
- Multi-estate switcher
- “10+ user types” dashboards grid

These are product vision on `/`, not broken app routes.

---

## Migrations to apply (in order)

1. `20250523000000_initial_schema.sql`
2. `20250523100000_incidents_wallet_send_paystack.sql`
3. `20250523120000_complaints_invites_delivery.sql`
4. `20250523140000_verify_visitor_estate_scope.sql`
5. `20250523150000_platform_admin.sql`
6. `20250523160000_platform_admin_console.sql`

---

## End-to-end test checklist

Use **two accounts** + invite code **`VH-9421`** for `verdant-heights`.

- [ ] Sign up / sign in (`/login`)
- [ ] Join estate as resident with invite `VH-9421`
- [ ] Create visitor → share → copy code
- [ ] Second account join as **guard**
- [ ] Security: camera scans QR OR manual code → entry log updates
- [ ] Security: log delivery rider
- [ ] Security: report incident + panic
- [ ] Resident: Paystack or dev top-up → pay levy
- [ ] Resident: marketplace checkout → see `/app/orders`
- [ ] Resident: file complaint → manager resolves
- [ ] Resident: panic from dashboard
- [ ] Manager: levy collection % from real payments
