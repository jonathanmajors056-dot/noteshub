import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";

const baseUrl = process.env.RAZORPAY_QA_BASE_URL || "https://noteshub-qa.pages.dev";

function loadEnvFile() {
  try {
    const text = readFileSync(".env.local", "utf8");
    for (const line of text.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)=(.*)\s*$/);
      if (match && !process.env[match[1]]) process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, "");
    }
  } catch {
    // CI supplies environment variables directly.
  }
}

loadEnvFile();
const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
if (!secret) throw new Error("RAZORPAY_WEBHOOK_SECRET is required in .env.local or the environment");
const runPrefix = `loadtest_${crypto.randomUUID().replaceAll("-", "")}_`;
const loadUserId = `${runPrefix}user`;
const loadOrderId = `order_${runPrefix}`;

function signedRequest(eventId) {
  const body = JSON.stringify({
    id: eventId,
    event: "payment.captured",
    payload: { payment: { entity: { id: `${eventId}_payment`, order_id: loadOrderId, amount: 100, currency: "INR", status: "captured" } } },
  });
  return {
    body,
    headers: {
      "content-type": "application/json",
      "x-razorpay-event-id": eventId,
      "x-razorpay-signature": createHmac("sha256", secret).update(body).digest("hex"),
    },
  };
}

async function one(prefix, index) {
  const eventId = `${runPrefix}${prefix}_${index}_${Date.now()}_${crypto.randomUUID().slice(0, 8)}`;
  const request = signedRequest(eventId);
  const started = performance.now();
  try {
    const response = await fetch(`${baseUrl}/api/razorpay/webhook`, { method: "POST", headers: request.headers, body: request.body });
    await response.arrayBuffer();
    return { status: response.status, latency: performance.now() - started };
  } catch {
    return { status: 0, latency: performance.now() - started };
  }
}

async function runLevel(level, concurrency = 25) {
  const started = performance.now();
  const results = [];
  for (let cursor = 0; cursor < level; cursor += concurrency) {
    const batch = Array.from({ length: Math.min(concurrency, level - cursor) }, (_, offset) => one(level, cursor + offset));
    results.push(...await Promise.all(batch));
  }
  const latencies = results.map((result) => result.latency).sort((a, b) => a - b);
  const percentile = (fraction) => latencies[Math.min(latencies.length - 1, Math.floor(latencies.length * fraction))] ?? 0;
  const statuses = Object.fromEntries([...new Set(results.map((result) => result.status))].map((status) => [status, results.filter((result) => result.status === status).length]));
  return {
    requests: level,
    elapsedMs: Math.round(performance.now() - started),
    requestsPerSecond: Number((level / Math.max(0.001, (performance.now() - started) / 1000)).toFixed(2)),
    p50Ms: Math.round(percentile(0.5)),
    p95Ms: Math.round(percentile(0.95)),
    maxMs: Math.round(latencies.at(-1) ?? 0),
    statuses,
  };
}

const levels = [10, 50, 100, 500, 1000];
const results = [];
function runWrangler(args, options = {}) {
  const command = `npx ${args.map((arg) => `"${String(arg).replaceAll('"', '\\"')}"`).join(" ")}`;
  return execSync(command, options);
}
function prepareRun() {
  const now = new Date().toISOString();
  const sql = [
    `INSERT INTO payment_users (user_id, email, password_salt, password_hash, created_at) VALUES ('${loadUserId}', '${loadUserId}@example.test', 'loadtest', 'loadtest', '${now}');`,
    `INSERT INTO orders (order_id, idempotency_key, product_id, amount, currency, status, created_at) VALUES ('${loadOrderId}', '${loadUserId}', 'test_checkout', 100, 'INR', 'created', '${now}');`,
    `INSERT INTO order_subjects (order_id, user_id, created_at) VALUES ('${loadOrderId}', '${loadUserId}', '${now}');`,
  ].join(" ");
  runWrangler(["wrangler", "d1", "execute", "noteshub-payment-ledger-qa", "--remote", `--command=${sql}`], { stdio: "ignore" });
}
function cleanupRun() {
  const sql = [
    `DELETE FROM entitlements WHERE payment_id LIKE '${runPrefix}%';`,
    `DELETE FROM webhook_events WHERE event_id LIKE '${runPrefix}%';`,
    `DELETE FROM payments WHERE payment_id LIKE '${runPrefix}%';`,
    `DELETE FROM order_subjects WHERE order_id = '${loadOrderId}';`,
    `DELETE FROM orders WHERE order_id = '${loadOrderId}';`,
    `DELETE FROM payment_users WHERE user_id = '${loadUserId}';`,
  ].join(" ");
  runWrangler(["wrangler", "d1", "execute", "noteshub-payment-ledger-qa", "--remote", `--command=${sql}`], { stdio: "ignore" });
  const auditSql = `SELECT (SELECT COUNT(*) FROM webhook_events WHERE event_id LIKE '${runPrefix}%') AS webhook_events, (SELECT COUNT(*) FROM payments WHERE payment_id LIKE '${runPrefix}%') AS payments, (SELECT COUNT(*) FROM entitlements WHERE payment_id LIKE '${runPrefix}%') AS entitlements, (SELECT COUNT(*) FROM orders WHERE order_id = '${loadOrderId}') AS orders, (SELECT COUNT(*) FROM payment_users WHERE user_id = '${loadUserId}') AS users;`;
  const auditRaw = runWrangler(["wrangler", "d1", "execute", "noteshub-payment-ledger-qa", "--remote", `--command=${auditSql}`, "--json"], { encoding: "utf8" });
  const audit = JSON.parse(auditRaw);
  const remaining = audit?.[0]?.results?.[0] || {};
  if (Object.values(remaining).some((value) => Number(value) !== 0)) throw new Error(`load-test cleanup failed for ${runPrefix}: ${JSON.stringify(remaining)}`);
  return { runPrefix, remaining };
}

let cleanup;
try {
  prepareRun();
  for (const level of levels) results.push(await runLevel(level));
} finally {
  cleanup = cleanupRun();
}
console.log(JSON.stringify({ baseUrl, mode: "mocked signed webhooks", results, cleanup }, null, 2));
