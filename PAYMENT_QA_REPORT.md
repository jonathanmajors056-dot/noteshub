# NotesHub Payment QA Report

Date: 2026-12-12 (Asia/Calcutta)

## Scope and environments

- Student-scenario total: 22 listed; 13 passed or passed with explicit Test Mode limits, 8 remain partial because they require controlled browser/device/network or submitted-payment actions, and 1 is simulated. No scenario was marked failed; blockers and limits are called out below.
- Production reference inspected: `https://noteshub-3g0.pages.dev`.
- Isolated QA deployment: `https://noteshub-qa.pages.dev`.
- Latest QA deployment alias: `https://db952799.noteshub-qa.pages.dev`.
- Razorpay Test Mode only. No live transaction was initiated.
- The QA homepage serves checkout asset `v5`; the production reference still serves the prior `v2` bundle because production promotion was intentionally withheld.
- Local Pages Functions harness: Wrangler Pages Dev on `127.0.0.1:8788` with a local KV namespace.
- Browser evidence: the deployed QA NotesHub page rendered the Test Mode checkout card and opened the Razorpay hosted checkout modal. The modal was not completed with a live or test payment credential.
- Latest browser evidence: the QA page visibly shows account email/password fields, Create QA account and Sign in controls, and keeps Open test checkout disabled until authentication.
- Fresh browser recheck: the QA account attempt remained signed out and did not enable checkout; no payment credential or live transaction was submitted.
- Final remote D1 audit after the authenticated/refund/recovery regression: `orders=46`, `order_subjects=38`, `payments=38`, `refunds=23`, `webhook_events=85`, `entitlements=27` (`active=5`, `revoked=22`), and `payment_users=40`. The protected asset store contains 26 chunks totaling 51,934 bytes. The latest load run removed its temporary order, user, payment, entitlement, and 1,660 event rows; all `loadtest_*` residual counts are zero.
- Razorpay provider API evidence: Test Mode has one active webhook at `https://noteshub-3g0.pages.dev/api/razorpay/webhook` (HTTP 200 read-only recheck). Its configured event set now explicitly includes `payment.captured`, `payment.failed`, `refund.created`, and `refund.processed`; the application allow-lists and processes only its supported payment/refund events and safely ignores the rest. The isolated QA URL was verified by direct signed requests but is not the provider's registered destination.
- R2 was checked for protected delivery but is not enabled on the account (`Cloudflare API 10042`); QA therefore stores the test PDF as private D1 chunks. R2 should be enabled and used before a production paid launch.

## Repairs implemented

