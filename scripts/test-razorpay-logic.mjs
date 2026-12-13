import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { onRequestPost as verify } from "../functions/api/razorpay/verify.js";
import { onRequestPost as reconcile } from "../functions/api/razorpay/reconcile.js";
import { onRequestPost as reconcileJob } from "../functions/api/razorpay/reconcile-job.js";
import { getPaymentProduct } from "../functions/api/razorpay/_shared.js";
import { onRequestGet as authConfig } from "../functions/api/auth/config.js";
import { onRequestPost as supabaseBridge } from "../functions/api/auth/supabase.js";
import { authRuntimeResponse } from "../functions/api/auth/_shared.js";
import { onRequestGet as protectedContent } from "../functions/api/content/engineering-mechanics-question-bank.js";

const secret = "unit-test-razorpay-secret";
const token = "unit-test-session-token-012345678901234567890";
const orderId = "order_unit_test";
const paymentId = "pay_unit_test";

class Statement {
  constructor(db, sql) {
    this.db = db;
    this.sql = sql;
    this.values = [];
  }

  bind(...values) {
    this.values = values;
    return this;
  }

  async run() {
    return { success: true };
  }

  first() {
    return this.db.first(this.sql, this.values);
  }
}

class FakeDb {
  constructor() {
    this.batches = [];
  }

  prepare(sql) {
    return new Statement(this, sql);
  }

  async first(sql) {
    if (sql.includes("payment_sessions")) return { user_id: "user_unit_test", email: "unit@example.test" };
    if (sql.includes("FROM orders o JOIN order_subjects")) return { order_id: orderId, product_id: "test_checkout", amount: 100, currency: "INR", status: "created", user_id: "user_unit_test" };
    if (sql.includes("SELECT payment_id, status, order_id FROM payments") || sql.includes("SELECT payment_id, order_id, status FROM payments")) return { payment_id: paymentId, order_id: orderId, status: "pending" };
    throw new Error(`Unexpected fake query: ${sql}`);
  }

  async batch(statements) {
    this.batches.push(statements);
  }
}

const kv = {
  async get() { return "0"; },
  async put() {},
};

const env = { RAZORPAY_KEY_ID: "rzp_test_unit", RAZORPAY_KEY_SECRET: secret, PAYMENT_DB: new FakeDb(), PAYMENT_KV: kv };
const originalFetch = globalThis.fetch;
globalThis.fetch = async (url) => {
  if (url.endsWith(`/orders/${orderId}/payments`)) return new Response(JSON.stringify({ items: [{ id: paymentId, order_id: orderId, amount: 100, currency: "INR", status: "captured" }] }), { status: 200 });
  if (url.includes(`/orders/${orderId}`)) return new Response(JSON.stringify({ id: orderId, amount: 100, currency: "INR", status: "paid" }), { status: 200 });
  if (url.includes(`/payments/${paymentId}`)) return new Response(JSON.stringify({ id: paymentId, order_id: orderId, amount: 100, currency: "INR", status: "captured" }), { status: 200 });
  throw new Error(`Unexpected provider URL: ${url}`);
};

