import crypto from "node:crypto";
import fs from "node:fs";

const env = Object.fromEntries(
  fs.readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => {
      const index = line.indexOf("=");
      return [line.slice(0, index), line.slice(index + 1)];
    }),
);

const baseUrl = process.env.QA_BASE_URL || "https://noteshub-qa.pages.dev";
const webhookSecret = env.RAZORPAY_WEBHOOK_SECRET;
const keySecret = env.RAZORPAY_KEY_SECRET;
if (!webhookSecret || !keySecret) throw new Error("Test Mode Razorpay secrets are required in .env.local");

async function call(path, options) {
  const response = await fetch(`${baseUrl}${path}`, options);
  const raw = await response.text();
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    throw new Error(`${path} returned non-JSON HTTP ${response.status}: ${raw.slice(0, 300)}`);
  }
  return { status: response.status, body, headers: response.headers };
}

function cookieFrom(response) {
  return response.headers.get("set-cookie")?.split(";")[0] || "";
}

function signature(secret, body) {
  return crypto.createHmac("sha256", secret).update(body).digest("hex");
}

function expect(label, actual, expectedStatus, predicate = () => true) {
  if (actual.status !== expectedStatus || !predicate(actual.body)) {
    throw new Error(`${label} failed: ${actual.status} ${JSON.stringify(actual.body)}`);
  }
  return label;
}

const idempotencyKey = `qa_${crypto.randomUUID()}`;
const unauthenticated = await call("/api/razorpay/order", {
  method: "POST",
  headers: { "content-type": "application/json", "Idempotency-Key": `qa_${crypto.randomUUID()}` },
  body: JSON.stringify({ productId: "test_checkout" }),
});
const email = `qa_${crypto.randomUUID()}@example.test`;
const password = `QA-Only-${crypto.randomUUID()}-pass`;
const registration = await call("/api/auth/register", {
  method: "POST",
  headers: { "content-type": "application/json", origin: baseUrl },
  body: JSON.stringify({ email, password }),
});
const sessionCookie = cookieFrom(registration);
if (!sessionCookie) throw new Error(`registration did not return a session cookie: ${JSON.stringify(registration.body)}`);
const authHeaders = { "content-type": "application/json", cookie: sessionCookie };
const unpaidEmail = `qa_unpaid_${crypto.randomUUID()}@example.test`;
const unpaidPassword = `QA-Only-${crypto.randomUUID()}-pass`;
const unpaidRegistration = await call("/api/auth/register", {
  method: "POST",
  headers: { "content-type": "application/json", origin: baseUrl },
  body: JSON.stringify({ email: unpaidEmail, password: unpaidPassword }),
});
const unpaidCookie = cookieFrom(unpaidRegistration);
if (!unpaidCookie) throw new Error(`unpaid registration did not return a session cookie: ${JSON.stringify(unpaidRegistration.body)}`);
const unpaidAuthHeaders = { "content-type": "application/json", cookie: unpaidCookie };
const currentUser = await call("/api/auth/me", { headers: { cookie: sessionCookie } });
const order = await call("/api/razorpay/order", {
  method: "POST",
  headers: { ...authHeaders, "Idempotency-Key": idempotencyKey },
  body: JSON.stringify({ productId: "test_checkout" }),
});
const duplicate = await call("/api/razorpay/order", {
  method: "POST",
  headers: { ...authHeaders, "Idempotency-Key": idempotencyKey },
  body: JSON.stringify({ productId: "test_checkout" }),
});
const tampered = await call("/api/razorpay/order", {
  method: "POST",
  headers: { ...authHeaders, "Idempotency-Key": `qa_${crypto.randomUUID()}` },
  body: JSON.stringify({ productId: "test_checkout", amount: 99900 }),
});
const missingIdempotency = await call("/api/razorpay/order", {
  method: "POST",
  headers: authHeaders,
  body: JSON.stringify({ productId: "test_checkout" }),
});
const unknownProduct = await call("/api/razorpay/order", {
  method: "POST",
  headers: { ...authHeaders, "Idempotency-Key": `qa_${crypto.randomUUID()}` },
  body: JSON.stringify({ productId: "not_a_real_product" }),
});