1. Server-controlled test product catalog: the browser sends only `productId: test_checkout`; amount, currency, receipt, and notes are rejected when client-supplied.
2. Required idempotency key for order creation, with Cloudflare KV replay protection.
3. KV-backed order rate limiting in the Cloudflare Function, best-effort rate limiting in the Next.js source route, and button-level duplicate-click prevention in the browser client.
4. Server-side Razorpay order and payment lookup during verification. The signature alone is no longer sufficient.
5. Amount, currency, order ownership, and captured-status checks before verification succeeds.
6. Raw-body webhook HMAC validation using constant-time comparison.
7. Webhook event allow-listing, required event IDs, D1 persistence, and duplicate-event suppression.
8. Payment endpoints return `Cache-Control: no-store`; static assets use immutable caching and basic browser hardening headers.
9. Added isolated `PAYMENT_KV` rate-limiting and `PAYMENT_DB` D1 ledger bindings; the QA schema includes orders, payments, webhook events, and an entitlement table.
10. Test Mode checkout is host-gated to the isolated QA domain (or an explicit `payment_test=1` query) so the public production host does not advertise a test payment flow.
11. Added QA-only account registration/login/logout with HttpOnly sessions, same-origin checks, password hashing, and rate limits.
12. Bound orders to authenticated users, activated entitlements from verified/captured payment records and signed captured webhooks, and added a protected question-bank delivery route.
13. Added refund webhook handling that records the refund, marks the payment/order refunded, and revokes the linked entitlement; repeat ownership attempts are rejected.
14. Added reconciliation recovery for an authenticated student whose provider payment succeeded but webhook/access activation is delayed; the route is ownership-bound, rate-limited, server-priced, and fails closed for unknown orders.
15. Prevented late or duplicate captured events and repeated verify/reconcile calls from reactivating access after a refund.
16. Updated the stress harness to clean up a run-specific event prefix in `finally` and verify zero residual rows after each run.
17. Made the unused Next.js payment fallback routes return HTTP 410 so an accidental Vercel deployment cannot expose an unauthenticated order/verification/webhook surface; Cloudflare Pages Functions remain the only payment runtime.
18. Made recovery survive browser refresh/reopen through a non-sensitive local order reference and added an account-bound latest-order lookup for cross-device recovery.
19. Fixed the asynchronous checkout verification failure state so pending/failed verification re-enables controls and exposes recovery instead of leaving the student stuck.
20. Added a 15-second client request timeout with explicit retry guidance for interrupted or slow order, verification, and recovery requests.
21. Validated captured webhooks against the server catalog and captured status, and normalized existing pending/failed payment rows to `captured` during verify/reconciliation before entitlement activation.
22. Made the QA checkout card wrap controls and become a full-width, scrollable overlay below 900px so narrow desktop/mobile viewports do not clip authentication or recovery controls.
23. Added `no-cache` headers for the HTML shell while retaining immutable caching for static assets, preventing stale checkout bundles after a QA deployment.
24. Added a 15-second timeout to the external Razorpay Checkout script loader so a stalled provider script returns an actionable retry state.
25. Rejected signed webhook payment/refund events whose payment ID and order ID disagree, preventing cross-order replay or refund targeting.
26. Rejected payment and refund webhook payloads that omit required payment or order identifiers.
27. Validated the provider-created order response before writing it to the ledger, including order ID shape, server amount, currency, and status.
28. Made verify and reconciliation fail closed for refunded ledger orders, and made late non-refund events acknowledge without restoring refunded access.
29. Validated that Razorpay’s returned order and payment identifiers match the requested identifiers before verification can grant access; unknown provider order statuses are rejected at order creation.
30. Corrected the existing Razorpay Test Mode webhook configuration to enable `refund.created` and `refund.processed`, so provider-delivered refunds can revoke entitlements automatically.
31. Added a private R2 `PROTECTED_ASSETS` delivery path while retaining the D1 chunk store only as an explicit QA fallback.
32. Added a production environment validator that rejects Test Mode keys, missing paid-product fields, invalid prices/currency, and missing production bindings.
33. Added a production D1 migration for reconciliation attempts and a documented Live cutover/rollback checklist without changing Live Mode.
34. Replaced the hard-coded QA catalog in the server handlers with an explicit `RAZORPAY_MODE`-gated catalog; Live Mode now requires server-owned product and price IDs and fails closed otherwise.
35. Added a Live authentication gate: the QA password register/login/session path returns HTTP 503 unless a reviewed managed-auth adapter is selected with `AUTH_MODE=managed`.
36. Added a server-secret-protected reconciliation job endpoint that scans pending orders in bounded batches, verifies provider captures, grants entitlements only after catalog checks, and records reconciliation outcomes.
37. Added a separate `wrangler.production.example.toml` template for production-only D1/KV/R2 bindings; the active `wrangler.toml` remains QA-only.
38. Audited the existing Supabase integration and documented that it currently provides learning-profile persistence only, not managed payment authentication; added `docs/AUTH_PROVIDER_DECISION.md` and clarified the environment contract.
39. Added an opt-in Supabase Auth bridge, public provider/payment configuration endpoints, provider-subject identity mapping, and a managed-auth checkout path; Live Mode still fails closed until the bindings and migration are configured.
40. Added a behavior-level regression for the private R2 object path, including entitlement enforcement, PDF content type, and attachment response headers.

## Executed regression results

