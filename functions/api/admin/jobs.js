import { json } from "../auth/_shared.js";
import { bodyTooLarge, normalizeJobType, parseBody, requireAdmin, sameSiteWrite, validSubjectId, validUnitIndex, boundedText } from "./_shared.js";

export async function onRequestGet(context) {
  const auth = await requireAdmin(context);
  if (auth.response) return auth.response;
  try {
    const rows = await context.env.PAYMENT_DB.prepare("SELECT job_id, job_type, subject_id, unit_index, status, attempts, max_attempts, input_hash, provider, cost_microunits, error_message, requested_by, created_at, updated_at FROM noteshub_generation_jobs ORDER BY created_at DESC LIMIT 100").all();
    return json({ jobs: rows.results || [] });
  } catch {
    return json({ error: "NotesHub job tables are not configured" }, 503);
  }
}

export async function onRequestPost(context) {
  const auth = await requireAdmin(context);
  if (auth.response) return auth.response;
  const siteError = sameSiteWrite(context); if (siteError) return siteError;
  const sizeError = bodyTooLarge(context.request, 10000); if (sizeError) return sizeError;
  const body = await parseBody(context.request);
  const jobType = normalizeJobType(body?.jobType);
  const subjectId = body?.subjectId;
  const unitIndex = body?.unitIndex;
  if (!jobType || !validSubjectId(subjectId) || !validUnitIndex(unitIndex)) return json({ error: "Invalid generation job" }, 400);
  const now = new Date().toISOString();
  try {
    const jobId = crypto.randomUUID();
    await context.env.PAYMENT_DB.prepare(`INSERT INTO noteshub_generation_jobs
      (job_id, job_type, subject_id, unit_index, status, attempts, max_attempts, input_hash, provider, cost_microunits, error_message, requested_by, created_at, updated_at)
      VALUES (?1, ?2, ?3, ?4, 'queued', 0, 3, ?5, 'none', 0, NULL, ?6, ?7, ?7)`)
      .bind(jobId, jobType, subjectId, unitIndex, boundedText(body?.inputHash, 128) || null, auth.user.email, now).run();
    return json({ queued: true, jobId, provider: "none", status: "queued" }, 201);
  } catch {
    return json({ error: "NotesHub job tables are not configured" }, 503);
  }
}
