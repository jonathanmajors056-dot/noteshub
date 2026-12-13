import { getPaymentProduct, constantTimeEqual, razorpayRequest } from "./_shared.js";
import { requireAuth } from "../auth/_shared.js";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

function hex(bytes) {
  return [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function hmacSha256(secret, value) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return hex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value)));
}

export async function onRequestPost(context) {
  const { env } = context;
  const secret = env.RAZORPAY_KEY_SECRET;
  if (!secret) return json({ error: "Razorpay is not configured" }, 503);
  if (!env.PAYMENT_DB) return json({ error: "Payment ledger is not configured" }, 503);
  const product = getPaymentProduct(env);
  if (!product) return json({ error: "Payment catalog is not configured" }, 503);
  const auth = await requireAuth(context);
  if (auth.response) return auth.response;

  let body;
  try {
    body = await context.request.json();
  } catch {
    return json({ error: "Invalid JSON body" }, 400);
  }

  const orderId = body?.razorpay_order_id?.trim();
  const paymentId = body?.razorpay_payment_id?.trim();
  const signature = body?.razorpay_signature?.trim();
  if (!orderId || !paymentId || !signature) return json({ error: "Missing payment verification fields" }, 400);

  const expected = await hmacSha256(secret, `${orderId}|${paymentId}`);
  if (!constantTimeEqual(signature, expected)) {
    return json({ verified: false, error: "Invalid payment signature" }, 401);
  }

  const [orderResult, paymentResult] = await Promise.all([
    razorpayRequest(env, `/orders/${encodeURIComponent(orderId)}`),
    razorpayRequest(env, `/payments/${encodeURIComponent(paymentId)}`),
  ]);
  if (!orderResult.ok || !paymentResult.ok || !orderResult.data || !paymentResult.data) return json({ verified: false, error: "Payment could not be validated with Razorpay" }, 502);
  const order = orderResult.data;
  const payment = paymentResult.data;
  const ledgerOrder = await env.PAYMENT_DB.prepare("SELECT o.order_id, o.product_id, o.amount, o.currency, o.status, os.user_id FROM orders o JOIN order_subjects os ON os.order_id = o.order_id WHERE o.order_id = ?1").bind(orderId).first();
  if (!ledgerOrder || ledgerOrder.user_id !== auth.user.userId) return json({ verified: false, error: "Unknown order" }, 409);
  if (ledgerOrder.status === "refunded") return json({ verified: false, error: "Order was refunded; access remains revoked" }, 409);
  if (order.id !== orderId || payment.id !== paymentId || payment.order_id !== orderId || order.amount !== product.amount || order.currency !== product.currency || payment.amount !== order.amount || payment.currency !== order.currency) {
    return json({ verified: false, error: "Payment does not match the server-controlled order" }, 409);
  }
  if (payment.status !== "captured") return json({ verified: false, pending: true, error: "Payment is not captured yet" }, 409);
  if (ledgerOrder.product_id !== product.id || ledgerOrder.amount !== product.amount || ledgerOrder.currency !== product.currency) return json({ verified: false, error: "Order does not match the server catalog" }, 409);
  const existing = await env.PAYMENT_DB.prepare("SELECT payment_id, status, order_id FROM payments WHERE payment_id = ?1").bind(paymentId).first();
  if (existing && existing.order_id !== orderId) return json({ verified: false, error: "Payment is linked to another order" }, 409);
  if (existing?.status === "refunded") return json({ verified: false, error: "Payment was refunded; access remains revoked" }, 409);
  const now = new Date().toISOString();
  const statements = [
    env.PAYMENT_DB.prepare("INSERT INTO payments (payment_id, order_id, product_id, amount, currency, status, source, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, 'captured', ?6, ?7, ?7) ON CONFLICT(payment_id) DO UPDATE SET order_id = excluded.order_id, product_id = excluded.product_id, amount = excluded.amount, currency = excluded.currency, status = excluded.status, source = CASE WHEN payments.source = 'webhook' THEN payments.source ELSE excluded.source END, updated_at = excluded.updated_at").bind(paymentId, orderId, product.id, payment.amount, payment.currency, "checkout", now),
  ];
  statements.push(
    env.PAYMENT_DB.prepare("UPDATE orders SET status = 'paid' WHERE order_id = ?1").bind(orderId),
    env.PAYMENT_DB.prepare("INSERT INTO entitlements (entitlement_id, payment_id, product_id, subject_id, status, granted_at) VALUES (?1, ?2, ?3, ?4, 'active', ?5) ON CONFLICT(payment_id) DO UPDATE SET subject_id = excluded.subject_id, status = 'active', granted_at = excluded.granted_at, revoked_at = NULL").bind(crypto.randomUUID(), paymentId, product.id, auth.user.userId, now),
  );
  await env.PAYMENT_DB.batch(statements);
  return json({ verified: true, duplicate: Boolean(existing), orderId, paymentId, productId: product.id, priceId: product.priceId, fulfillment: "entitlement_granted" });
}