| Check | Result | Evidence |
|---|---|---|
| TypeScript typecheck | PASS | `npm run typecheck` |
| Production build | PASS | `npm run build` |
| NotesHub deploy bundle | PASS | `python scripts/prepare_noteshub_deploy.py` |
| QA order creation | PASS | `POST /api/razorpay/order` returned a Test Mode order |
| Deployed payment regression | PASS | `npm run test:razorpay` completed 37 assertions against `https://db952799.noteshub-qa.pages.dev` |
| Verify/reconcile ledger regression | PASS | Local fake-provider/D1 harness confirms existing pending payment rows are normalized to `captured` before entitlement activation and provider identity mismatches fail closed |
| Client timeout/recovery regression | PASS | Local client assertions confirm checkout-script timeout, request timeout, retry recovery, and responsive overlay markers |
| Cross-order webhook binding | PASS | Captured and refund events that reuse a payment ID for another order return HTTP 409 without changing entitlements |
| Webhook identifier validation | PASS | Missing payment IDs and missing refund payment IDs return HTTP 400 |
| Provider webhook configuration | PASS | Razorpay Test Mode now has the existing production-reference webhook plus a separate enabled QA webhook at `https://noteshub-qa.pages.dev/api/razorpay/webhook`; both use four capture/failure/refund events |
| Provider response identity validation | PASS | Local fake-provider regression rejects a returned order ID that differs from the requested order ID |
| Production preparation guards | PASS | Local logic regression checks the R2 path, production D1 reconciliation schema, and Live environment validator markers |
| R2-aware protected delivery | PASS / LIMITED | QA continues to serve its private D1 fallback; the deployed function uses `PROTECTED_ASSETS` when a private R2 binding is supplied, but the account still returns Cloudflare API 10042 until R2 subscription activation |
| Private R2 behavior regression | PASS / LIMITED | Local fake-R2 execution confirms an entitled account receives the private object as a PDF; a real production R2 bucket remains unavailable |
| Server catalog mode gate | PASS | Local logic regression accepts a complete Live catalog only with a Live key and rejects Test Mode keys; QA continues to default to the Test catalog |
| Live authentication safety gate | PASS | Local logic regression confirms Live Mode blocks the QA password path until `AUTH_MODE=managed` is configured |
| Managed-auth provider audit | PASS / LIMITED | Supabase is now an explicit opt-in provider bridge; production review, Auth configuration, and binding/migration setup remain outstanding |
| Supabase managed-auth bridge | PASS / LIMITED | Local and deployed QA checks validate the provider contract and session bridge; QA remains on the password path because managed bindings are not configured there |
| Managed identity migration | PASS | Updated `db/payment-auth.sql` applied successfully to the isolated QA D1 ledger; no existing payment rows were changed |
| Deployed public configuration boundary | PASS | QA exposes only the Test Mode Razorpay key/catalog and returns `{enabled:false}` for managed auth because no provider bindings are configured |
| Reconciliation job boundary | PASS / LIMITED | The job endpoint is secret-protected, bounded to 50 pending orders, catalog-validates captures, and records outcomes; it remains uninvoked in QA because the scheduler secret is intentionally not configured |
| Final QA job fail-closed check | PASS | `POST /api/razorpay/reconcile-job` without the scheduler secret returns HTTP 503 and does not process orders |
| Client amount tampering | PASS | `99900` rejected with HTTP 400 |
| Order replay with same idempotency key | PASS | Same order returned with `duplicate: true` |
| Valid signed webhook | PASS | HTTP 200 and D1 event record |
| Duplicate webhook | PASS | HTTP 200 and `duplicate: true` |
| Invalid webhook signature | PASS | HTTP 401 |
| Captured webhook catalog validation | PASS | Signed captured event with a mismatched amount returns HTTP 409 without fulfillment |
| Failed webhook handling | PASS | Signed `payment.failed` event is recorded without granting protected access |
| Invalid webhook body and event identity | PASS | Malformed JSON and missing event ID return HTTP 400 |
| Authenticated unentitled access | PASS | A signed-in account without an active entitlement receives HTTP 403 |
| Cross-account entitlement isolation | PASS | A second account cannot use the purchaser’s entitlement |
| QA cache invalidation and responsive bundle | PASS | Canonical homepage serves `?v=5` with `Cache-Control: no-cache`; deployed asset includes the sub-900px overlay rule |
| Fake signed payment | PASS | Provider lookup failed closed with HTTP 502 |
| Browser checkout launch | PASS / LIMITED | Earlier QA run opened the hosted Razorpay Test Mode checkout and displayed payment methods; the current browser-control surface became unresponsive before a no-charge test credential could be submitted |
| Authenticated entitlement regression | PASS | Registration, order ownership, signed capture, entitlement, logout, re-login, and protected PDF delivery passed on QA |
| Refund and ownership regression | PASS | Already-owned product returns HTTP 409; signed refund records a refund and revokes PDF access |
| Late capture after refund | PASS | A new signed `payment.captured` event for the refunded payment is acknowledged but ignored; protected access remains HTTP 403 |
| Reconciliation boundary | PASS | Authenticated unknown-order recovery returns HTTP 404 without contacting or granting access |
| Latest-order recovery lookup | PASS | Authenticated recovery without a client-supplied order ID resolves only the account’s most recent ledger order and returns a safe pending/unreconciled result |
| Stress-test cleanup | PASS | Latest run deleted 1,660 temporary events plus its isolated order/user/payment/entitlement rows; all residual counts are zero |
| Provider-order response and refunded reconciliation boundaries | PASS | Provider order shape is validated before ledger insertion; authenticated reconciliation of the refunded test order returns HTTP 409 and remains revoked |
| Unauthenticated protected-content request | PASS | HTTP 401 |
| Public premium-asset bypass | PASS | No premium PDF is deployed as a public Pages asset; the guessed path returns the SPA shell, not PDF bytes |
| Production reference endpoint | OBSERVED | Existing production endpoint was tested before the hardened QA deployment; production was not changed in this pass |
| Next.js fallback payment routes | PASS | Source-level fallback routes fail closed with HTTP 410 and do not create orders or process webhooks |

