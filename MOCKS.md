# MyVila — implementation status

Reviewed 16 December 2026. See `review/PLATFORM-REVIEW.md` for verified flows and open deployment requirements.

## Legend

| Status        | Meaning                                         |
| ------------- | ----------------------------------------------- |
| **REAL**      | Persisted in Supabase; production-ready flow    |
| **PARTIAL**   | Works but needs hardening (e.g. payment verify) |
| **DEV**       | Intentionally limited to development            |
| **MARKETING** | Landing page only; not in app routes            |
| **DEFERRED**  | Out of scope (e.g. phone OTP)                   |

---

## Previously mock → now REAL

| Item                         | Was                  | Now                                                                        |
| ---------------------------- | -------------------- | -------------------------------------------------------------------------- |
| All app data                 | localStorage         | Supabase + RLS                                                             |
| Role picker / auth           | localStorage role    | `estate_members` + Supabase Auth                                           |
| Visitors + QR                | localStorage         | `visitors` table + RPC verify                                              |
| Gate scanner camera          | CSS mock             | `QrScanner` + `html5-qrcode`                                               |
| Wallet top-up (Paystack)     | N/A                  | Paystack popup + `verify-paystack-topup` Edge Function + atomic credit RPC |
| Wallet send                  | No handler           | `wallet_send` RPC                                                          |
| Panic / incidents            | No handler           | `security_incidents` + RPC                                                 |
| Share visitor                | No handler           | Web Share API + clipboard                                                  |
| Marketplace cart/checkout    | localStorage         | `cart_items` + `checkout_cart`                                             |
| Artisan bookings             | localStorage         | `artisan_bookings`                                                         |
| Levies paid state            | React useState       | `levy_payments`                                                            |
| **Complaints**               | Landing only         | `/app/complaints` + `complaints` table                                     |
| **Invite codes**             | Cosmetic `VH-9421`   | `estate_invites` validated on `join_estate`                                |
| **Delivery gate log**        | Not built            | `log_gate_entry` RPC + security UI                                         |
| **Manager levy KPIs**        | Hardcoded ₦ amounts  | `estate_levy_collection_summary` RPC                                       |
| **Orders history**           | Fake success message | `/app/orders` + `orders` table                                             |
| **Resident panic**           | Missing              | Panic button → `report_security_incident`                                  |
| **Emergency artisan**        | Dead button          | Opens emergency booking modal                                              |
| **Resident → security link** | Wrong route (403)    | Links to `/app/visitors`                                                   |

---

## PARTIAL / DEV (documented)

| Item                              | Notes                                                                                                                                                 |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Unverified wallet top-up**      | Disabled in every environment. Browser callbacks cannot directly credit funds.                                                                        |
| **Paystack credit**               | Server verifies the reference, owner, currency, and exact amount before an atomic credit. The live verification Edge Function still needs deployment. |
| **Join as guard from onboarding** | Requires a guard invite code (manager or platform admin issues it)                                                                                    |
| **Seed gate entries**             | Demo rows in migration for `verdant-heights`                                                                                                          |

---

## DEFERRED (agreed)

| Item                     | Notes                    |
| ------------------------ | ------------------------ |
| Phone OTP                | Email auth only for now  |
| Push/SMS notifications   | No FCM/Termii yet        |
| Vendor / rider apps      | Not separate portals     |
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

## Database deployment

Apply every file in `supabase/migrations/` in filename order, or use
`deployment/community-hub-fresh-install.sql` for an empty project. Do not replay a fresh
install over an existing database. The live project migration history was reconciled during
the December platform review.

---

## End-to-end test checklist

Use isolated resident and guard accounts in the same estate. Ask the estate manager to issue current invite codes; historical demo codes are not valid setup instructions.

- [ ] Sign up / sign in (`/login`)
- [ ] Join estate as resident with a current manager-issued invite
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
