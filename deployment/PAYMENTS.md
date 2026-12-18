# Wallet payment deployment

The app initializes and verifies Paystack transactions through `verify-paystack-topup`.
The function verifies Supabase authentication itself, uses the database-selected membership,
records a server-generated reference, verifies the exact NGN amount with Paystack, and calls
`credit_verified_paystack_topup`. Crediting is transactional and idempotent.

## Current deployment requirement

On 16 December 2026, the live endpoint returned HTTP 404. The current CLI login returns
HTTP 403 when listing this project's functions. Database access alone cannot deploy an Edge
Function. Sign the CLI into an authorized account first; do not commit access tokens or keys.

```sh
supabase login
supabase functions deploy verify-paystack-topup --project-ref bfybeukwfttfqgnjshgf
```

Set `PAYSTACK_SECRET_KEY` in this project's Supabase function secrets. Set the matching
`VITE_PAYSTACK_PUBLIC_KEY` in Vercel and redeploy the app. Use test keys and test transactions
for acceptance testing; never put the secret key in a `VITE_` variable or source control.
Supabase supplies the function's project URL, anon key, and service-role key at runtime.

Verify that an authenticated request with an invalid reference returns HTTP 400 rather than 404. Then use a Paystack test payment to verify initialization, credit, duplicate callbacks,
and wallet history. Do not fund a real account merely to run a platform check.

Meeting transcription runs through the app server and separately requires
`SUPABASE_SERVICE_ROLE_KEY` and `HUGGINGFACE_API_KEY` in Vercel. The optional legacy
`transcribe-meeting` Edge Function is not used by the current app transcription hook.

## Resident wallet update — 18 December 2026

The supplied live public key is configured in the ignored local `.env.local`.
No secret key was written to application source or client environment variables.
The CLI still returns HTTP 403 when listing functions for this project, so the
verification function and its live secret could not be configured in this session.
An authorized Supabase account must deploy the existing function and set its
`PAYSTACK_SECRET_KEY`; the matching public key must also be set in the hosting
provider and the app redeployed before online funding can be accepted.
No live charge was made. Rotate the secret supplied in chat before production use.
