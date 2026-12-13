# NotesHub V2 execution state

Updated: 2026-12-13

## Completed

- Inspected the Next.js workspace, the existing NotesHub static bundle, subject syllabus PDFs, missing-subject catalog, auth functions, payment functions, and deployment configuration.
- Confirmed the current NotesHub shelf is a static React bundle prepared for Cloudflare Pages by `scripts/prepare_noteshub_deploy.py`.
- Confirmed first-year subject metadata is available in the bundle and official syllabus index. Existing M1 content remains preserved.
- Confirmed no uploaded or local DBATU first-year examination timetable is available in the workspace or attachment set. No exam dates are being invented.
- Rechecked the user-provided Google Drive folder and focused official DBATU search/API/sitemap routes; no verifiable first-year timetable was exposed, and the timetable-safe dashboard behavior remains correct.
- Confirmed the active payment boundary is QA/Test Mode and remains server-authorized through Pages Functions.

## Current implementation slice

- P0: add a mobile-first My Dashboard layer to the existing NotesHub shelf without replacing the working shelf or payment boundary.
- Use the existing subject/unit/PYQ data as the dashboard knowledge base; filter M1 out of new dashboard intelligence.
- Store only profile, manually verified schedule entries, unit completion, recall self-checks, bounded practice outcomes and the last studied topic in browser-local storage.
- Keep the timetable state visibly marked as manually verified / unavailable until an official timetable is supplied.
- Implemented in `assets/noteshub-v2.js` and `assets/noteshub-v2.css`; injected by `scripts/prepare_noteshub_deploy.py`.
- Added `npm run test:noteshub` static self-test and generated `NOTESHUB_V2_REPORT.md`.
- Added `scripts/audit-noteshub-content.mjs`, which verifies the prepared first-year catalog against the official subject index and local syllabus PDFs and reports 10 dashboard subjects, 50 units, 247 topic checkpoints, 16 PYQ sets and 10 local PDFs while explicitly excluding M1 from new intelligence.
- Updated the planner to rank incomplete units using saved exam-date urgency, recall signals, prerequisite order, remaining coverage, PYQ-set availability and estimated study effort; active recall is now stored per unit.
- Linked the existing entitlement-gated Engineering Mechanics 60-question bank from its dashboard card without exposing the PDF publicly.
- Added an original three-depth QA note pack for all 50 non-M1 units and rendered Rapid Revision, Exam Preparation, Deep Understanding, recall answers and practice answers inside the dashboard's unit plans.
- Added `scripts/score-noteshub-notes.mjs` and `npm run score:noteshub`: a provisional 100-point rubric completeness report for all 50 units. It intentionally scores 0 units for factual/mathematical correctness until qualified academic review.
- Kept the note pack out of the initial dashboard JavaScript: it is lazy-loaded from `/data/noteshub-v2-notes.json` in the prepared QA bundle. Production object storage/CDN migration remains pending.
- Added `functions/api/dashboard/state.js` plus `db/noteshub-dashboard.sql`: authenticated, user-scoped and bounded dashboard persistence with same-site write protection, idempotent upsert and browser-local fallback. The contract is covered by `scripts/test-noteshub-dashboard.mjs`.
- Added bounded practice-attempt persistence with deterministic spaced-review timestamps, wrong-answer planner weighting, legacy-state migration guards and a cross-reload resume cue. The prepared dashboard asset is now content-fingerprinted in `index.html` so mobile browsers do not retain an older immutable script.
- Added authenticated, same-site practice activity aggregation (`noteshub_content_signals`) without student IDs, plus an allowlisted admin signal-prioritization route and panel. The QA migration is applied; signal ingestion is optional for unauthenticated/local-only students.
- Typecheck, lint, existing tests, Razorpay logic regression, Next.js build, prepared-bundle syntax, and HTTP static smoke checks pass.

## Pending / blocked

