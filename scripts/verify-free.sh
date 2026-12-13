#!/usr/bin/env bash
# Run from repository root with Python Playwright and Chromium installed.
set -euo pipefail
export NEXT_TELEMETRY_DISABLED=1
npm ci --no-audit --no-fund
node scripts/omega-index.mjs
python3 scripts/prepare_noteshub_deploy.py
python3 scripts/prepare_free.py
npm run test:noteshub
npm test
node --test scripts/test-checkout-gate.mjs
npm run test:razorpay:logic
python3 scripts/check-local-pages.py
npm run lint -- --quiet
npm run typecheck
npm run build
python3 -m http.server 8091 --bind 127.0.0.1 --directory tmp/free-release >tmp/free-http.log 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
curl --retry 5 --retry-connrefused -fsS http://127.0.0.1:8091/ | cmp - tmp/free-release/index.html
kill -0 "$server"
for path in api/razorpay/order functions/api/razorpay/order.js data/noteshub-v2-notes.json .env assets/razorpay-checkout.js; do
  test "$(curl -sS -o /dev/null -w '%{http_code}' "http://127.0.0.1:8091/$path")" = 404
done
python3 scripts/test-omega-browser.py http://127.0.0.1:8091/
git diff --exit-code HEAD
