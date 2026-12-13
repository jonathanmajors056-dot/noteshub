# Razorpay Live Cutover Checklist

This checklist is intentionally preparation-only. It does not switch provider mode, modify the production deployment, or submit a payment.

## Required production bindings

Set these as server-side Cloudflare Pages/Functions secrets or bindings:

- `RAZORPAY_KEY_ID` — Live key; never expose it in the client bundle.
- `RAZORPAY_KEY_SECRET` — Live secret.
- `RAZORPAY_WEBHOOK_SECRET` — separate Live webhook secret.
- `RAZORPAY_MODE=live` — explicit mode gate; missing or non-live values fail closed in production validation.
- `AUTH_MODE=managed` — required before Live Mode; the QA password register/login path fails closed until a managed provider adapter is integrated and reviewed.
- `AUTH_PROVIDER=supabase` — selects the reviewed Supabase Auth bridge in `functions/api/auth/supabase.js`.
- `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` — server-side Cloudflare bindings used to validate the provider access token; the publishable key is safe to expose through the public auth configuration endpoint.
- `RAZORPAY_PRODUCT_ID` — server-owned paid product identifier.
- `RAZORPAY_PRICE_ID` — server-owned price/catalog identifier recorded with the order.
- `RAZORPAY_AMOUNT` — integer minor-unit price.
- `RAZORPAY_CURRENCY` — three-letter currency code.
- `PAYMENT_KV` and `PAYMENT_DB` — production-only resources.
- `PROTECTED_ASSETS` — private Cloudflare R2 bucket binding.
- `RECONCILIATION_JOB_SECRET` — random server-only secret used by the scheduled recovery endpoint.

Validate the environment before deployment:

```powershell
$env:RAZORPAY_KEY_ID = "<live-key>"
$env:RAZORPAY_MODE = "live"
$env:RAZORPAY_PRODUCT_ID = "<server-product-id>"
$env:RAZORPAY_PRICE_ID = "<server-price-id>"
$env:RAZORPAY_AMOUNT = "<minor-unit-amount>"
$env:RAZORPAY_CURRENCY = "INR"
$env:RAZORPAY_KEY_SECRET = "set-in-secret-manager"
$env:RAZORPAY_WEBHOOK_SECRET = "set-in-secret-manager"
$env:PAYMENT_KV = "production-binding"
$env:PAYMENT_DB = "production-binding"
$env:PROTECTED_ASSETS = "production-binding"
$env:RECONCILIATION_JOB_SECRET = "set-in-secret-manager"
node scripts/validate-production-config.mjs
```

The validator fails closed when a Test Mode key, missing binding, invalid amount, or invalid currency is supplied.

## Order of operations

1. Review and approve the Supabase Auth bridge, configure its Auth project and apply the updated `db/payment-auth.sql` migration. The existing learning-profile persistence is separate; see `docs/AUTH_PROVIDER_DECISION.md`.
2. Create the production paid product and record the server-side product ID and price in the environment contract.
3. Create production D1/KV resources, fill the reviewed `wrangler.production.example.toml` template, and apply `db/payment-ledger.sql`, `db/payment-auth.sql`, and `db/payment-production.sql`.
4. Create a private R2 bucket, upload `DBATU_Engineering_Mechanics_Question_Bank_60.pdf` under the exact protected asset key, and bind it as `PROTECTED_ASSETS`.
5. Create a dedicated Live webhook with a distinct secret and enable capture, failure, and refund events. Keep Test Mode and Live endpoints separate.
6. Run the deployed Test Mode regression, controlled mobile/network checks, and real Test Mode UPI/card flows.
7. Obtain explicit production deployment approval, deploy with the separate production config, perform a zero-value/read-only smoke check, and monitor webhook delivery and reconciliation logs.

The private `POST /api/razorpay/reconcile-job` endpoint scans up to 50 pending orders per run. Invoke it from a trusted scheduler with the `x-reconciliation-job-secret` header; it records captured, pending, rejected, provider-error, and ledger-error outcomes without exposing payment data in its response.

## Rollback

- Promote the last known-good production deployment.
- Disable the Live checkout entry point at the edge.
- Keep the production D1/KV/R2 data intact; do not delete ledger rows during rollback.
- Reconcile any captured-but-unentitled orders before restoring checkout.
