import { json, originIsSameSite, readJson, requireAuth } from "../auth/_shared.js";

const SIGNALS = new Set(["practice_correct", "practice_incorrect"]);

export async function onRequestPost(context) {
  const auth = await requireAuth(context);
  if (auth.response) return auth.response;
  if (!originIsSameSite(context.request)) return json({ error: "Cross-site request rejected" }, 403);
  const body = await readJson(context.request);
  const subjectId = typeof body?.subjectId === "string" ? body.subjectId : "";
  const unitIndex = Number(body?.unitIndex);
  const signal = typeof body?.signal === "string" ? body.signal : "";
  if (!/^[a-z0-9_-]{1,80}$/.test(subjectId) || !Number.isInteger(unitIndex) || unitIndex < 0 || unitIndex > 999 || !SIGNALS.has(signal)) return json({ error: "Invalid activity signal" }, 400);
  const now = new Date().toISOString();
  try {
    await context.env.PAYMENT_DB.prepare(`INSERT INTO noteshub_content_signals
      (signal_key, subject_id, unit_index, signal_type, signal_count, last_seen_at)
      VALUES (?1, ?2, ?3, ?4, 1, ?5)
      ON CONFLICT(signal_key) DO UPDATE SET signal_count = MIN(signal_count + 1, 1000000), last_seen_at = excluded.last_seen_at`)
      .bind(`${subjectId}:${unitIndex}:${signal}`, subjectId, unitIndex, signal, now)
      .run();
    return json({ recorded: true }, 201);
  } catch {
    return json({ error: "NotesHub activity tables are not configured" }, 503);
  }
}
