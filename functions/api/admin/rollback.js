import { json } from "../auth/_shared.js";
import { bodyTooLarge, boundedText, contentHash, normalizeContent, normalizeSource, parseBody, requireAdmin, sameSiteWrite, validSubjectId, validUnitIndex } from "./_shared.js";

export async function onRequestPost(context) {
  const auth = await requireAdmin(context);
  if (auth.response) return auth.response;
  const siteError = sameSiteWrite(context); if (siteError) return siteError;
  const sizeError = bodyTooLarge(context.request, 10000); if (sizeError) return sizeError;
  const body = await parseBody(context.request);
  const contentId = typeof body?.contentId === "string" ? body.contentId.slice(0, 80) : "";
  if (!/^[a-zA-Z0-9-]{10,80}$/.test(contentId)) return json({ error: "A valid content version is required" }, 400);
  try {
    const source = await context.env.PAYMENT_DB.prepare(`SELECT content_id, subject_id, unit_index, content_json, source_json
      FROM noteshub_content_versions WHERE content_id = ?1 LIMIT 1`).bind(contentId).first();
    if (!source || !validSubjectId(source.subject_id) || !validUnitIndex(source.unit_index)) return json({ error: "Content version not found" }, 404);
    const content = normalizeContent(JSON.parse(source.content_json));
    const sourceInfo = normalizeSource(JSON.parse(source.source_json));
    if (!content || !sourceInfo) return json({ error: "Stored content version is invalid" }, 500);
    const latest = await context.env.PAYMENT_DB.prepare("SELECT COALESCE(MAX(version), 0) AS version FROM noteshub_content_versions WHERE subject_id = ?1 AND unit_index = ?2").bind(source.subject_id, source.unit_index).first();
    const version = Number(latest?.version || 0) + 1;
    const now = new Date().toISOString();
    const newContentId = crypto.randomUUID();
    const hash = await contentHash(content, sourceInfo);
    await context.env.PAYMENT_DB.prepare(`INSERT INTO noteshub_content_versions
      (content_id, subject_id, unit_index, version, status, content_json, source_json, content_hash, quality_score, verification_status, approval_note, created_by, approved_by, created_at, updated_at)
      VALUES (?1, ?2, ?3, ?4, 'draft', ?5, ?6, ?7, NULL, 'needs-review', ?8, ?9, NULL, ?10, ?10)`)
      .bind(newContentId, source.subject_id, source.unit_index, version, JSON.stringify(content), JSON.stringify(sourceInfo), hash, boundedText(`Rollback draft from ${contentId}`, 1000), auth.user.email, now)
      .run();
    return json({ rolledBack: true, contentId: newContentId, sourceContentId: contentId, version, status: "draft", verificationStatus: "needs-review" }, 201);
  } catch {
    return json({ error: "NotesHub content tables are not configured" }, 503);
  }
}
