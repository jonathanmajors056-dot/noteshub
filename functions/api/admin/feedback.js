import { json } from "../auth/_shared.js";
import { requireAdmin, sameSiteWrite, bodyTooLarge, parseBody } from "./_shared.js";

export async function onRequestGet(context) {
  const auth = await requireAdmin(context);
  if (auth.response) return auth.response;
  const status = new URL(context.request.url).searchParams.get("status");
  try {
    const statement = status && ["open", "reviewed", "resolved"].includes(status)
      ? context.env.PAYMENT_DB.prepare("SELECT feedback_id, user_id, subject_id, unit_index, kind, message, source_version, status, created_at, resolved_at FROM noteshub_content_feedback WHERE status = ?1 ORDER BY created_at DESC LIMIT 100").bind(status)
      : context.env.PAYMENT_DB.prepare("SELECT feedback_id, user_id, subject_id, unit_index, kind, message, source_version, status, created_at, resolved_at FROM noteshub_content_feedback ORDER BY created_at DESC LIMIT 100");
    const rows = await statement.all();
    return json({ feedback: rows.results || [] });
  } catch {
    return json({ error: "NotesHub feedback tables are not configured" }, 503);
  }
}

export async function onRequestPost(context) {
  const auth = await requireAdmin(context);
  if (auth.response) return auth.response;
  const siteError = sameSiteWrite(context); if (siteError) return siteError;
  const sizeError = bodyTooLarge(context.request, 5000); if (sizeError) return sizeError;
  const body = await parseBody(context.request);
  const feedbackId = typeof body?.feedbackId === "string" ? body.feedbackId.trim().slice(0, 100) : "";
  const status = body?.status;
  if (!feedbackId || !["reviewed", "resolved"].includes(status)) return json({ error: "Invalid feedback update" }, 400);
  try {
    await context.env.PAYMENT_DB.prepare("UPDATE noteshub_content_feedback SET status = ?1, resolved_at = CASE WHEN ?1 = 'resolved' THEN ?2 ELSE resolved_at END WHERE feedback_id = ?3").bind(status, new Date().toISOString(), feedbackId).run();
    return json({ updated: true, feedbackId, status });
  } catch {
    return json({ error: "NotesHub feedback tables are not configured" }, 503);
  }
}
