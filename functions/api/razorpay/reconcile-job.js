import { getPaymentProduct, constantTimeEqual, razorpayRequest } from "./_shared.js";
import { recordAttempt } from "./reconcile.js";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

export async function onRequestPost(context) {
  const { env, request } = context;
  const jobSecret = env.RECONCILIATION_JOB_SECRET;
  if (!jobSecret) return json({ error: "Reconciliation job is not configured" }, 503);
  if (!constantTimeEqual(request.headers.get("x-reconciliation-job-secret") || "", jobSecret)) return json({ error: "Unauthorized" }, 401);
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET || !env.PAYMENT_DB) return json({ error: "Reconciliation job is not configured" }, 503);
  const product = getPaymentProduct(env);
  if (!product) return json({ error: "Payment catalog is not configured" }, 503);

  const rows = await env.PAYMENT_DB.prepare("SELECT o.order_id, o.product_id, o.amount, o.currency, o.status, os.user_id FROM orders o JOIN order_subjects os ON os.order_id = o.order_id WHERE o.product_id = ?1 AND o.status IN ('created', 'pending', 'authorized') ORDER BY o.created_at ASC LIMIT 50").bind(product.id).all();
  const summary = { scanned: rows.results.length, captured: 0, pending: 0, rejected: 0, errors: 0 };

  for (const order of rows.results) {
    if (order.amount !== product.amount || order.currency !== product.currency) {
      summary.rejected += 1;
      await recordAttempt(env, { orderId: order.order_id, userId: order.user_id, outcome: "rejected", providerStatus: "catalog_mismatch" });
      continue;
    }
    const provider = await razorpayRequest(env, `/orders/${encodeURIComponent(order.order_id)}/payments`);
    if (!provider.ok || !provider.data) {
      summary.errors += 1;
      await recordAttempt(env, { orderId: order.order_id, userId: order.user_id, outcome: "provider_error", providerStatus: String(provider.status) });
      continue;
    }
    const payments = Array.isArray(provider.data.items) ? provider.data.items : [];
    const captured = payments.find((payment) => typeof payment?.id === "string" && payment.order_id === order.order_id && payment.status === "captured" && payment.amount === product.amount && payment.currency === product.currency);
    if (!captured) {
      summary.pending += 1;
      await recordAttempt(env, { orderId: order.order_id, userId: order.user_id, outcome: "pending", providerStatus: payments[0]?.status || order.status });
      continue;
    }
    const existing = await env.PAYMENT_DB.prepare("SELECT payment_id, order_id, status FROM payments WHERE payment_id = ?1").bind(captured.id).first();
    if ((existing?.order_id && existing.order_id !== order.order_id) || existing?.status === "refunded") {
      summary.rejected += 1;
      await recordAttempt(env, { orderId: order.order_id, userId: order.user_id, outcome: "rejected", providerStatus: existing?.status === "refunded" ? "refunded" : "payment_order_mismatch", paymentId: captured.id });
      continue;
    }
    const now = new Date().toISOString();
    try {
      await env.PAYMENT_DB.batch([
        env.PAYMENT_DB.prepare("INSERT INTO payments (payment_id, order_id, product_id, amount, currency, status, source, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, 'captured', 'reconciliation_job', ?6, ?6) ON CONFLICT(payment_id) DO UPDATE SET status = 'captured', updated_at = excluded.updated_at, source = CASE WHEN payments.source = 'webhook' THEN payments.source ELSE excluded.source END").bind(captured.id, order.order_id, product.id, captured.amount, captured.currency, now),
        env.PAYMENT_DB.prepare("UPDATE orders SET status = 'paid' WHERE order_id = ?1").bind(order.order_id),
        env.PAYMENT_DB.prepare("INSERT INTO entitlements (entitlement_id, payment_id, product_id, subject_id, status, granted_at) VALUES (?1, ?2, ?3, ?4, 'active', ?5) ON CONFLICT(payment_id) DO UPDATE SET subject_id = excluded.subject_id, status = 'active', granted_at = excluded.granted_at, revoked_at = NULL").bind(crypto.randomUUID(), captured.id, product.id, order.user_id, now),
      ]);
      summary.captured += 1;
      await recordAttempt(env, { orderId: order.order_id, userId: order.user_id, outcome: "captured", providerStatus: "captured", paymentId: captured.id });
    } catch {
      summary.errors += 1;
      await recordAttempt(env, { orderId: order.order_id, userId: order.user_id, outcome: "ledger_error", paymentId: captured.id });
    }
  }
  return json({ ok: true, ...summary });
}