function request(path, body) {
  return new Request(`https://qa.example${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", cookie: `nh_session=${token}` },
    body: JSON.stringify(body),
  });
}

function verifySignature(value) {
  return createHmac("sha256", secret).update(value).digest("hex");
}

try {
  const client = readFileSync(new URL("../assets/razorpay-checkout.js", import.meta.url), "utf8");
  const protectedContentSource = readFileSync(new URL("../functions/api/content/engineering-mechanics-question-bank.js", import.meta.url), "utf8");
  const productionSchema = readFileSync(new URL("../db/payment-production.sql", import.meta.url), "utf8");
  const productionValidator = readFileSync(new URL("./validate-production-config.mjs", import.meta.url), "utf8");
  const reconciliationJob = readFileSync(new URL("../functions/api/razorpay/reconcile-job.js", import.meta.url), "utf8");
  for (const marker of ["Razorpay Checkout load timed out", "The connection timed out", "Retry access check", "max-width:900px"]) {
    if (!client.includes(marker)) throw new Error(`client recovery regression missing: ${marker}`);
  }
  for (const marker of ["PROTECTED_ASSETS.get", "reconciliation_attempts", "RAZORPAY_PRODUCT_ID", "PROTECTED_ASSETS"]) {
    const source = marker === "PROTECTED_ASSETS.get" ? protectedContentSource : marker === "reconciliation_attempts" ? productionSchema : productionValidator;
    if (!source.includes(marker)) throw new Error(`production preparation marker missing: ${marker}`);
  }
  if (!reconciliationJob.includes("x-reconciliation-job-secret")) throw new Error("reconciliation job secret boundary missing");
  const unconfiguredJob = await reconcileJob({ env, request: request("/api/razorpay/reconcile-job", {}) });
  if (unconfiguredJob.status !== 503) throw new Error(`unconfigured reconciliation job did not fail closed: ${unconfiguredJob.status}`);
  const liveProduct = getPaymentProduct({ RAZORPAY_MODE: "live", RAZORPAY_KEY_ID: "rzp_live_unit", RAZORPAY_PRODUCT_ID: "prod_unit", RAZORPAY_PRICE_ID: "price_unit", RAZORPAY_AMOUNT: "100", RAZORPAY_CURRENCY: "INR" });
  if (!liveProduct || liveProduct.id !== "prod_unit" || liveProduct.priceId !== "price_unit") throw new Error("live server catalog did not load");
  if (getPaymentProduct({ RAZORPAY_MODE: "live", RAZORPAY_KEY_ID: "rzp_test_unit", RAZORPAY_PRODUCT_ID: "prod_unit", RAZORPAY_PRICE_ID: "price_unit", RAZORPAY_AMOUNT: "100", RAZORPAY_CURRENCY: "INR" })) throw new Error("live server catalog accepted a Test Mode key");
  if (authRuntimeResponse({ RAZORPAY_MODE: "live", AUTH_MODE: "qa_password" })?.status !== 503) throw new Error("Live Mode did not block QA password auth");
  const managedEnv = { RAZORPAY_MODE: "live", AUTH_MODE: "managed", AUTH_PROVIDER: "supabase", SUPABASE_URL: "https://project.supabase.co", SUPABASE_PUBLISHABLE_KEY: "publishable_unit", PAYMENT_DB: null };
  if (authRuntimeResponse(managedEnv)?.status) throw new Error("Configured managed auth was rejected");
  const authConfigResponse = await authConfig({ env: managedEnv });
  const authConfigJson = await authConfigResponse.json();
  if (authConfigResponse.status !== 200 || authConfigJson.enabled !== true || authConfigJson.publishableKey !== "publishable_unit") throw new Error("managed auth config did not expose the public provider contract");
  const verifyBody = JSON.stringify({ razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: verifySignature(`${orderId}|${paymentId}`) });
  const verifyResponse = await verify({ env, request: request("/api/razorpay/verify", JSON.parse(verifyBody)) });
  const verifyJson = await verifyResponse.json();
  if (verifyResponse.status !== 200 || verifyJson.verified !== true) throw new Error(`verify path failed: ${verifyResponse.status} ${JSON.stringify(verifyJson)}`);
  const verifySql = env.PAYMENT_DB.batches.at(-1)?.map((statement) => statement.sql).join("\n") || "";
  if (!verifySql.includes("ON CONFLICT(payment_id)") || !verifySql.includes("status = excluded.status")) throw new Error("verify path did not normalize the existing payment row");

  env.PAYMENT_DB.batches = [];
  const reconcileResponse = await reconcile({ env, request: request("/api/razorpay/reconcile", {}) });
  const reconcileJson = await reconcileResponse.json();
  if (reconcileResponse.status !== 200 || reconcileJson.reconciled !== true) throw new Error(`reconcile path failed: ${reconcileResponse.status} ${JSON.stringify(reconcileJson)}`);
  const reconcileSql = env.PAYMENT_DB.batches.at(-1)?.map((statement) => statement.sql).join("\n") || "";
  if (!reconcileSql.includes("ON CONFLICT(payment_id)") || !reconcileSql.includes("status = excluded.status")) throw new Error("reconcile path did not normalize the existing payment row");

  const mismatchFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    if (url.includes(`/orders/${orderId}`)) return new Response(JSON.stringify({ id: "order_other", amount: 100, currency: "INR", status: "paid" }), { status: 200 });
    if (url.includes(`/payments/${paymentId}`)) return new Response(JSON.stringify({ id: paymentId, order_id: orderId, amount: 100, currency: "INR", status: "captured" }), { status: 200 });
    throw new Error(`Unexpected mismatch provider URL: ${url}`);
  };
  const mismatchResponse = await verify({ env, request: request("/api/razorpay/verify", JSON.parse(verifyBody)) });
  const mismatchJson = await mismatchResponse.json();
  if (mismatchResponse.status !== 409 || !/match the server-controlled order/i.test(mismatchJson.error)) throw new Error(`provider identity mismatch was accepted: ${mismatchResponse.status} ${JSON.stringify(mismatchJson)}`);
  globalThis.fetch = mismatchFetch;

  const externalDb = {
    identityReady: false,
    prepare(sql) { return new Statement(this, sql); },
    async first(sql) {
      if (sql.includes("payment_external_identities")) return this.identityReady ? { user_id: "supabase_user_unit", email: "student@example.test" } : null;
      return null;
    },
    async batch() { this.identityReady = true; },
  };
  const bridgeEnv = { ...managedEnv, PAYMENT_DB: externalDb };
  globalThis.fetch = async (url) => {
    if (String(url).endsWith("/auth/v1/user")) return new Response(JSON.stringify({ id: "12345678-1234-4234-8234-123456789012", email: "student@example.test" }), { status: 200 });
    throw new Error(`Unexpected managed-auth URL: ${url}`);
  };
  const bridgeResponse = await supabaseBridge({ env: bridgeEnv, request: request("/api/auth/supabase", { accessToken: "managed-access-token-0123456789" }) });
  if (bridgeResponse.status !== 200 || !(bridgeResponse.headers.get("set-cookie") || "").startsWith("nh_session=")) throw new Error(`Supabase auth bridge failed: ${bridgeResponse.status}`);

  const contentDb = {
    prepare(sql) { return new Statement(this, sql); },
    async first(sql) {
      if (sql.includes("payment_sessions")) return { user_id: "user_unit_test", email: "unit@example.test" };
      if (sql.includes("FROM entitlements")) return { entitlement_id: "entitlement_unit" };
      return null;
    },
  };
  const r2Response = await protectedContent({ env: { PAYMENT_DB: contentDb, PROTECTED_ASSETS: { async get(key) { if (key !== "DBATU_Engineering_Mechanics_Question_Bank_60.pdf") return null; return { body: new Response("r2-pdf").body, httpMetadata: { contentType: "application/pdf", contentDisposition: 'attachment; filename="DBATU_Engineering_Mechanics_Question_Bank_60.pdf"' } }; } } }, request: new Request("https://qa.example/api/content/engineering-mechanics-question-bank", { headers: { cookie: `nh_session=${token}` } }) });
  if (r2Response.status !== 200 || (await r2Response.text()) !== "r2-pdf" || r2Response.headers.get("content-type") !== "application/pdf") throw new Error(`R2 protected delivery failed: ${r2Response.status}`);

  console.log(JSON.stringify({ passed: ["verify normalizes existing payment status", "reconcile normalizes existing payment status", "provider response identity mismatch fails closed", "client checkout timeout and recovery controls present", "R2 and production cutover guards present", "R2 protected delivery uses the private object binding", "live server catalog is explicit and rejects Test Mode keys", "Live Mode blocks QA password authentication", "managed auth requires configured Supabase bindings", "Supabase auth bridge validates provider identity and creates a payment session", "reconciliation job fails closed without its scheduler secret"] }));
} finally {
  globalThis.fetch = originalFetch;
}
