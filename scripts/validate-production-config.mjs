import process from "node:process";

const required = [
  "RAZORPAY_MODE",
  "AUTH_MODE",
  "AUTH_PROVIDER",
  "SUPABASE_URL",
  "SUPABASE_PUBLISHABLE_KEY",
  "RAZORPAY_KEY_ID",
  "RAZORPAY_KEY_SECRET",
  "RAZORPAY_WEBHOOK_SECRET",
  "RAZORPAY_PRODUCT_ID",
  "RAZORPAY_PRICE_ID",
  "RAZORPAY_AMOUNT",
  "RAZORPAY_CURRENCY",
  "PAYMENT_KV",
  "PAYMENT_DB",
  "PROTECTED_ASSETS",
  "RECONCILIATION_JOB_SECRET",
];

const missing = required.filter((name) => !process.env[name]);
const keyId = process.env.RAZORPAY_KEY_ID || "";
const amount = Number(process.env.RAZORPAY_AMOUNT || 0);
const currency = process.env.RAZORPAY_CURRENCY || "";
const failures = [...missing.map((name) => `${name} is missing`)];

if (keyId.startsWith("rzp_test_")) failures.push("RAZORPAY_KEY_ID is a Test Mode key");
if (process.env.RAZORPAY_MODE !== "live") failures.push("RAZORPAY_MODE must be live for production");
if (process.env.AUTH_MODE !== "managed") failures.push("AUTH_MODE must be managed for production");
if (process.env.AUTH_PROVIDER !== "supabase") failures.push("AUTH_PROVIDER must be supabase for the reviewed managed-auth adapter");
try {
  if (new URL(process.env.SUPABASE_URL || "").protocol !== "https:") failures.push("SUPABASE_URL must use HTTPS");
} catch {
  failures.push("SUPABASE_URL must be a valid HTTPS URL");
}
if (!Number.isInteger(amount) || amount <= 0) failures.push("RAZORPAY_AMOUNT must be a positive integer in minor currency units");
if (!/^[A-Z]{3}$/.test(currency)) failures.push("RAZORPAY_CURRENCY must be a three-letter ISO currency code");

if (failures.length) {
  console.error(JSON.stringify({ ok: false, failures }));
  process.exitCode = 1;
} else {
  console.log(JSON.stringify({ ok: true, productId: process.env.RAZORPAY_PRODUCT_ID, amount, currency, protectedAssetsBinding: true }));
}
