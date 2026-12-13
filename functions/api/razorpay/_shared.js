export const TEST_PRODUCT = Object.freeze({
  id: "test_checkout",
  priceId: "test_price",
  amount: 100,
  currency: "INR",
  description: "NotesHub Test Mode checkout",
});

// The free release permits only explicitly enabled, isolated Test Mode orders.
// Keep existing-order verification, refunds and reconciliation independent.
export function checkoutEnabled(env, request) {
  if (env.CHECKOUT_ENABLED !== "true" || env.RAZORPAY_MODE !== "test") return false;
  if (!/^rzp_test_[A-Za-z0-9]+$/.test(env.RAZORPAY_KEY_ID) || !env.RAZORPAY_KEY_SECRET) return false;
  if (!env.PAYMENT_DB || !env.PAYMENT_KV || !request) return false;
  const { hostname, protocol } = new URL(request.url);
  if (hostname === "127.0.0.1" || hostname === "localhost" || hostname === "[::1]") return true;
  return protocol === "https:" && (hostname === "noteshub-qa.pages.dev" || hostname.endsWith(".noteshub-qa.pages.dev"));
}

export function getPaymentProduct(env) {
  const mode = env.RAZORPAY_MODE || "test";
  if (mode === "test") return TEST_PRODUCT;
  if (mode !== "live") return null;
  const id = typeof env.RAZORPAY_PRODUCT_ID === "string" ? env.RAZORPAY_PRODUCT_ID.trim() : "";
  const priceId = typeof env.RAZORPAY_PRICE_ID === "string" ? env.RAZORPAY_PRICE_ID.trim() : "";
  const amount = Number(env.RAZORPAY_AMOUNT);
  const currency = typeof env.RAZORPAY_CURRENCY === "string" ? env.RAZORPAY_CURRENCY.trim().toUpperCase() : "";
  if (!id || !priceId || !Number.isInteger(amount) || amount <= 0 || !/^[A-Z]{3}$/.test(currency) || String(env.RAZORPAY_KEY_ID || "").startsWith("rzp_test_")) return null;
  return Object.freeze({ id, priceId, amount, currency, description: env.RAZORPAY_DESCRIPTION || "NotesHub premium access" });
}

export function parseOrderInput(value, product) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return { ok: false, error: "Invalid order request" };
  if (!product || value.productId !== product.id) return { ok: false, error: "Unsupported product" };
  for (const field of ["amount", "currency", "receipt", "notes"]) {
    if (Object.prototype.hasOwnProperty.call(value, field)) return { ok: false, error: "Price, currency, receipt, and notes are server controlled" };
  }
  return { ok: true, product };
}

export function parseTestOrderInput(value) {
  return parseOrderInput(value, TEST_PRODUCT);
}

export function constantTimeEqual(left, right) {
  if (typeof left !== "string" || typeof right !== "string" || left.length !== right.length) return false;
  let difference = 0;
  for (let i = 0; i < left.length; i += 1) difference |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return difference === 0;
}

export function razorpayRequest(env, path, init = {}) {
  const auth = btoa(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`);
  return fetch(`https://api.razorpay.com/v1${path}`, {
    ...init,
    headers: { Authorization: `Basic ${auth}`, ...(init.headers || {}) },
  }).then(async (response) => ({ ok: response.ok, status: response.status, data: await response.json().catch(() => null) }));
}
