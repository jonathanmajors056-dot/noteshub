import { getPaymentProduct, constantTimeEqual } from "./_shared.js";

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
  const { env, request } = context;
  const secret = env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return json({ error: "Razorpay webhook is not configured" }, 503);
  const product = getPaymentProduct(env);
  if (!product) return json({ error: "Payment catalog is not configured" }, 503);

  const signature = request.headers.get("x-razorpay-signature");
  if (!signature) return json({ error: "Missing webhook signature" }, 400);

  const rawBody = await request.text();
  const expected = await hmacSha256(secret, rawBody);
  if (!constantTimeEqual(signature, expected)) {
    return json({ error: "Invalid webhook signature" }, 401);
  }

  if (!env.PAYMENT_DB) return json({ error: "Payment ledger is not configured" }, 503);
  let payload;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return json({ error: "Invalid webhook JSON" }, 400);
  }
  const event = payload?.event;
  const refundEvent = event === "payment.refunded" || event === "refund.created" || event === "refund.processed";
  if (event !== "payment.captured" && event !== "payment.failed" && !refundEvent) return json({ received: true, ignored: true });
  const eventId = request.headers.get("x-razorpay-event-id") || payload?.id;
  if (!eventId) return json({ error: "Missing webhook event id" }, 400);
  const duplicate = await env.PAYMENT_DB.prepare("SELECT event_id FROM webhook_events WHERE event_id = ?1").bind(eventId).first();
  if (duplicate) return json({ received: true, duplicate: true });
  const entity = refundEvent ? payload?.payload?.refund?.entity : payload?.payload?.payment?.entity;
  const paymentId = refundEvent ? entity?.payment_id : entity?.id;
  if (!paymentId) return json({ error: refundEvent ? "Missing refund payment id" : "Missing payment id" }, 400);
  const linkedPayment = refundEvent && paymentId ? await env.PAYMENT_DB.prepare("SELECT order_id, status FROM payments WHERE payment_id = ?1").bind(paymentId).first() : null;
  if (refundEvent && paymentId && !linkedPayment) return json({ error: "Refund payment is not linked to a ledger payment" }, 404);
  if (refundEvent && linkedPayment?.order_id && entity?.order_id && linkedPayment.order_id !== entity.order_id) return json({ error: "Refund payment is linked to another order" }, 409);
  const orderId = refundEvent ? (linkedPayment?.order_id || entity?.order_id) : entity?.order_id;
  if (!orderId) return json({ error: "Missing payment order id" }, 400);
  const order = orderId ? await env.PAYMENT_DB.prepare("SELECT o.order_id, o.product_id, o.amount, o.currency, o.status, os.user_id FROM orders o JOIN order_subjects os ON os.order_id = o.order_id WHERE o.order_id = ?1").bind(orderId).first() : null;
  const existingPayment = !refundEvent && paymentId ? await env.PAYMENT_DB.prepare("SELECT order_id, status FROM payments WHERE payment_id = ?1").bind(paymentId).first() : null;
  const now = new Date().toISOString();
  const statements = [];
  const ignoredRefundedEvent = !refundEvent && (existingPayment?.status === "refunded" || order?.status === "refunded");
  if (!refundEvent && existingPayment?.order_id && existingPayment.order_id !== orderId) return json({ error: "Payment is linked to another order" }, 409);
  const capturedMatchesCatalog = event === "payment.captured" && order && entity?.order_id === orderId && order.product_id === product.id && order.amount === product.amount && order.currency === product.currency && entity?.amount === product.amount && entity?.currency === product.currency && (!entity?.status || entity.status === "captured");
  if (event === "payment.captured" && !ignoredRefundedEvent && !capturedMatchesCatalog) return json({ error: "Captured payment does not match the server catalog" }, 409);
  if (!refundEvent && paymentId && order && !ignoredRefundedEvent) statements.push(env.PAYMENT_DB.prepare("INSERT INTO payments (payment_id, order_id, product_id, amount, currency, status, source, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?8) ON CONFLICT(payment_id) DO UPDATE SET status = excluded.status, updated_at = excluded.updated_at, source = excluded.source").bind(paymentId, orderId, product.id, entity.amount ?? 0, entity.currency ?? product.currency, entity.status ?? (event === "payment.captured" ? "captured" : "failed"), "webhook", now));
  statements.push(env.PAYMENT_DB.prepare("INSERT INTO webhook_events (event_id, event_name, payment_id, order_id, received_at) VALUES (?1, ?2, ?3, ?4, ?5)").bind(eventId, event, order && paymentId ? paymentId : null, orderId ?? null, now));
  if (!refundEvent && paymentId && order && !ignoredRefundedEvent) statements.push(env.PAYMENT_DB.prepare("UPDATE orders SET status = ?1 WHERE order_id = ?2").bind(event === "payment.captured" ? "paid" : "failed", orderId));
  if (!refundEvent && paymentId && order && event === "payment.captured" && !ignoredRefundedEvent) statements.push(env.PAYMENT_DB.prepare("INSERT INTO entitlements (entitlement_id, payment_id, product_id, subject_id, status, granted_at) VALUES (?1, ?2, ?3, ?4, 'active', ?5) ON CONFLICT(payment_id) DO UPDATE SET subject_id = excluded.subject_id, status = 'active', granted_at = excluded.granted_at, revoked_at = NULL").bind(crypto.randomUUID(), paymentId, product.id, order.user_id, now));
  if (refundEvent && paymentId && order) {
    statements.push(
      env.PAYMENT_DB.prepare("INSERT INTO refunds (refund_id, payment_id, amount, currency, status, source, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7) ON CONFLICT(refund_id) DO UPDATE SET status = excluded.status, amount = excluded.amount, source = excluded.source").bind(entity?.id ?? crypto.randomUUID(), paymentId, entity?.amount ?? 0, entity?.currency ?? product.currency, entity?.status ?? "processed", "webhook", now),
      env.PAYMENT_DB.prepare("UPDATE payments SET status = 'refunded', updated_at = ?1 WHERE payment_id = ?2").bind(now, paymentId),
      env.PAYMENT_DB.prepare("UPDATE orders SET status = 'refunded' WHERE order_id = ?1").bind(orderId),
      env.PAYMENT_DB.prepare("UPDATE entitlements SET status = 'revoked', revoked_at = ?1 WHERE payment_id = ?2 AND status = 'active'").bind(now, paymentId),
    );
  }
  try {
    await env.PAYMENT_DB.batch(statements);
  } catch {
    const raced = await env.PAYMENT_DB.prepare("SELECT event_id FROM webhook_events WHERE event_id = ?1").bind(eventId).first();
    if (raced) return json({ received: true, duplicate: true });
    return json({ error: "Webhook ledger write failed" }, 503);
  }
  return json({ received: true, duplicate: false, event, ...(ignoredRefundedEvent ? { ignored: "refunded" } : {}) });
}
