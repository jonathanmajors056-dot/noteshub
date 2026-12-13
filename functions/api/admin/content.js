import { json } from "../auth/_shared.js";
import { bodyTooLarge, contentHash, normalizeContent, normalizeSource, normalizeStatus, normalizeVerificationStatus, parseBody, requireAdmin, sameSiteWrite, validSubjectId, validUnitIndex, boundedText } from "./_shared.js";

export async function onRequestGet(context) {
  const auth = await requireAdmin(context);
  if (auth.response) return auth.response;
  const status = new URL(context.request.url).searchParams.get("status");
  const limit = Math.min(100, Math.max(1, Number(new URL(context.request.url).searchParams.get("limit") || 50)));
  try {
    const statement = status && ["draft", "review", "approved", "published", "rejected"].includes(status)
      ? context.env.PAYMENT_DB.prepare("SELECT content_id, subject_id, unit_index, version, status, content_json, source_json, content_hash, quality_score, verification_status, approval_note, created_by, approved_by, created_at, updated_at FROM noteshub_content_versions WHERE status = ?1 ORDER BY updated_at DESC LIMIT ?2").bind(status, limit)
      : context.env.PAYMENT_DB.prepare("SELECT content_id, subject_id, unit_index, version, status, content_json, source_json, content_hash, quality_score, verification_status, approval_note, created_by, approved_by, created_at, updated_at FROM noteshub_content_versions ORDER BY updated_at DESC LIMIT ?1").bind(limit);
    const rows = await statement.all();
    return json({ items: (rows.results || []).map((row) => ({ ...row, content: JSON.parse(row.content_json), source: JSON.parse(row.source_json) })) });
  } catch {
    return json({ error: "NotesHub content tables are not configured" }, 503);
  }
}

export async function onRequestPost(context) {
  const auth = await requireAdmin(context);
  if (auth.response) return auth.response;
  const siteError = sameSiteWrite(context); if (siteError) return siteError;
  const sizeError = bodyTooLarge(context.request, 60000); if (sizeError) return sizeError;
  const body = await parseBody(context.request);
  const subjectId = body?.subjectId;
  const unitIndex = body?.unitIndex;
  const content = normalizeContent(body?.content);
  const source = normalizeSource(body?.source);
  const status = normalizeStatus(body?.status);
  const verificationStatus = normalizeVerificationStatus(body?.verificationStatus);
  const qualityScore = body?.qualityScore == null ? null : Number(body.qualityScore);
  if (!validSubjectId(subjectId) || !validUnitIndex(unitIndex) || !content || !source || (qualityScore !== null && (!Number.isInteger(qualityScore) || qualityScore < 0 || qualityScore > 100))) return json({ error: "Invalid content version" }, 400);
  if ((status === "approved" || status === "published") && (qualityScore === null || qualityScore < 90 || verificationStatus !== "passed")) return json({ error: "Approval requires a passed verification status and quality score of at least 90" }, 400);
  const now = new Date().toISOString();
  const hash = await contentHash(content, source);
  const approvalNote = boundedText(body?.approvalNote, 1000);
  try {
    const latest = await context.env.PAYMENT_DB.prepare("SELECT COALESCE(MAX(version), 0) AS version FROM noteshub_content_versions WHERE subject_id = ?1 AND unit_index = ?2").bind(subjectId, unitIndex).first();
    const version = Number(latest?.version || 0) + 1;
    const contentId = crypto.randomUUID();
    await context.env.PAYMENT_DB.prepare(`INSERT INTO noteshub_content_versions
      (content_id, subject_id, unit_index, version, status, content_json, source_json, content_hash, quality_score, verification_status, approval_note, created_by, approved_by, created_at, updated_at)
      VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?14)`)
      .bind(contentId, subjectId, unitIndex, version, status, JSON.stringify(content), JSON.stringify(source), hash, qualityScore, verificationStatus, approvalNote || null, auth.user.email, status === "approved" || status === "published" ? auth.user.email : null, now)
      .run();
    return json({ saved: true, contentId, version, status, contentHash: hash }, 201);
  } catch {
    return json({ error: "NotesHub content tables are not configured" }, 503);
  }
}