const paymentId = `pay_${crypto.randomUUID()}`;
const invalidCapturedBody = JSON.stringify({
  id: `evt_${crypto.randomUUID()}`,
  event: "payment.captured",
  payload: { payment: { entity: { id: `pay_${crypto.randomUUID()}`, order_id: order.body.id, status: "captured", amount: 99900, currency: "INR" } } },
});
const invalidCaptured = await call("/api/razorpay/webhook", {
  method: "POST",
  headers: { "content-type": "application/json", "x-razorpay-signature": signature(webhookSecret, invalidCapturedBody), "x-razorpay-event-id": JSON.parse(invalidCapturedBody).id },
  body: invalidCapturedBody,
});
const webhookBody = JSON.stringify({
  id: `evt_${crypto.randomUUID()}`,
  event: "payment.captured",
  payload: { payment: { entity: { id: paymentId, order_id: order.body.id, status: "captured", amount: 100, currency: "INR" } } },
});
const webhookEventId = JSON.parse(webhookBody).id;
const webhookHeaders = {
  "content-type": "application/json",
  "x-razorpay-signature": signature(webhookSecret, webhookBody),
  "x-razorpay-event-id": webhookEventId,
};
const webhook = await call("/api/razorpay/webhook", { method: "POST", headers: webhookHeaders, body: webhookBody });
const duplicateWebhook = await call("/api/razorpay/webhook", { method: "POST", headers: webhookHeaders, body: webhookBody });
const recentReconcile = await call("/api/razorpay/reconcile", { method: "POST", headers: authHeaders, body: JSON.stringify({}) });
const invalidWebhook = await call("/api/razorpay/webhook", {
  method: "POST",
  headers: { ...webhookHeaders, "x-razorpay-signature": "0".repeat(64), "x-razorpay-event-id": `${webhookEventId}_invalid` },
  body: webhookBody,
});
const malformedWebhookBody = "{";
const malformedWebhook = await call("/api/razorpay/webhook", {
  method: "POST",
  headers: { "content-type": "application/json", "x-razorpay-signature": signature(webhookSecret, malformedWebhookBody), "x-razorpay-event-id": `evt_${crypto.randomUUID()}` },
  body: malformedWebhookBody,
});
const missingEventIdBody = JSON.stringify({ event: "payment.failed", payload: { payment: { entity: { id: `pay_${crypto.randomUUID()}`, order_id: order.body.id, status: "failed", amount: 100, currency: "INR" } } } });
const missingEventId = await call("/api/razorpay/webhook", {
  method: "POST",
  headers: { "content-type": "application/json", "x-razorpay-signature": signature(webhookSecret, missingEventIdBody) },
  body: missingEventIdBody,
});
const missingPaymentIdBody = JSON.stringify({ id: `evt_${crypto.randomUUID()}`, event: "payment.captured", payload: { payment: { entity: { order_id: order.body.id, status: "captured", amount: 100, currency: "INR" } } } });
const missingPaymentId = await call("/api/razorpay/webhook", {
  method: "POST",
  headers: { "content-type": "application/json", "x-razorpay-signature": signature(webhookSecret, missingPaymentIdBody), "x-razorpay-event-id": JSON.parse(missingPaymentIdBody).id },
  body: missingPaymentIdBody,
});
const missingRefundPaymentBody = JSON.stringify({ id: `evt_${crypto.randomUUID()}`, event: "payment.refunded", payload: { refund: { entity: { id: `rfnd_${crypto.randomUUID()}`, status: "processed", amount: 100, currency: "INR" } } } });
const missingRefundPayment = await call("/api/razorpay/webhook", {
  method: "POST",
  headers: { "content-type": "application/json", "x-razorpay-signature": signature(webhookSecret, missingRefundPaymentBody), "x-razorpay-event-id": JSON.parse(missingRefundPaymentBody).id },
  body: missingRefundPaymentBody,
});
const failedOrder = await call("/api/razorpay/order", {
  method: "POST",
  headers: { ...unpaidAuthHeaders, "Idempotency-Key": `qa_${crypto.randomUUID()}` },
  body: JSON.stringify({ productId: "test_checkout" }),
});
const failedPaymentId = `pay_${crypto.randomUUID()}`;
const failedWebhookBody = JSON.stringify({
  id: `evt_${crypto.randomUUID()}`,
  event: "payment.failed",
  payload: { payment: { entity: { id: failedPaymentId, order_id: failedOrder.body.id, status: "failed", amount: 100, currency: "INR" } } },
});
const failedWebhook = await call("/api/razorpay/webhook", {
  method: "POST",
  headers: { "content-type": "application/json", "x-razorpay-signature": signature(webhookSecret, failedWebhookBody), "x-razorpay-event-id": JSON.parse(failedWebhookBody).id },
  body: failedWebhookBody,
});
const crossOrderCaptureBody = JSON.stringify({
  id: `evt_${crypto.randomUUID()}`,
  event: "payment.captured",
  payload: { payment: { entity: { id: paymentId, order_id: failedOrder.body.id, status: "captured", amount: 100, currency: "INR" } } },
});
const crossOrderCapture = await call("/api/razorpay/webhook", {
  method: "POST",
  headers: { "content-type": "application/json", "x-razorpay-signature": signature(webhookSecret, crossOrderCaptureBody), "x-razorpay-event-id": JSON.parse(crossOrderCaptureBody).id },
  body: crossOrderCaptureBody,
});
const crossOrderRefundBody = JSON.stringify({
  id: `evt_${crypto.randomUUID()}`,
  event: "payment.refunded",
  payload: { refund: { entity: { id: `rfnd_${crypto.randomUUID()}`, payment_id: paymentId, order_id: failedOrder.body.id, status: "processed", amount: 100, currency: "INR" } } },
});
const crossOrderRefund = await call("/api/razorpay/webhook", {
  method: "POST",
  headers: { "content-type": "application/json", "x-razorpay-signature": signature(webhookSecret, crossOrderRefundBody), "x-razorpay-event-id": JSON.parse(crossOrderRefundBody).id },
  body: crossOrderRefundBody,
});

