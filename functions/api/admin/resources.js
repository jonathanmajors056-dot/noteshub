import { json } from "../auth/_shared.js";
import { requireAdmin, sameSiteWrite, validSubjectId, validUnitIndex } from "./_shared.js";

const MAX_BYTES = 10 * 1024 * 1024;
const RESOURCE_TYPES = new Set(["syllabus", "reference", "diagram", "attachment"]);
const CONTENT_TYPES = new Set(["application/pdf", "image/png", "image/jpeg", "text/plain"]);

function safeFilename(value) {
  const name = typeof value === "string" ? value.normalize("NFKC").replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 120) : "";
  return name || "resource";
}

async function sha256(bytes) {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function onRequestGet(context) {
  const auth = await requireAdmin(context);
  if (auth.response) return auth.response;
  try {
    const rows = await context.env.PAYMENT_DB.prepare("SELECT resource_id, subject_id, unit_index, resource_type, filename, content_type, size_bytes, content_hash, status, uploaded_by, created_at, updated_at FROM noteshub_resources ORDER BY created_at DESC LIMIT 100").all();
    return json({ resources: rows.results || [], storageConfigured: Boolean(context.env.NOTEHUB_CONTENT) });
  } catch {
    return json({ error: "NotesHub resource tables are not configured" }, 503);
  }
}

export async function onRequestPost(context) {
  const auth = await requireAdmin(context);
  if (auth.response) return auth.response;
  const siteError = sameSiteWrite(context); if (siteError) return siteError;
  if (!context.env.NOTEHUB_CONTENT) return json({ error: "Resource storage is not configured" }, 503);
  const length = Number(context.request.headers.get("content-length") || 0);
  if (length > MAX_BYTES + 10000) return json({ error: "Resource is too large" }, 413);
  let form;
  try { form = await context.request.formData(); } catch { return json({ error: "Expected multipart resource upload" }, 400); }
  const file = form.get("file");
  const subjectId = form.get("subjectId");
  const unitIndex = Number(form.get("unitIndex"));
  const resourceType = form.get("resourceType");
  if (!(file instanceof File) || file.size < 1 || file.size > MAX_BYTES || !validSubjectId(subjectId) || !validUnitIndex(unitIndex) || !RESOURCE_TYPES.has(resourceType) || !CONTENT_TYPES.has(file.type)) return json({ error: "Invalid resource upload" }, 400);
  const filename = safeFilename(file.name);
  const bytes = await file.arrayBuffer();
  const contentHash = await sha256(bytes);
  const resourceId = crypto.randomUUID();
  const storageKey = `resources/${subjectId}/${unitIndex}/${resourceId}-${filename}`;
  const now = new Date().toISOString();
  try {
    await context.env.NOTEHUB_CONTENT.put(storageKey, bytes, { httpMetadata: { contentType: file.type, contentDisposition: `attachment; filename="${filename}"` }, customMetadata: { resourceId, subjectId, unitIndex: String(unitIndex), uploadedBy: auth.user.email } });
    try {
      await context.env.PAYMENT_DB.prepare(`INSERT INTO noteshub_resources
        (resource_id, subject_id, unit_index, resource_type, storage_key, filename, content_type, size_bytes, content_hash, status, uploaded_by, created_at, updated_at)
        VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, 'draft', ?10, ?11, ?11)`)
        .bind(resourceId, subjectId, unitIndex, resourceType, storageKey, filename, file.type, file.size, contentHash, auth.user.email, now).run();
    } catch (error) {
      await context.env.NOTEHUB_CONTENT.delete(storageKey).catch(() => {});
      throw error;
    }
    return json({ uploaded: true, resourceId, storageKey, status: "draft", contentHash }, 201);
  } catch {
    return json({ error: "Resource upload could not be stored" }, 503);
  }
}
