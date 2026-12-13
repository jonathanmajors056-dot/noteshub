import assert from "node:assert/strict";
import { test } from "node:test";
import { onRequestGet as config } from "../functions/api/razorpay/config.js";
import { onRequestPost as order } from "../functions/api/razorpay/order.js";

const qa = "https://noteshub-qa.pages.dev";
const env = {
  CHECKOUT_ENABLED: "true",
  RAZORPAY_MODE: "test",
  RAZORPAY_KEY_ID: "rzp_test_fixture",
  RAZORPAY_KEY_SECRET: "fixture",
  PAYMENT_DB: {},
  PAYMENT_KV: {},
};

for (const [label, override, origin = qa] of [
  ["default", { CHECKOUT_ENABLED: undefined }],
  ["disabled", { CHECKOUT_ENABLED: "false" }],
  ["missing mode", { RAZORPAY_MODE: undefined }],
  ["missing ledger", { PAYMENT_DB: undefined }],
  ["missing KV", { PAYMENT_KV: undefined }],
  ["missing secret", { RAZORPAY_KEY_SECRET: undefined }],
  ["mixed keys", { RAZORPAY_KEY_ID: "rzp_live_fixture" }],
  ["live", { RAZORPAY_MODE: "live", RAZORPAY_KEY_ID: "rzp_live_fixture", RAZORPAY_AMOUNT: "9900",
    RAZORPAY_CURRENCY: "INR", RAZORPAY_PRODUCT_ID: "fixture", RAZORPAY_PRICE_ID: "fixture" }],
  ["production", {}, "https://noteshub-3g0.pages.dev"],
  ["lookalike", {}, "https://other-noteshub-qa.pages.dev"],
  ["insecure QA", {}, "http://noteshub-qa.pages.dev"],
]) {
  test("config and order disabled: " + label, async () => {
    for (const [path, handler, method] of [["config", config, "GET"], ["order", order, "POST"]]) {
      const request = new Request(origin + "/api/razorpay/" + path + "?payment_test=1", { method });
      const response = await handler({ env: { ...env, ...override }, request });
      assert.equal(response.status, 503);
      assert.equal(response.headers.get("cache-control"), "no-store");
      assert.deepEqual(await response.json(), { enabled: false, error: "Checkout is disabled" });
    }
  });
}

for (const origin of [qa, "https://preview.noteshub-qa.pages.dev", "http://127.0.0.1:8788"]) {
  test("opted-in Test Mode requires authentication: " + origin, async () => {
    const catalog = await config({ env, request: new Request(origin + "/api/razorpay/config") });
    assert.equal(catalog.status, 200);
    assert.deepEqual(await catalog.json(), {
      mode: "test", keyId: env.RAZORPAY_KEY_ID, productId: "test_checkout", amount: 100, currency: "INR",
    });
    const request = new Request(origin + "/api/razorpay/order", { method: "POST" });
    assert.equal((await order({ env, request })).status, 401);
  });
}
