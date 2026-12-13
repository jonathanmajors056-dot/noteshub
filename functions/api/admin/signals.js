import { json } from "../auth/_shared.js";
import { requireAdmin } from "./_shared.js";

export async function onRequestGet(context) {
  const auth = await requireAdmin(context);
  if (auth.response) return auth.response;
  const limit = Math.min(100, Math.max(1, Number(new URL(context.request.url).searchParams.get("limit") || 25)));
  try {
    const rows = await context.env.PAYMENT_DB.prepare(`SELECT subject_id, unit_index,
        SUM(CASE WHEN signal_type = 'practice_incorrect' THEN signal_count ELSE 0 END) AS incorrect,
        SUM(CASE WHEN signal_type = 'practice_correct' THEN signal_count ELSE 0 END) AS correct,
        MAX(last_seen_at) AS last_seen_at
      FROM noteshub_content_signals
      GROUP BY subject_id, unit_index
      ORDER BY incorrect DESC, last_seen_at DESC
      LIMIT ?1`).bind(limit).all();
    return json({ signals: rows.results || [] });
  } catch {
    return json({ error: "NotesHub activity tables are not configured" }, 503);
  }
}
