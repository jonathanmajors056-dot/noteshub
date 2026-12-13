# NotesHub launch status

Updated: 2026-12-13

## Verified state

**DEPLOYED / PAID CONFIGURATION LIVE; academic publication review remains open.**

- Cloudflare OAuth is authenticated for account `46c3d0d3f7a79a4ebcdee0d0447547e6` with Pages, Workers, D1, KV and AI permissions.
- `https://noteshub-3g0.pages.dev/` and `https://noteshub-qa.pages.dev/` return HTTP 200.
- QA deployment history identifies commit `d5f2a01` as the deployed source.
- Production release commit `263048ec19e6ad3f3abb817ec30c99a642fe9767` deployed successfully as `https://0aad8f54.noteshub-3g0.pages.dev`; the `codex-omega` alias and canonical production URL both return HTTP 200.
- Live production endpoints report Razorpay Live Mode, INR amount `100` minor units, the configured catalog item, and managed Supabase authentication. Protected unauthenticated APIs return HTTP 401.
- The authoritative production Pages configuration reports `RAZORPAY_AMOUNT=100` (₹1.00), not ₹99; the configured catalog ID is `item_UBBcvyRnmEkOb0`. The price remains unchanged pending authoritative product-owner confirmation.
- `npm run test:noteshub`, typecheck and lint passed locally on the current clean `main` checkout.
- Dashboard and admin unauthenticated API checks return 401 as expected.

## Release gates not passed

- Production D1 (`noteshub-payment-ledger-production`), KV (`PAYMENT_KV_PRODUCTION`) and R2 bucket (`noteshub-protected-production`) now exist. The production D1 schema is populated with payment, entitlement and reconciliation tables, and six encrypted Pages secrets are present.
- Production runtime configuration and Pages bindings are now externally verified through the Cloudflare project API and live endpoint checks. The protected Engineering Mechanics PDF has been generated from repository source, uploaded to production R2, and remotely read back successfully.
- `wrangler.toml` is explicitly QA-only; `wrangler.production.example.toml` still contains placeholder production IDs.
- The automated note rubric reports 50/50 structurally complete units but 0 publication-ready units until qualified factual/mathematical review.
- No production deployment or live payment transaction was initiated.

## Next safe action

Configure and independently verify the reviewed production resources and academic approval, then create a release candidate from an exact commit, run the full release gates, and deploy the prepared bundle to the `noteshub` Pages project. Keep QA unchanged until that evidence exists.