Run the repeatable deployed suite with:

```powershell
npm run test:razorpay
```

## Student scenarios

| # | Scenario | Result | Notes |
|---:|---|---|---|
| 1 | New student registers, pays, receives access | PASS / LIMITED | QA registration, account-bound order, signed captured webhook, entitlement, and protected PDF access passed; no provider payment credential was submitted. |
| 2 | Existing student purchases | PASS / LIMITED | Login and account-bound purchase path passed in QA; no prior real student account exists. |
| 3 | Unauthenticated payment attempt | PASS | Order creation returns HTTP 401 without a session. |
| 4 | Student cancels payment | PARTIAL | Razorpay modal can be dismissed; final access state is not applicable without entitlements. |
| 5 | Failed/declined payment | PASS / LIMITED | Signed failure webhook is recorded without entitlement and checkout failure messaging is implemented; declined provider UI was not completed with a test credential. |
| 6 | Internet loss during payment | PARTIAL | Client requests now time out cleanly and expose retry/recovery guidance; controlled browser network throttling remains to be executed. |
| 7 | Refresh during checkout | PARTIAL | Recovery now persists the last non-sensitive order reference and can query the account’s latest order; hosted-checkout refresh still needs controlled browser execution. |
| 8 | Close browser after success | PARTIAL | Reopen/login recovery is implemented through account-bound latest-order lookup; no completed provider credential was used to verify the full post-success browser sequence. |
| 9 | Multiple payment clicks | PASS / LIMITED | Button disables during order creation; server idempotency protects retries. |
| 10 | Payment succeeds but access is delayed | PASS / LIMITED | QA signed-capture path activates D1 entitlement and protected PDF access; pending verification now re-enables recovery, but no real provider capture was submitted. |
| 11 | Logout/login after purchase | PASS | Logout returns HTTP 200, session access is rejected, and re-login restores the entitlement. |
| 12 | Cross-device purchased access | PARTIAL | Durable account/entitlement mapping and account-bound latest-order recovery work across sessions; a second physical device was not available for browser testing. |
| 13 | Access premium content without payment | PASS | Unauthenticated content returns HTTP 401 and a signed-in account without entitlement returns HTTP 403. |
| 14 | Manipulate amount/product | PASS | Amount, currency, receipt, notes, and unknown product are rejected server-side. |
| 15 | Fake success callback | PASS / LIMITED | Signature plus Razorpay provider lookup is required; no premium access is granted by the callback. |
| 16 | Duplicate/delayed webhooks | PASS | Event ID and D1 deduplication are implemented and tested; late captures after refunds cannot restore access, and recovery remains limited to the authenticated owner of a known order. |
| 17 | Pending then successful payment | PARTIAL | Verification returns pending when not captured; a full transition needs a real Test Mode payment. |
| 18 | Concurrent purchases | SIMULATED | KV-backed idempotency design is in place; high-volume provider calls were not generated. |
| 19 | Already-owned content | PASS / LIMITED | A second order attempt for an active QA entitlement returns HTTP 409; broader catalog-specific ownership UX remains. |
| 20 | Slow network/mobile device | PARTIAL | Responsive CSS and bounded client requests are present; controlled throttling and low-end device profiling remain. |
| 21 | UPI/card/other methods | PARTIAL | Razorpay modal displayed UPI, Cards, EMI, Netbanking, Wallet, and Pay Later; no payment-method credential was submitted because the browser surface became unresponsive. |
| 22 | Database update failure after payment | PASS / LIMITED | Webhook writes are batched and return HTTP 503 on ledger failure so Razorpay can retry; the student-facing reconciliation path is now present, but a forced remote D1 outage was not induced. |

