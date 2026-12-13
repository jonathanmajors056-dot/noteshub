const RECONCILE_URL = "https://noteshub-3g0.pages.dev/api/razorpay/reconcile-job";

export default {
  async scheduled(_event, env) {
    if (!env.RECONCILIATION_JOB_SECRET) throw new Error("Reconciliation secret is missing");
    const response = await fetch(RECONCILE_URL, {
      method: "POST",
      headers: { "x-reconciliation-job-secret": env.RECONCILIATION_JOB_SECRET },
      redirect: "error",
      signal: AbortSignal.timeout(25000),
    });
    if (!response.ok) throw new Error(`Reconciliation request failed: HTTP ${response.status}`);
    const result = await response.json();
    if (result?.ok !== true || result.errors > 0) {
      throw new Error(`Reconciliation reported ${Number(result?.errors || 0)} errors`);
    }
    console.log(JSON.stringify({ scanned: result.scanned, captured: result.captured, pending: result.pending, rejected: result.rejected }));
  },
};