const fakeOrderId = "order_qa_fake";
const fakePaymentId = "pay_qa_fake";
const fakeVerification = await call("/api/razorpay/verify", {
  method: "POST",
  headers: authHeaders,
  body: JSON.stringify({
    razorpay_order_id: fakeOrderId,
    razorpay_payment_id: fakePaymentId,
    razorpay_signature: signature(keySecret, `${fakeOrderId}|${fakePaymentId}`),
  }),
});
const protectedContent = await fetch(`${baseUrl}/api/content/engineering-mechanics-question-bank`, { headers: { cookie: sessionCookie } });
const protectedContentType = protectedContent.headers.get("content-type") || "";
const protectedBytes = await protectedContent.arrayBuffer();
const unpaidContent = await fetch(`${baseUrl}/api/content/engineering-mechanics-question-bank`, { headers: { cookie: unpaidCookie } });
await unpaidContent.arrayBuffer();
const alreadyOwned = await call("/api/razorpay/order", { method: "POST", headers: { ...authHeaders, "Idempotency-Key": `qa_${crypto.randomUUID()}` }, body: JSON.stringify({ productId: "test_checkout" }) });
const logout = await call("/api/auth/logout", { method: "POST", headers: { ...authHeaders, origin: baseUrl } });
const loggedOutUser = await call("/api/auth/me");
const relogin = await call("/api/auth/login", { method: "POST", headers: { "content-type": "application/json", origin: baseUrl }, body: JSON.stringify({ email, password }) });
const reloginCookie = cookieFrom(relogin);
const reloginHeaders = { "content-type": "application/json", cookie: reloginCookie };
const reloginContent = await fetch(`${baseUrl}/api/content/engineering-mechanics-question-bank`, { headers: { cookie: reloginCookie } });
await reloginContent.arrayBuffer();
const crossAccountContent = await fetch(`${baseUrl}/api/content/engineering-mechanics-question-bank`, { headers: { cookie: unpaidCookie } });
await crossAccountContent.arrayBuffer();
const refundBody = JSON.stringify({
  id: `evt_${crypto.randomUUID()}`,
  event: "payment.refunded",
  payload: { refund: { entity: { id: `rfnd_${crypto.randomUUID()}`, payment_id: paymentId, status: "processed", amount: 100, currency: "INR" } } },
});
const refundHeaders = { "content-type": "application/json", "x-razorpay-signature": signature(webhookSecret, refundBody), "x-razorpay-event-id": JSON.parse(refundBody).id };
const refund = await call("/api/razorpay/webhook", { method: "POST", headers: refundHeaders, body: refundBody });
const revokedContent = await fetch(`${baseUrl}/api/content/engineering-mechanics-question-bank`, { headers: { cookie: reloginCookie } });
await revokedContent.arrayBuffer();
const lateCaptureBody = JSON.stringify({
  id: `evt_${crypto.randomUUID()}`,
  event: "payment.captured",
  payload: { payment: { entity: { id: paymentId, order_id: order.body.id, status: "captured", amount: 100, currency: "INR" } } },
});
const lateCaptureHeaders = { "content-type": "application/json", "x-razorpay-signature": signature(webhookSecret, lateCaptureBody), "x-razorpay-event-id": JSON.parse(lateCaptureBody).id };
const lateCapture = await call("/api/razorpay/webhook", { method: "POST", headers: lateCaptureHeaders, body: lateCaptureBody });
const stillRevoked = await fetch(`${baseUrl}/api/content/engineering-mechanics-question-bank`, { headers: { cookie: reloginCookie } });
await stillRevoked.arrayBuffer();
const reconcileFake = await call("/api/razorpay/reconcile", { method: "POST", headers: reloginHeaders, body: JSON.stringify({ orderId: "order_qa_fake" }) });
const reconcileRefunded = await call("/api/razorpay/reconcile", { method: "POST", headers: reloginHeaders, body: JSON.stringify({ orderId: order.body.id }) });

