# NotesHub evidence checkpoint

Updated: 2026-12-13

## Commands and results

- `npx wrangler whoami`: authenticated OAuth session; account `46c3d0d3f7a79a4ebcdee0d0447547e6`.
- `npx wrangler pages project list`: projects `noteshub` and `noteshub-qa` present.
- `npm run test:noteshub`: passed; 10 subjects, 50 units, 247 topic checkpoints, 16 PYQ sets, 50 note units.
- `npm run typecheck`: passed.
- `npm run lint -- --quiet`: passed.
- `npm run validate:production`: failed as expected with missing live secrets/bindings and non-live configuration.
- Public production and QA roots: HTTP 200.
- Unauthenticated dashboard state endpoints: HTTP 401.
- Production D1 exists and remote read-only schema inspection found payment, entitlement and reconciliation tables.
- Production KV namespace `PAYMENT_KV_PRODUCTION` and R2 bucket `noteshub-protected-production` exist.
- Production Pages metadata lists encrypted secrets: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `RECONCILIATION_JOB_SECRET`, `SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_URL`.
- The repository generator created `output/pdf/DBATU_Engineering_Mechanics_Question_Bank_60.pdf` (51,934 bytes); remote R2 upload and remote read-back for the exact protected key both succeeded.
- Production deployment from commit `263048ec19e6ad3f3abb817ec30c99a642fe9767` succeeded; deployment URL `https://0aad8f54.noteshub-3g0.pages.dev`, alias `https://codex-omega.noteshub-3g0.pages.dev`.
- Post-deployment smoke: root 200, live Razorpay config 200, managed Supabase auth config 200, unauthenticated dashboard state 401, unauthenticated protected content 401.

## Local compute

- Ollama `0.40.19` is installed, but `/api/tags` exceeded a 5-second request timeout and `ollama ps` reported no running model.
- NVIDIA GeForce RTX 3050 Laptop GPU, 6 GiB VRAM, driver 610.91; approximately 444 MiB was in use during inspection.
- System RAM: approximately 15.7 GiB.

No model was downloaded and no paid inference or live payment was initiated.
