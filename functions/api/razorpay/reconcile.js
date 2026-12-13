import { getPaymentProduct, razorpayRequest } from "./_shared.js";
import { requireAuth } from "../auth/_shared.js";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

export async function recordAttempt(env, { orderId, userId, outcome, providerStatus = null, paymentId = null }) {
  if (!orderId || !userId) return;
  try {
    await env.PAYMENT_DB.prepare("INSERT INTO reconciliation_attempts (attempt_id, order_id, user_id, outcome, provider_status, payment_id, attempted_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)").bind(crypto.randomUUID(), orderId, userId, outcome, providerStatus, paymentId, new Date().toISOString()).run();
  } catch {
    // QA databases may not have the production-only audit table yet.
  }
}

export async function onRequestPost(context) {
  const { env, request } = context;
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) return json({ error: "Razorpay is not configured" }, 503);
  if (!env.PAYMENT_KV || !env.PAYMENT_DB) return json({ error: "Payment ledger is not configured" }, 503);
  const product = getPaymentProduct(env);
  if (!product) return json({ error: "Payment catalog is not configured" }, 503);
  const auth = await requireAuth(context);
  if (auth.response) return auth.response;

  const rateKey = `rate:reconcile:${auth.user.userId}:${Math.floor(Date.now() / 60_000)}`;
  const rateCount = Number(await env.PAYMENT_KV.get(rateKey) || 0);
  if (rateCount >= 20) return json({ error: "Too many recovery attempts" }, 429);
  await env.PAYMENT_KV.put(rateKey, String(rateCount + 1), { expirationTtl: 120 });

  let body;
  try { body = await request.json(); } catch { return json({ error: "Invalid JSON body" }, 400); }
  let orderId = typeof body?.orderId === "string" ? body.orderId.trim() : "";
  if (orderId && !/^order_[A-Za-z0-9_-]{4,80}$/.test(orderId)) return json({ error: "A valid Razorpay order ID is required" }, 400);

  const ledgerOrder = orderId
    ? await env.PAYMENT_DB.prepare("SELECT o.order_id, o.product_id, o.amount, o.currency, o.status, os.user_id FROM orders o JOIN order_subjects os ON os.order_id = o.order_id WHERE o.order_id = ?1 AND os.user_id = ?2").bind(orderId, auth.user.userId).first()
    : await env.PAYMENT_DB.prepare("SELECT o.order_id, o.product_id, o.amount, o.currency, o.status, os.user_id FROM orders o JOIN order_subjects os ON os.order_id = o.order_id WHERE os.user_id = ?1 AND o.status != 'refunded' ORDER BY o.created_at DESC LIMIT 1").bind(auth.user.userId).first();
  if (!ledgerOrder) return json({ error: "Order not found" }, 404);
  orderId = ledgerOrder.order_id;
  if (ledgerOrder.status === "refunded") {
    await recordAttempt(env, { orderId, userId: auth.user.userId, outcome: "rejected", providerStatus: "refunded" });
    return json({ reconciled: false, refunded: true, error: "Order was refunded; access remains revoked" }, 409);
  }
  if (ledgerOrder.product_id !== product.id || ledgerOrder.amount !== product.amount || ledgerOrder.currency !== product.currency) {
    await recordAttempt(env, { orderId, userId: auth.user.userId, outcome: "rejected", providerStatus: "catalog_mismatch" });
    return json({ error: "Order does not match the server catalog" }, 409);
  }

  const provider = await razorpayRequest(env, `/orders/${encodeURIComponent(orderId)}/payments`);
  if (!provider.ok || !provider.data) {
    await recordAttempt(env, { orderId, userId: auth.user.userId, outcome: "provider_error", providerStatus: String(provider.status) });
    return json({ reconciled: false, error: "Payment status could not be checked with Razorpay" }, 502);
  }
  const payments = Array.isArray(provider.data.items) ? provider.data.items : [];
  const captured = payments.find((payment) => typeof payment?.id === "string" && payment.order_id === orderId && payment.status === "captured" && payment.amount === product.amount && payment.currency === product.currency);
  if (!captured) {
    const pending = payments.some((payment) => payment?.order_id === orderId && ["created", "authorized", "pending"].includes(payment?.status));
    const status = pending ? "pending" : (payments[0]?.status || ledgerOrder.status);
    await recordAttempt(env, { orderId, userId: auth.user.userId, outcome: pending ? "pending" : "not_found", providerStatus: status });
    return json({ reconciled: false, pending, status });
  }

  const existing = await env.PAYMENT_DB.prepare("SELECT payment_id, order_id, status FROM payments WHERE payment_id = ?1").bind(captured.id).first();
  if (existing?.order_id !== undefined && existing.order_id !== orderId) {
    await recordAttempt(env, { orderId, userId: auth.user.userId, outcome: "rejected", providerStatus: "payment_order_mismatch", paymentId: captured.id });
    return json({ reconciled: false, error: "Payment is linked to another order" }, 409);
  }
  if (existing?.status === "refunded") {
    await recordAttempt(env, { orderId, userId: auth.user.userId, outcome: "rejected", providerStatus: "refunded", paymentId: captured.id });
    return json({ reconciled: false, refunded: true, error: "Payment was refunded; access remains revoked" }, 409);
  }
  const now = new Date().toISOString();
  const statements = [
    env.PAYMENT_DB.prepare("INSERT INTO payments (payment_id, order_id, product_id, amount, currency, status, source, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, 'captured', ?6, ?7, ?7) ON CONFLICT(payment_id) DO UPDATE SET order_id = excluded.order_id, product_id = excluded.product_id, amount = excluded.amount, currency = excluded.currency, status = excluded.status, source = CASE WHEN payments.source = 'webhook' THEN payments.source ELSE excluded.source END, updated_at = excluded.updated_at").bind(captured.id, orderId, product.id, captured.amount, captured.currency, "reconciliation", now),
    env.PAYMENT_DB.prepare("UPDATE orders SET status = 'paid' WHERE order_id = ?1").bind(orderId),
    env.PAYMENT_DB.prepare("INSERT INTO entitlements (entitlement_id, payment_id, product_id, subject_id, status, granted_at) VALUES (?1, ?2, ?3, ?4, 'active', ?5) ON CONFLICT(payment_id) DO UPDATE SET subject_id = excluded.subject_id, status = 'active', granted_at = excluded.granted_at, revoked_at = NULL").bind(crypto.randomUUID(), captured.id, product.id, auth.user.userId, now),
  ];
  try { await env.PAYMENT_DB.batch(statements); } catch {
    await recordAttempt(env, { orderId, userId: auth.user.userId, outcome: "ledger_error", paymentId: captured.id });
    return json({ reconciled: false, error: "Payment recovery could not update the ledger" }, 503);
  }
  await recordAttempt(env, { orderId, userId: auth.user.userId, outcome: "captured", providerStatus: "captured", paymentId: captured.id });
  return json({ reconciled: true, pending: false, orderId, paymentId: captured.id, fulfillment: "entitlement_granted" });
}
