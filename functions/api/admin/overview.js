import { json } from "../auth/_shared.js";
import { requireAdmin } from "./_shared.js";

export async function onRequestGet(context) {
  const auth = await requireAdmin(context);
  if (auth.response) return auth.response;
  try {
    const queries = await Promise.all([
      context.env.PAYMENT_DB.prepare("SELECT COUNT(*) AS count FROM noteshub_content_versions").first(),
      context.env.PAYMENT_DB.prepare("SELECT COUNT(*) AS count FROM noteshub_content_versions WHERE status = 'published'").first(),
      context.env.PAYMENT_DB.prepare("SELECT COUNT(*) AS count FROM noteshub_generation_jobs WHERE status IN ('queued', 'running')").first(),
      context.env.PAYMENT_DB.prepare("SELECT COUNT(*) AS count FROM noteshub_content_feedback WHERE status = 'open'").first(),
    ]);
    return json({ counts: { contentVersions: Number(queries[0]?.count || 0), published: Number(queries[1]?.count || 0), activeJobs: Number(queries[2]?.count || 0), openFeedback: Number(queries[3]?.count || 0) }, capabilities: { provider: "none", r2Configured: Boolean(context.env.NOTEHUB_CONTENT), publicationRequiresVerification: true } });
  } catch {
    return json({ error: "NotesHub admin tables are not configured" }, 503);
  }
}