- Official examination dates remain blocked by the missing timetable artifact and lack of a verifiable official online result.
- Independent academic verification and rubric scoring for the new note pack remain pending; the pack is isolated QA content, not a production-certified academic publication.
- The automated QA rubric report is complete but not an academic approval: 50/50 units have the required fields, the provisional ceiling is 70/100 without the 30-point factual/mathematical review, and 0 units are publication-ready.
- Durable student progress, entitlement-aware dashboard data, and content management require a production database/auth contract beyond the current static bundle.
- Applied and verified the additive `noteshub_dashboard_states` table/index migration in the existing QA D1 database. The dashboard persistence contract is deployed to QA and its live cross-session round trip has passed.
- Applied and verified the additive `noteshub_content_versions`, `noteshub_generation_jobs`, and `noteshub_content_feedback` tables plus indexes in the existing QA D1 database.
- Live QA production cross-session persistence passed with a synthetic account at `https://noteshub-qa.pages.dev/`: registration/session A save → session B login/read → session B update → session A read-back → both logouts.
- Added a protected content-control loop: allowlisted admin overview, immutable draft/version writes, quality-gated publication, bounded generation/verification queue records, and authenticated student error feedback.
- Deployed the content-control loop to QA; no AI provider, background worker, R2 note bucket, or production binding was enabled.
- Production payment launch remains blocked by the existing QA-only/Test Mode configuration and the documented R2/auth cutover requirements.
- QA production deployment is complete at `https://noteshub-qa.pages.dev/` (latest deployment `https://4c9a2a2b.noteshub-qa.pages.dev/`) with Test Mode Razorpay bindings. The public production URL remains unchanged at `https://noteshub-3g0.pages.dev/`.
- QA HTTP smoke confirms root/admin assets return 200, unauthenticated admin routes return 401, unauthenticated dashboard state returns 401, and the QA payment config reports Test Mode.
- The user-provided Google Drive folder is wired as the dashboard/nav `PYQ Papers` action: `https://drive.google.com/drive/folders/1iELomFXDjzvC90V-uDDjpljxdUhbh2MT`.
- Full deployed Razorpay QA/Test Mode harness passed all 38 checks, including protected delivery, account isolation and refund revocation; no live charge was initiated.
- Inline note-unit content-error forms are deployed; unauthenticated feedback POST safely returns 401, while authenticated submissions route into the versioned admin review tables.
- Added and applied the `noteshub_resources` metadata table/index migration. The admin UI and API support a 10 MB-bounded private-R2 upload contract with server-generated keys and D1 rollback on metadata failure; QA deliberately has no R2 binding, so uploads fail closed with 503.
- Added and applied the `noteshub_content_signals` aggregate table/index migration; deployed activity and admin-signal endpoints return 401 when unauthenticated and the local activity contract passes authenticated, validation and same-site tests.
- QA concurrency harness passed 1,660 mocked signed-webhook requests with HTTP 200; the 1,000-request level measured 55.33 requests/second, p50 404 ms, p95 512 ms, max 698 ms, and cleanup verified zero synthetic rows remained.
- Live browser verification observed the dashboard and 50 lazy-loaded note panels. After the direct action-handler repair, both pointer and keyboard activation updated Engineering Mechanics from 0/50 to 1/50 and back; ordinary unauthenticated users did not receive a Content Admin control.
- Live browser verification also passed the repaired practice path: an incorrect outcome revealed the verified answer, set the next-review timestamp, and the resume card plus missed-recall state survived reload; the mutation-aware mount restored controls after React navigation replacement.
- The official DBATU site returned HTTP 403 to direct timetable route checks in this environment; this is additional evidence that no timetable should be seeded without an uploaded or otherwise verifiable official artifact.

## Recovery checkpoint

1. Run `python scripts/prepare_noteshub_deploy.py` to rebuild the Cloudflare Pages bundle.
2. Run `npm run test:noteshub` plus typecheck, lint, and build.
3. Validate the generated bundle in a browser at `/` and exercise My Dashboard, unit completion, recall check, schedule entry, export, and reset.
4. Complete a manual browser checkout interaction if desired; the server-side QA/Test Mode harness already passes the payment and entitlement contract. Do not promote to production without explicit approval.
5. Configure a reviewed admin identity and exercise signed-in content draft/feedback flows in QA; keep the AI worker, R2 note storage and production promotion gated on review.

## Multi-machine setup checkpoint

- The private repository `jonathanmajors056-dot/noteshub` is the shared source of truth. A separate Windows checkout was created at `C:\Users\moham\Documents\ChatGPT\Noteshub`; the neighboring `NEXTUP` checkout was not changed.
- Node.js 24.14.0, npm 11.9.0, and Python 3.12.10 were verified in that checkout. `npm ci` completed and `python scripts/prepare_noteshub_deploy.py` prepared 11 PDFs (7 existing links and 4 new subjects).
- `AGENTS.md`, `HANDOFF.md`, and `scripts/noteshub-sync.ps1` define the repository instructions and fast-forward-only handoff workflow. The script never stages, commits, stashes, resets, rebases, or force-pushes.
- A published, runnable Codex Cloud environment named noteshub mounts only the private `jonathanmajors056-dot/noteshub` repository on main. Node.js 24.14.0, npm 11.9.0, Python 3.12.14, `npm ci`, NotesHub preparation (11 PDFs), static HTTP checks, `npm run test:noteshub`, `npm test`, typecheck, and the Next.js build (25 static pages) all passed on commit `cab747a`. The Cloud checkout is clean and tracks origin/main; its temporary preview server was stopped. Network access remains restricted to package manager domains plus the approved `noteshub-theta-dun.vercel.app` host; unrestricted internet is off and no secrets are configured.
- The prior failed NotesHub config was deleted after the replacement passed verification; the Cloud environment list now shows one runnable NotesHub environment. The Default environment remains unchanged, and AGI OS was not used or modified.
- Added scripts/noteshub-bootstrap.ps1, the branch-safe scripts/noteshub-sync.ps1 workflow, and npm run noteshub:local using Wrangler 4.173.1. The local Pages preview passed HTTP checks (root/PDF 200; unauthenticated dashboard/admin APIs 401).
- npm run test:noteshub, npm test, typecheck, lint, build, and npm audit all passed after dependency updates; audit reports zero vulnerabilities. The unused @sentry/nextjs dependency was removed after confirming no code imports or configuration use it.
- Preparation has been verified; no deployment or production secrets were configured.
