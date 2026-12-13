(function () {
  "use strict";

  var CHECKOUT_SRC = "https://checkout.razorpay.com/v1/checkout.js";
  var user = null;
  var authConfig = null;
  var authConfigPromise = null;
  var paymentConfigPromise = null;
  var lastOrderId = null;
  try { lastOrderId = window.localStorage.getItem("noteshub_last_payment_order"); } catch {}

  function loadCheckout() {
    if (window.Razorpay) return Promise.resolve();
    return new Promise(function (resolve, reject) {
      var script = document.createElement("script");
      script.src = CHECKOUT_SRC;
      var timeout = window.setTimeout(function () {
        script.remove();
        reject(new Error("Razorpay Checkout load timed out. Check your internet and retry."));
      }, 15000);
      script.onload = function () { window.clearTimeout(timeout); resolve(); };
      script.onerror = function () { window.clearTimeout(timeout); reject(new Error("Razorpay Checkout could not be loaded")); };
      document.head.appendChild(script);
    });
  }

  function showStatus(node, message, isError) {
    node.textContent = message;
    node.dataset.state = isError ? "error" : "ok";
  }

  function getAuthConfig() {
    if (!authConfigPromise) authConfigPromise = fetch("/api/auth/config", { cache: "no-store" }).then(function (response) { return response.ok ? response.json() : { enabled: false, unavailable: true }; }).catch(function () { return { enabled: false, unavailable: true }; });
    return authConfigPromise.then(function (value) { authConfig = value; return value; });
  }

  function getPaymentConfig() {
    if (!paymentConfigPromise) paymentConfigPromise = fetch("/api/razorpay/config", { cache: "no-store" }).then(function (response) { return response.ok ? response.json() : null; }).catch(function () { return null; });
    return paymentConfigPromise;
  }

  async function requestJson(path, options) {
    var requestOptions = options || {};
    var controller = window.AbortController ? new AbortController() : null;
    var timeout = controller ? window.setTimeout(function () { controller.abort(); }, 15000) : null;
    try {
      var response = await fetch(path, controller ? Object.assign({}, requestOptions, { signal: controller.signal }) : requestOptions);
      var body = await response.json().catch(function () { return {}; });
      if (!response.ok) throw new Error(body.error || "Request failed");
      return body;
    } catch (error) {
      if (error && error.name === "AbortError") throw new Error("The connection timed out. Check your internet and retry.");
      throw error;
    } finally {
      if (timeout) window.clearTimeout(timeout);
    }
  }

  function renderAccount(wrap, status, button, reconcile) {
    var form = wrap.querySelector("[data-auth-form]");
    var signedIn = wrap.querySelector("[data-signed-in]");
    if (user) {
      form.hidden = true;
      signedIn.hidden = false;
      signedIn.textContent = "Signed in as " + user.email;
      button.disabled = false;
      reconcile.hidden = false;
      reconcile.textContent = lastOrderId ? "Retry access check" : "Check recent payment";
      return;
    }
    form.hidden = false;
    signedIn.hidden = true;
    button.disabled = true;
    showStatus(status, authConfig && authConfig.unavailable ? "Managed sign-in is not configured yet." : "Sign in to run the test purchase.", Boolean(authConfig && authConfig.unavailable));
  }

  async function authenticate(wrap, mode) {
    var status = wrap.querySelector("[data-status]");
    var email = wrap.querySelector("[data-email]").value.trim();
    var password = wrap.querySelector("[data-password]").value;
    if (!email || !password) return showStatus(status, "Enter your email and password.", true);
    var button = wrap.querySelector("[data-pay]");
    try {
      showStatus(status, mode === "register" ? "Creating your QA account…" : "Signing you in…", false);
      var managed = await getAuthConfig();
      var body;
      if (managed && managed.enabled && managed.provider === "supabase") {
        var providerResponse = await fetch(managed.url + (mode === "register" ? "/auth/v1/signup" : "/auth/v1/token?grant_type=password"), { method: "POST", headers: { apikey: managed.publishableKey, "content-type": "application/json" }, body: JSON.stringify({ email: email, password: password }) });
        var providerBody = await providerResponse.json().catch(function () { return {}; });
        if (!providerResponse.ok) throw new Error(providerBody.error_description || providerBody.msg || providerBody.message || "Managed authentication failed");
        if (!providerBody.access_token) throw new Error(mode === "register" ? "Check your email to confirm the account, then sign in." : "Managed authentication did not return a session");
        body = await requestJson("/api/auth/supabase", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ accessToken: providerBody.access_token }) });
      } else {
        body = await requestJson("/api/auth/" + mode, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: email, password: password }) });
      }
      user = body.user;
      renderAccount(wrap, status, button, reconcile);
      showStatus(status, "Account ready. You can open the test checkout.", false);
    } catch (error) {
      showStatus(status, error && error.message ? error.message : "Account request failed.", true);
    }
  }

  async function mount() {
    if (document.getElementById("noteshub-razorpay-test")) return;
    if (!document.body) return;
    var host = window.location.hostname;
    var isQaHost = host === "noteshub-qa.pages.dev" || host.endsWith(".noteshub-qa.pages.dev");
    var explicitTest = new URLSearchParams(window.location.search).get("payment_test") === "1";
    var configuredPayment = await getPaymentConfig();
    if (!isQaHost && !explicitTest && (!configuredPayment || configuredPayment.mode !== "live")) return;
    var managed = await getAuthConfig();

    var wrap = document.createElement("aside");
    wrap.id = "noteshub-razorpay-test";
    var isLive = configuredPayment && configuredPayment.mode === "live";
    wrap.innerHTML = '<div class="nh-pay-kicker">RAZORPAY · ' + (isLive ? "SECURE CHECKOUT" : "QA TEST MODE") + '</div>' +
      '<strong>Unlock the Engineering Mechanics question bank</strong>' +
      '<p>' + (isLive ? "Secure payment activates your account-bound protected access." : "QA only. No live charge is made. A successful test event unlocks the Engineering Mechanics question bank.") + '</p>' +
      '<div data-auth-form><input data-email type="email" autocomplete="email" placeholder="Email" aria-label="QA account email"><input data-password type="password" autocomplete="new-password" minlength="12" placeholder="Password (12+ characters)" aria-label="QA account password"><div class="nh-pay-auth-actions"><button type="button" data-register>Create QA account</button><button type="button" data-login>Sign in</button></div></div>' +
      '<div data-signed-in hidden></div><button type="button" data-pay disabled>Open test checkout</button><button type="button" data-reconcile hidden>Retry access check</button><button type="button" data-download hidden>Download unlocked PDF</button><div class="nh-pay-status" data-status role="status" aria-live="polite">Checking QA account…</div>';
    document.body.appendChild(wrap);

    var button = wrap.querySelector("[data-pay]");
    var reconcile = wrap.querySelector("[data-reconcile]");
    var status = wrap.querySelector("[data-status]");
    var download = wrap.querySelector("[data-download]");
    if (managed && managed.enabled) wrap.querySelector("[data-password]").setAttribute("autocomplete", "current-password");
    wrap.querySelector("[data-register]").addEventListener("click", function () { void authenticate(wrap, "register"); });
    wrap.querySelector("[data-login]").addEventListener("click", function () { void authenticate(wrap, "login"); });
    download.addEventListener("click", async function () {
      try {
        showStatus(status, "Preparing your protected PDF…", false);
        var response = await fetch("/api/content/engineering-mechanics-question-bank");
        if (!response.ok) throw new Error("Purchase access is not available yet");
        var blob = await response.blob();
        var url = URL.createObjectURL(blob);
        var anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = "DBATU_Engineering_Mechanics_Question_Bank_60.pdf";
        anchor.click();
        URL.revokeObjectURL(url);
        showStatus(status, "Protected PDF downloaded.", false);
      } catch (error) {
        showStatus(status, error && error.message ? error.message : "Download failed.", true);
      }
    });
    reconcile.addEventListener("click", async function () {
      reconcile.disabled = true;
      showStatus(status, "Checking Razorpay for a completed payment…", false);
      try {
        var recovered = await requestJson("/api/razorpay/reconcile", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(lastOrderId ? { orderId: lastOrderId } : {}) });
        if (recovered.reconciled) {
          reconcile.hidden = true;
          download.hidden = false;
          try { window.localStorage.removeItem("noteshub_last_payment_order"); } catch {}
          showStatus(status, "Payment found; protected access is active.", false);
        } else if (recovered.pending) {
          showStatus(status, "Payment is still pending. Wait a moment, then retry access check.", true);
          reconcile.disabled = false;
        } else {
          showStatus(status, "No completed payment was found yet. If your bank was debited, retry shortly or contact support with your order ID.", true);
          reconcile.disabled = false;
        }
      } catch (error) {
        showStatus(status, error && error.message ? error.message : "Access recovery failed. Retry shortly.", true);
        reconcile.disabled = false;
      }
    });

    fetch("/api/auth/me").then(function (response) { return response.ok ? response.json() : null; }).then(function (body) {
      user = body && body.user ? body.user : null;
      renderAccount(wrap, status, button, reconcile);
    }).catch(function () { renderAccount(wrap, status, button, reconcile); });

    button.addEventListener("click", async function () {
      button.disabled = true;
      download.hidden = true;
      showStatus(status, "Creating a test order…", false);
      try {
        var idempotencyKey = window.crypto && window.crypto.randomUUID ? window.crypto.randomUUID() : "test_" + Date.now() + "_" + Math.random().toString(36).slice(2);
        var order = await requestJson("/api/razorpay/order", { method: "POST", headers: { "content-type": "application/json", "Idempotency-Key": idempotencyKey }, body: JSON.stringify({ productId: configuredPayment.productId }) });
        lastOrderId = order.id;
        try { window.localStorage.setItem("noteshub_last_payment_order", lastOrderId); } catch {}
        reconcile.hidden = false;
        reconcile.disabled = false;
        reconcile.textContent = "Retry access check";
        await loadCheckout();
        var checkout = new window.Razorpay({
          key: configuredPayment.keyId,
          amount: order.amount,
          currency: order.currency,
          name: "NotesHub",
          description: isLive ? "NotesHub protected-content checkout" : "NotesHub QA protected-content checkout",
          order_id: order.id,
          theme: { color: "#1f5d4a" },
          handler: async function (payment) {
            showStatus(status, "Verifying the test payment…", false);
            try {
              var verified = await requestJson("/api/razorpay/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payment) });
              if (!verified.verified) throw new Error(verified.error || "Payment verification failed");
              showStatus(status, "Test payment verified; protected access is active.", false);
              download.hidden = false;
              reconcile.hidden = true;
              button.disabled = false;
              try { window.localStorage.removeItem("noteshub_last_payment_order"); } catch {}
            } catch (error) {
              reconcile.hidden = false;
              reconcile.disabled = false;
              button.disabled = false;
              showStatus(status, error && error.message ? error.message + " Retry access check if you were debited." : "Payment verification is pending. Retry access check if you were debited.", true);
            }
          }
        });
        checkout.on("payment.failed", function () { showStatus(status, "Test payment failed or was cancelled. If you were debited, use Retry access check.", true); button.disabled = false; });
        checkout.open();
      } catch (error) {
        showStatus(status, error && error.message ? error.message + " You can retry when the connection is back." : "Payment setup failed. Retry when the connection is back.", true);
        button.disabled = false;
      }
    });
  }

  var style = document.createElement("style");
  style.textContent = "#noteshub-razorpay-test{position:fixed;right:18px;top:100px;z-index:9999;width:min(320px,calc(100vw - 36px));padding:16px 17px;border:1px solid rgba(31,93,74,.25);border-radius:14px;background:#fffdf7;color:#163b31;box-shadow:0 14px 38px rgba(20,42,34,.18);font:14px/1.45 system-ui,sans-serif}#noteshub-razorpay-test .nh-pay-kicker{font-size:10px;letter-spacing:.12em;color:#1f5d4a;margin-bottom:7px}#noteshub-razorpay-test strong{display:block;font-size:16px}#noteshub-razorpay-test p{margin:5px 0 11px;color:#5b6c64;font-size:12px}#noteshub-razorpay-test input{box-sizing:border-box;width:100%;margin:4px 0;padding:9px;border:1px solid #cbd8d1;border-radius:8px;background:#fff;color:#163b31}#noteshub-razorpay-test button{border:0;border-radius:999px;padding:9px 13px;background:#1f5d4a;color:#fff;font-weight:700;cursor:pointer;margin:4px 4px 0 0}#noteshub-razorpay-test button:disabled{opacity:.55;cursor:wait}#noteshub-razorpay-test .nh-pay-auth-actions{display:flex;gap:4px;flex-wrap:wrap}#noteshub-razorpay-test [data-signed-in]{font-size:12px;color:#1f5d4a;margin:7px 0}#noteshub-razorpay-test .nh-pay-status{min-height:18px;margin-top:9px;font-size:12px;color:#1f5d4a}#noteshub-razorpay-test .nh-pay-status[data-state=error]{color:#a03224}@media (max-width:900px){#noteshub-razorpay-test{left:18px;right:18px;top:18px;bottom:18px;width:auto;max-height:calc(100vh - 36px);overflow:auto}}";
  document.head.appendChild(style);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { void mount(); });
  else void mount();
}());
