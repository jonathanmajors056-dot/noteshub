# NotesHub free preview release and rollback

## Infrastructure evidence, 2026-12-13

Base audited at `eedeb05`. No deployment or configuration mutation was made in this check.

| Check | Observation |
| --- | --- |
| [QA](https://noteshub-qa.pages.dev/) and [production](https://noteshub-3g0.pages.dev/) | Both HTTPS CONNECT tunnels refused by the Cloud proxy with 403 and curl exit 56, including the supported escalated attempt. Neither site returned an HTTP response. Availability and served assets remain unknown. |
| Cloudflare control plane | Same refusal for api.cloudflare.com. Wrangler 4.173.1 reported unauthenticated. No Cloudflare authentication variable names detected. Actual project IDs, production commit, deployment IDs, bindings, active Worker version and schedules remain unverified. |
| Repository records | EXECUTION_STATE.md refers to QA alias `4c9a2a2b.noteshub-qa.pages.dev`. PAYMENT_QA_REPORT.md refers to older `db952799.noteshub-qa.pages.dev`, checkout v5 on QA and v2 on production. Neither report proves the current deployment. |
| Local full-stack baseline | Wrangler 4.173.1 compiled Pages Functions and emitted 23 API routes. In-memory SQLite with foreign keys enabled applied all five SQL files twice in the order below. Both passes gave 18 tables, integrity check ok and zero foreign key violations. No remote D1 operations. |

## Restore visibility before rollout

1. Allow HTTPS to the two Pages hosts above and `api.cloudflare.com` through the approved network settings. Add only the specific deployment aliases needed when known. Use an existing authorized workstation or secure Cloudflare credentials scoped to the correct account and project. Never log secrets, print tokens or copy credentials into Git. Do not create projects or paid resources.
2. Use the locked Wrangler from the repo. In a clean directory outside the checkout, run the following in Bash, after setting `REPO` to the absolute path of the validated checkout. Confirm identity, account, project subdomains and production branch against Workers & Pages in the Cloudflare dashboard. If these are Git-integrated projects, use their configured release path and check for automatic branch deployments before any push. Do not assume a Direct Upload path is available.

```bash
set -euo pipefail
W="${REPO:?}/node_modules/.bin/wrangler"
STAGE="$(mktemp -d)"
cd "$STAGE"
"$W" whoami
"$W" pages project list
for project in noteshub-qa noteshub-3g0; do
  "$W" pages deployment list --project-name "$project" --environment production
done
```

3. Record the active full deployment ID, commit metadata, canonical URL, immutable alias, previous safe rollback ID, binding names, Worker versions, triggers and error baseline for each project in the release log. Inspect production and preview separately. Check DNS, custom domains, redirects, Worker routes, CDN cache, service workers and any active branch aliases. Compare canonical homepage and linked asset hashes with the release artifact. Do not promote if the target or previous safe version cannot be established.
4. **Check API continuity before replacing either deployment.** Static-only Pages uploads omit prior Functions. Inspect traffic for active students, pending orders, refunds, entitlements, webhook registrations, storage access and scheduled reconciliation. Prior records place Razorpay Test webhooks on both canonical hosts. The scheduler in `workers/reconcile-scheduler.js` points directly at production. Keep existing API traffic operational on a verified isolated service or use a separately verified static preview alias. Never replace an in-use backend with static HTML. Reject routing that returns SPA HTML with 200 for provider callbacks. A preview alias alone does not prove the production release.

## Static free release

Use the **separate** `tmp/free-release` directory built and tested from a clean release commit. The normal `tmp/noteshub-deploy` output at the baseline contains Functions source and QA materials. Do not upload it as the free preview. Do not run Pages deploy from the repository root. Its `wrangler.toml` names `noteshub` and includes QA D1/KV resources. The production example has placeholders.

Continue in the same isolated shell. Inspect the manifest against the reviewed release file list. Reject any private, paid, QA-only or unreviewed material, checkout code, hidden secrets, symlinks, provider scripts or external redirects. The checks below catch common packaging mistakes and do not replace review.

```bash
test -z "$(git -C "$REPO" status --porcelain)"
SHA="$(git -C "$REPO" rev-parse HEAD)"
test -f "$REPO/tmp/free-release/index.html"
test ! -L "$REPO/tmp/free-release"
cp -R "$REPO/tmp/free-release" public
test -z "$(find public ! -type f ! -type d -print)"
test -z "$(find public \( -name functions -o -name '_worker.js' -o -name 'wrangler.*' -o -name '.env*' -o -name '.dev.vars*' -o -iname '*razorpay*' -o -name 'noteshub-v2-notes.json' -o -iname '*question*bank*.pdf' \) -print)"
find public -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum > SHA256SUMS
cat SHA256SUMS
```

For confirmed Direct Upload projects only, set `QA_BRANCH` to the verified isolated QA target branch. Use a preview branch if replacing its canonical API is unsafe. Never confirm a new project prompt. Preserve the exact same staged files through both steps.

```bash
sha256sum -c SHA256SUMS
"$W" pages deploy public --project-name noteshub-qa --branch "${QA_BRANCH:?}" --commit-hash "$SHA"
```

Record the returned alias and full ID from deployment list. Check the alias and intended QA URL. Verify HTTP 200, correct content type and exact bytes for the root and assets, including each linked syllabus PDF. Test clean and returning mobile and desktop sessions, subject selection, revision, progress persistence, and absent checkout even with the legacy payment query. Confirm no exposed protected files or unwanted requests to old APIs. Verify by body and MIME type since a fallback shell may return HTTP 200. Check logs and API continuity. Stop on any mismatch.

Only after these gates pass and the verified production branch is set as `PROD_BRANCH`, run the following separately.

```bash
sha256sum -c SHA256SUMS
"$W" pages deploy public --project-name noteshub-3g0 --branch "${PROD_BRANCH:?}" --commit-hash "$SHA"
```

Repeat the QA checks on the new deployment alias and canonical production URL. Verify production branch, active deployment ID and commit in Cloudflare, record hashes and UTC timestamps, and watch the error rate. Keep checkout disabled.

## Rollback

On a wrong project, payment exposure, broken study flow, API regression or sustained new errors, halt promotion. For a preview-only deployment, withdraw the preview link and leave production unchanged. For a changed canonical site, open Cloudflare Workers & Pages → affected project → Deployments → previous verified successful **production** deployment → Rollback to this deployment. Confirm the recorded ID before acting. If that release exposed checkout, first keep order creation blocked independently at the edge while preserving webhook delivery. If no safe rollback exists, stop before promotion. Verify the restored ID, homepage hash, links and expected API responses on the canonical URL. Retain logs, hashes and incident timestamps. A Pages rollback does not restore D1, KV, R2, Worker versions or scheduled triggers. Never erase the payment ledger.

## Paid release stays separate

Follow [the cutover checklist](RAZORPAY_LIVE_CUTOVER.md) only after price approval and a real Test Mode checkout, signed webhook, refund, delayed-payment recovery, private R2 entitlement checks and managed authentication proof. Compare actual production bindings with QA for isolation. Check D1 schema against `db/payment-ledger.sql`, `db/payment-auth.sql`, `db/payment-production.sql`, `db/noteshub-dashboard.sql`, then `db/noteshub-content.sql`. Back up and test on an isolated database before any approved migration. Verify the scheduler's target, secret binding, cron, deployed version and execution history independently. Do not run the production-targeting scheduler against QA. No migrations, Worker deployments, webhook changes or payment secrets are required for the separate static artifact.