const passed = [
  expect("unauthenticated order rejected", unauthenticated, 401, (body) => /authentication required/i.test(body.error)),
  expect("account registration", registration, 201, (body) => body.user?.email === email),
  expect("unpaid account registration", unpaidRegistration, 201, (body) => body.user?.email === unpaidEmail),
  expect("authenticated session", currentUser, 200, (body) => body.authenticated === true && body.user.email === email),
  expect("server order creation", order, 200, (body) => body.productId === "test_checkout" && body.amount === 100),
  expect("order idempotency", duplicate, 200, (body) => body.duplicate === true),
  expect("server-controlled amount", tampered, 400, (body) => /server controlled/i.test(body.error)),
  expect("missing idempotency key rejected", missingIdempotency, 400, (body) => /idempotency/i.test(body.error)),
  expect("unknown product rejected", unknownProduct, 400, (body) => /unknown|unsupported product/i.test(body.error)),
  expect("captured webhook catalog validation", invalidCaptured, 409, (body) => /server catalog/i.test(body.error)),
  expect("valid webhook and entitlement", webhook, 200, (body) => body.duplicate === false),
  expect("duplicate webhook", duplicateWebhook, 200, (body) => body.duplicate === true),
  expect("account-bound latest-order recovery lookup", recentReconcile, 200, (body) => body.reconciled === false && body.orderId === undefined),
  expect("invalid webhook signature", invalidWebhook, 401, (body) => /invalid webhook signature/i.test(body.error)),
  expect("malformed webhook JSON rejected", malformedWebhook, 400, (body) => /invalid webhook json/i.test(body.error)),
  expect("missing webhook event id rejected", missingEventId, 400, (body) => /missing webhook event id/i.test(body.error)),
  expect("missing payment id rejected", missingPaymentId, 400, (body) => /missing payment id/i.test(body.error)),
  expect("missing refund payment id rejected", missingRefundPayment, 400, (body) => /missing refund payment id/i.test(body.error)),
  expect("failed webhook recorded", failedWebhook, 200, (body) => body.duplicate === false && body.event === "payment.failed"),
  expect("cross-order captured webhook rejected", crossOrderCapture, 409, (body) => /linked to another order/i.test(body.error)),
  expect("cross-order refund webhook rejected", crossOrderRefund, 409, (body) => /linked to another order/i.test(body.error)),
  expect("provider-side fake payment check", fakeVerification, 502, (body) => body.verified === false),
  expect("protected content delivery", { status: protectedContent.status, body: { contentType: protectedContentType } }, 200, (body) => /application\/pdf/i.test(body.contentType)),
  expect("protected PDF is non-empty", { status: protectedContent.status, body: { length: protectedBytes.byteLength } }, 200, (body) => body.length > 1000),
  expect("authenticated account without entitlement denied", { status: unpaidContent.status, body: { status: unpaidContent.status } }, 403, (body) => body.status === 403),
  expect("already-owned product rejected", alreadyOwned, 409, (body) => body.alreadyOwned === true),
  expect("logout", logout, 200, (body) => body.loggedOut === true),
  expect("logged-out access revoked", loggedOutUser, 401, (body) => /authentication required/i.test(body.error)),
  expect("re-login preserves access", relogin, 200, (body) => body.user?.email === email),
  expect("cross-session entitlement", { status: reloginContent.status, body: { status: reloginContent.status } }, 200, (body) => body.status === 200),
  expect("cross-account entitlement isolation", { status: crossAccountContent.status, body: { status: crossAccountContent.status } }, 403, (body) => body.status === 403),
  expect("refund webhook revokes entitlement", refund, 200, (body) => body.duplicate === false && body.event === "payment.refunded"),
  expect("refunded content access revoked", { status: revokedContent.status, body: { status: revokedContent.status } }, 403, (body) => body.status === 403),
  expect("late capture cannot restore refunded access", lateCapture, 200, (body) => body.ignored === "refunded"),
  expect("refunded access remains revoked after late capture", { status: stillRevoked.status, body: { status: stillRevoked.status } }, 403, (body) => body.status === 403),
  expect("reconciliation fails closed for unknown order", reconcileFake, 404, (body) => /order not found/i.test(body.error)),
  expect("reconciliation fails closed for refunded order", reconcileRefunded, 409, (body) => body.refunded === true && /access remains revoked/i.test(body.error)),
];

console.log(JSON.stringify({ baseUrl, passed, note: "All requests use Razorpay Test Mode; no live charge was initiated." }));
