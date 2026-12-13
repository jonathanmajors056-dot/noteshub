# Evidence
2026-12-13 UTC. Fetched private origin/main eedeb05, clean baseline. GitHub API confirmed private repository. Linux cloud workspace lacks Windows Phone Link and the named Windows profiles. Native specialists use separate worktrees. Shared downloads and library directories empty.

- Alpha gate and price investigation in PAYMENT_RELEASE_REVIEW.md. Simulated cases only. The tracked ₹1 test amount does not establish the authorized live price. No authenticated provider transaction.
- Beta source index and correction record in OMEGA_ACADEMIC.md. Independent AI review in docs/academic-review.md. No human review or authenticated historical paper. No verified timetable.
- Gamma confirmed local Functions compilation and repeatable SQLite migrations. Cloud proxy returned CONNECT 403 for both public hosts and Cloudflare API. GitHub integration denied deployment and Actions secret metadata. Latest baseline check runs and commit statuses were empty. Remote deployment IDs and automation remain unknown.
- Local Wrangler used placeholder Request.cf metadata because the remote lookup failed. Dashboard, admin and protected content returned 401. Config and order returned 503 with checkout disabled. This does not validate deployed bindings.
- Delta verified 1366×768 and touch 360×800 Chromium, subject selection, all 55 sections, search, progress persistence and isolation, file identity, and storage and download failures. No physical Android testing.
- Integrated dfb2fd9 passed bash scripts/verify-free.sh with exit 0. npm ci installed 615 packages. Both preparations passed. Index validation counted 39 numerical checks. NotesHub, learning, student tools, 14 checkout gate tests, simulated Razorpay logic, local Pages, lint, typecheck, production build (25 pages), static exclusions and both browser profiles passed. The initial HTTP readiness probe retried while the server started. The script completed with no tracked changes. No GitHub Actions run or remote QA validation is claimed.

## Independent recovery checkpoint

- GitHub synchronization completed: local `codex/omega` was reconciled with remote OMEGA work and pushed at merge commit `2267668`.
- Codex Cloud inventory reports the saved `noteshub` environment as runnable and attached to `main`; the available app tool surface did not expose a valid cloud command-runner target, so no cloud task execution is claimed.
- Local Ollama `0.40.19` is installed, but multiple existing processes caused the loopback `/api/tags` probe to time out. A supported process restart was rejected by the terminal policy; no model task or download is claimed.
- Running `bash scripts/verify-free.sh` in this Windows workspace failed before the script started because WSL has no installed Linux distribution. No repository mutation occurred.
- Independent local Ollama recovery succeeded on loopback `127.0.0.1:11435` without downloading a model. The installed catalog included Qwen 4B/8B and Qwen Coder 7B options; `qwen3:4b-instruct` was selected for the bounded task.
- Actual repository-scoped local analysis completed through `/api/chat` in 14,962 ms: 1,142 prompt tokens, 155 generated tokens. Ollama logs confirmed CUDA on the RTX 3050 and approximately 49 generated tokens/second. The model returned structured release-risk and deterministic-check recommendations; output was advisory and not accepted as release proof.
- After synchronizing remote OMEGA work at `2267668` and local evidence at `c254c84`, `npm run test:noteshub`, typecheck, lint and diff checks all passed on clean `codex/omega`.
- Repository inspection found no `.github/workflows` directory, so no existing GitHub Actions executor is available as a remote fallback.
- Fixed `scripts/prepare_free.py` to read/write UTF-8 explicitly on Windows; free release preparation now passes.
- `scripts/test-omega-browser.py` passed against the local free release at both 1366x768 and 360x800: 11 subjects, 11 subject PDFs plus master, 55 worked sections, 18 practice sets, search, progress isolation/reload, free UI, and PDF fallback without storage.
- Free candidate deployed to QA Pages as `https://9dbbcdb1.noteshub-qa.pages.dev` with alias `https://codex-omega-free.noteshub-qa.pages.dev`; root and `/guide.json` returned 200. `/api/razorpay/config` returned 503, confirming checkout fails closed in the free candidate.
- The full Playwright verifier passed against the public free alias at 1366x768 and 360x800: 11 subjects, 11 subject PDFs plus master, 55 worked sections, 18 practice sets, search, progress isolation/reload, and PDF fallback.
- Added `.github/workflows/verify-noteshub.yml` at commit `d99350c`; it runs dependency installation, both preparation scripts, NotesHub tests, typecheck, lint and build with read-only repository permissions. The available GitHub connector/CLI could not retrieve a private workflow-run result, so no remote green status is claimed.
- The full CI-equivalent local sequence now includes `npm run build`, which passed on the synchronized branch and generated 25 static pages successfully.
