import { getPaymentProduct, parseOrderInput } from "./_shared.js";
import { requireAuth } from "../auth/_shared.js";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

export async function onRequestPost(context) {
  const { env, request } = context;
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
    return json({ error: "Razorpay is not configured" }, 503);
  }
  const product = getPaymentProduct(env);
  if (!product) return json({ error: "Payment catalog is not configured" }, 503);
  if (!env.PAYMENT_KV || !env.PAYMENT_DB) return json({ error: "Payment ledger is not configured" }, 503);
  const auth = await requireAuth(context);
  if (auth.response) return auth.response;
  const clientIp = request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "anonymous";
  const rateKey = `rate:order:${clientIp}:${Math.floor(Date.now() / 60_000)}`;
  const rateCount = Number(await env.PAYMENT_KV.get(rateKey) || 0);
  if (rateCount >= 10) return json({ error: "Too many order attempts" }, 429);
  await env.PAYMENT_KV.put(rateKey, String(rateCount + 1), { expirationTtl: 120 });
  const idempotencyKey = request.headers.get("idempotency-key")?.trim();
  if (!idempotencyKey || !/^[A-Za-z0-9_-]{8,128}$/.test(idempotencyKey)) return json({ error: "A valid Idempotency-Key header is required" }, 400);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid JSON body" }, 400);
  }

  const parsed = parseOrderInput(body, product);
  if (!parsed.ok) {
    return json({ error: parsed.error }, 400);
  }
  const existingOrder = await env.PAYMENT_DB.prepare("SELECT o.order_id AS id, o.amount, o.currency, o.status, o.product_id AS productId, os.user_id AS userId FROM orders o JOIN order_subjects os ON os.order_id = o.order_id WHERE o.idempotency_key = ?1").bind(idempotencyKey).first();
  if (existingOrder) {
    if (existingOrder.userId !== auth.user.userId) return json({ error: "That idempotency key belongs to another account" }, 409);
    return json({ id: existingOrder.id, amount: existingOrder.amount, currency: existingOrder.currency, status: existingOrder.status, productId: existingOrder.productId, duplicate: true });
  }
  const owned = await env.PAYMENT_DB.prepare("SELECT entitlement_id FROM entitlements WHERE subject_id = ?1 AND product_id = ?2 AND status = 'active' LIMIT 1").bind(auth.user.userId, product.id).first();
  if (owned) return json({ error: "This product is already owned", alreadyOwned: true, productId: product.id }, 409);

  const providerAuth = btoa(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`);
  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${providerAuth}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: product.amount,
      currency: product.currency,
      receipt: `noteshub_${Date.now()}_${crypto.randomUUID().slice(0, 8)}`,
      notes: { product_id: product.id, price_id: product.priceId },
    }),
  });

  if (!response.ok) {
    return json({ error: "Razorpay order creation failed" }, response.status);
  }

  const data = await response.json();
  if (!data || typeof data.id !== "string" || !/^order_[A-Za-z0-9_-]{4,80}$/.test(data.id) || !["created", "attempted", "paid"].includes(data.status) || data.amount !== product.amount || data.currency !== product.currency) {
    return json({ error: "Razorpay returned an invalid order" }, 502);
  }
  const orderRecord = { id: data.id, amount: data.amount, currency: data.currency, status: data.status, productId: product.id, priceId: product.priceId };
  try {
    await env.PAYMENT_DB.batch([
      env.PAYMENT_DB.prepare("INSERT INTO orders (order_id, idempotency_key, product_id, amount, currency, status, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)").bind(data.id, idempotencyKey, product.id, data.amount, data.currency, data.status, new Date().toISOString()),
      env.PAYMENT_DB.prepare("INSERT INTO order_subjects (order_id, user_id, created_at) VALUES (?1, ?2, ?3)").bind(data.id, auth.user.userId, new Date().toISOString()),
    ]);
  } catch {
    const racedOrder = await env.PAYMENT_DB.prepare("SELECT o.order_id AS id, o.amount, o.currency, o.status, o.product_id AS productId, os.user_id AS userId FROM orders o JOIN order_subjects os ON os.order_id = o.order_id WHERE o.idempotency_key = ?1").bind(idempotencyKey).first();
    if (racedOrder && racedOrder.userId === auth.user.userId) return json({ id: racedOrder.id, amount: racedOrder.amount, currency: racedOrder.currency, status: racedOrder.status, productId: racedOrder.productId, duplicate: true });
    return json({ error: "Payment ledger write failed" }, 503);
  }
  return json(orderRecord);
}
