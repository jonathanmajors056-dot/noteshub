import { json } from "../auth/_shared.js";
import { checkoutEnabled, getPaymentProduct } from "./_shared.js";

export async function onRequestGet({ env, request }) {
  if (!checkoutEnabled(env, request)) return json({ enabled: false, error: "Checkout is disabled" }, 503);
  const product = getPaymentProduct(env);
  if (!product || !env.RAZORPAY_KEY_ID) return json({ error: "Payment catalog is not configured" }, 503);
  return json({ mode: env.RAZORPAY_MODE === "live" ? "live" : "test", keyId: env.RAZORPAY_KEY_ID, productId: product.id, amount: product.amount, currency: product.currency });
}
