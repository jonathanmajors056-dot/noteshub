# NotesHub checkout decision — 13 December 2026

**Keep public checkout disabled.** This decision covers the proposed free release. Existing deployed behavior remains unverified.

## Pricing evidence

The Pages catalog in `functions/api/razorpay/_shared.js` assigns 100 paise (₹1) to the Test Mode product `test_checkout`. The Live catalog reads a server-supplied product, price ID, amount and currency. The repository provides no authoritative approval for ₹99 or ₹1 as a Live price. Both public config probes returned proxy CONNECT 403, including the approved retry. No origin response was observed. No Razorpay, Cloudflare or Supabase runtime variable names were present in this shell.

## Free release behavior

Pages config and new orders return HTTP 503 with no payment metadata by default. The gate ignores client query flags and refuses Live Mode even with complete catalog fields. The historical Next.js order route already returns HTTP 410. Existing signed webhooks, refunds, reconciliation and protected downloads retain their own checks so that previously purchased access can still be serviced.

For an isolated QA run only, set `CHECKOUT_ENABLED=true`, `RAZORPAY_MODE=test`, matching Razorpay Test credentials and separate QA D1/KV bindings. Use HTTPS on noteshub-qa.pages.dev or its preview subdomains, or local loopback. Remove the enable flag to disable new orders. Do not copy QA bindings into production.

## Local evidence and remaining gates

- Node 24.14.0 passed all 14 cases in `node --test scripts/test-checkout-gate.mjs`. These include disabled, misconfigured and Live cases, host restrictions, QA pricing and an unauthenticated order rejection.
- `node scripts/test-razorpay-logic.mjs` passed the existing simulated checks for payment verification, recovery, protected content, managed authentication and reconciliation.
- No real Test Mode checkout or production transaction was performed. The prior PAYMENT_QA_REPORT.md contains conflicting QA webhook registration observations. Recheck provider destinations and supported events before QA transactions.
- Paid launch requires owner-confirmed catalog and price, a reviewed change to the Live gate, managed sign-in, completed provider Test Mode transactions including cancellation and recovery, private R2 delivery, independently verified production bindings, scheduler runs and refund/replay evidence. The configuration validator alone cannot authorize launch.
