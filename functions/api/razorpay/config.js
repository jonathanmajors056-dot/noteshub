import { json } from "../auth/_shared.js";
import { getPaymentProduct } from "./_shared.js";

export async function onRequestGet({ env }) {
  const product = getPaymentProduct(env);
  if (!product || !env.RAZORPAY_KEY_ID) return json({ error: "Payment catalog is not configured" }, 503);
  return json({ mode: env.RAZORPAY_MODE === "live" ? "live" : "test", keyId: env.RAZORPAY_KEY_ID, productId: product.id, amount: product.amount, currency: product.currency });
}
