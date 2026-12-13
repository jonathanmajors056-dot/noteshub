import { json, originIsSameSite, readJson, requireAuth } from "../auth/_shared.js";

const SUBJECT_ID = /^[a-z0-9_-]{1,80}$/;
const KINDS = new Set(["incorrect", "unclear", "missing", "other"]);

export async function onRequestPost(context) {
  const auth = await requireAuth(context);
  if (auth.response) return auth.response;
  if (!originIsSameSite(context.request)) return json({ error: "Cross-site request rejected" }, 403);
  if (Number(context.request.headers.get("content-length") || 0) > 5000) return json({ error: "Feedback is too large" }, 413);
  const body = await readJson(context.request);
  const subjectId = body?.subjectId;
  const unitIndex = body?.unitIndex;
  const kind = body?.kind;
  const message = typeof body?.message === "string" ? body.message.trim().slice(0, 2000) : "";
  const sourceVersion = body?.sourceVersion == null ? null : Number(body.sourceVersion);
  if (typeof subjectId !== "string" || !SUBJECT_ID.test(subjectId) || !Number.isInteger(unitIndex) || unitIndex < 0 || unitIndex > 999 || !KINDS.has(kind) || !message || (sourceVersion !== null && (!Number.isInteger(sourceVersion) || sourceVersion < 1))) return json({ error: "Invalid content feedback" }, 400);
  try {
    await context.env.PAYMENT_DB.prepare(`INSERT INTO noteshub_content_feedback
      (feedback_id, user_id, subject_id, unit_index, kind, message, source_version, status, created_at)
      VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 'open', ?8)`)
      .bind(crypto.randomUUID(), auth.user.userId, subjectId, unitIndex, kind, message, sourceVersion, new Date().toISOString()).run();
    return json({ submitted: true }, 201);
  } catch {
    return json({ error: "Feedback storage is not configured" }, 503);
  }
}
