import crypto from "node:crypto";

type Bucket = { count: number; resetAt: number };
const orderBuckets = new Map<string, Bucket>();

export function clientRateKey(request: Request) {
  return (
    request.headers.get("cf-connecting-ip")?.trim() ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "anonymous"
  );
}

export function allowOrderRequest(key: string, limit = 10, windowMs = 60_000) {
  const now = Date.now();
  const existing = orderBuckets.get(key);
  if (!existing || existing.resetAt <= now) {
    orderBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (existing.count >= limit) return false;
  existing.count += 1;
  return true;
}

export function razorpayAuthorization(keyId: string, keySecret: string) {
  return `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`;
}

export async function fetchRazorpayJson(path: string, keyId: string, keySecret: string) {
  const response = await fetch(`https://api.razorpay.com/v1${path}`, {
    headers: { Authorization: razorpayAuthorization(keyId, keySecret) },
    cache: "no-store",
  });
  const data = await response.json().catch(() => null);
  return { response, data: data as Record<string, unknown> | null };
}

export function verifyPaymentSignature(orderId: string, paymentId: string, signature: string, keySecret: string) {
  const expected = crypto.createHmac("sha256", keySecret).update(`${orderId}|${paymentId}`).digest("hex");
  const actual = Buffer.from(signature, "utf8");
  const expectedBuffer = Buffer.from(expected, "utf8");
  return actual.length === expectedBuffer.length && crypto.timingSafeEqual(actual, expectedBuffer);
}