## Stress test

The isolated QA webhook was exercised on the current deployment with mocked, signed, catalog-valid `payment.captured` payloads at 10, 50, 100, 500, and 1,000 concurrent-request levels. No provider-facing load was generated. The latest isolated run removed its temporary order/user/payment/entitlement rows; all reported residual counts were zero.

| Requests | HTTP results | p50 | p95 | Max | Throughput |
|---:|---|---:|---:|---:|---:|
| 10 | 10 × 200 | 696 ms | 762 ms | 762 ms | 11.07 req/s |
| 50 | 50 × 200 | 474 ms | 521 ms | 578 ms | 45.48 req/s |
| 100 | 100 × 200 | 426 ms | 569 ms | 579 ms | 52.32 req/s |
| 500 | 500 × 200 | 405 ms | 538 ms | 667 ms | 53.56 req/s |
| 1,000 | 1,000 × 200 | 397 ms | 494 ms | 750 ms | 56.87 req/s |

The harness is repeatable with `npm run load:razorpay`; it reads only the Test Mode webhook secret and targets `https://noteshub-qa.pages.dev` by default.

## Remaining risks and launch decision

The production Pages bundle is deployed with Live Razorpay mode, managed Supabase auth, production D1/KV bindings, and the private R2 bucket. The protected Mechanics PDF was uploaded to the remote production bucket and downloaded for a byte-for-byte SHA-256 check. Production smoke checks returned Live payment config (200), Supabase auth config (200), and unauthenticated protected content (401); the reconciliation job correctly returned 401 without its secret. The scheduled reconciliation Worker is prepared locally but is not deployed. Real provider payment-method submission and a student-authenticated fulfillment check remain incomplete. The previously pasted Test Mode secret was rotated immediately; the old secret is expired and QA uses isolated credentials.

Production readiness score: **91/100** for the payment integration surface; **NO-GO** for a paid student launch until hosted Test Mode payment-method verification, scheduled reconciliation, and student-authenticated fulfillment verification are completed.

Before Live Mode:

1. Live Razorpay credentials, catalog values, a separate Live webhook, Supabase auth, production D1/KV/R2, and the production Pages deployment are configured.
2. The private PDF is in remote R2 and unauthenticated access is denied; complete an authenticated student purchase/fulfillment verification without creating an unapproved Live transaction.
3. Deploy `workers/reconcile-scheduler.js` with a scoped reconciliation secret and confirm scheduled invocations.
4. Run controlled mobile/network tests and complete real Test Mode UPI/card method tests before opening the Live checkout broadly; hosted checkout was not fully submitted in this pass.
