import { json, originIsSameSite, readJson, requireAuth } from "../auth/_shared.js";

const MAX_STATE_BYTES = 200000;
const MAX_ENTRIES = 1000;
const MODES = new Set(["7 days", "3 days", "24 hours", "6 hours", "1 hour"]);
const PREPARATION_LEVELS = new Set(["Starting", "Building", "Revising"]);
const PRACTICE_RESULTS = new Set(["correct", "incorrect"]);

function defaultState() {
  return {
    profile: { branch: "common", semester: "all", dailyMinutes: 60, preparation: "Building", targetMarks: "" },
    completed: {},
    recall: {},
    practice: {},
    lastTopic: "",
    schedule: [],
    mode: "7 days",
  };
}

function validDate(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T12:00:00Z`));
}

function validTimestamp(value) {
  return typeof value === "string" && value.length <= 40 && !Number.isNaN(Date.parse(value));
}

function normalizeState(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const base = defaultState();
  const profile = input.profile && typeof input.profile === "object" && !Array.isArray(input.profile) ? input.profile : {};
  const completed = input.completed && typeof input.completed === "object" && !Array.isArray(input.completed) ? input.completed : {};
  const recall = input.recall && typeof input.recall === "object" && !Array.isArray(input.recall) ? input.recall : {};
  const practice = input.practice && typeof input.practice === "object" && !Array.isArray(input.practice) ? input.practice : {};
  const schedule = Array.isArray(input.schedule) ? input.schedule : [];
  if (Object.keys(completed).length > MAX_ENTRIES || Object.keys(recall).length > MAX_ENTRIES || Object.keys(practice).length > MAX_ENTRIES || schedule.length > 100) return null;
  if (Object.keys(completed).some((key) => !/^[a-z0-9_-]{1,80}:\d{1,3}$/.test(key) || typeof completed[key] !== "boolean")) return null;
  if (Object.keys(recall).some((key) => !/^[a-z0-9_-]{1,80}:\d{1,3}$/.test(key) || !["know", "review"].includes(recall[key]))) return null;
  if (Object.keys(practice).some((key) => {
    if (!/^[a-z0-9_-]{1,80}:\d{1,3}$/.test(key)) return true;
    const entry = practice[key];
    return !entry || typeof entry !== "object" || Array.isArray(entry)
      || !Number.isInteger(entry.attempts) || entry.attempts < 1 || entry.attempts > 100
      || !Number.isInteger(entry.correct) || entry.correct < 0 || entry.correct > entry.attempts
      || !Number.isInteger(entry.incorrect) || entry.incorrect < 0 || entry.incorrect > entry.attempts
      || !PRACTICE_RESULTS.has(entry.lastResult)
      || !validTimestamp(entry.lastAt) || !validTimestamp(entry.nextReviewAt);
  })) return null;
  const lastTopic = input.lastTopic == null ? "" : String(input.lastTopic);
  if (lastTopic && !/^[a-z0-9_-]{1,80}:\d{1,3}$/.test(lastTopic)) return null;
  const normalizedSchedule = schedule.map((entry) => ({
    id: typeof entry?.id === "string" ? entry.id.slice(0, 160) : "",
    subjectId: typeof entry?.subjectId === "string" ? entry.subjectId : "",
    date: entry?.date,
  }));
  if (normalizedSchedule.some((entry) => !entry.id || !/^[a-z0-9_-]{1,80}$/.test(entry.subjectId) || !validDate(entry.date))) return null;
  const dailyMinutes = Number(profile.dailyMinutes);
  const targetMarks = profile.targetMarks == null ? "" : String(profile.targetMarks).slice(0, 3);
  if (!Number.isInteger(dailyMinutes) || ![30, 60, 120, 180].includes(dailyMinutes)) return null;
  if (targetMarks && !/^\d{1,3}$/.test(targetMarks)) return null;
  const state = {
    ...base,
    profile: {
      branch: typeof profile.branch === "string" ? profile.branch.slice(0, 40) : base.profile.branch,
      semester: ["all", "1", "2"].includes(String(profile.semester)) ? String(profile.semester) : base.profile.semester,
      dailyMinutes,
      preparation: PREPARATION_LEVELS.has(profile.preparation) ? profile.preparation : base.profile.preparation,
      targetMarks,
    },
    completed: { ...completed },
    recall: { ...recall },
    practice: { ...practice },
    lastTopic,
    schedule: normalizedSchedule,
    mode: MODES.has(input.mode) ? input.mode : base.mode,
  };
  const serialized = JSON.stringify(state);
  if (new TextEncoder().encode(serialized).length > MAX_STATE_BYTES) return null;
  return state;
}

export async function onRequestGet(context) {
  const auth = await requireAuth(context);
  if (auth.response) return auth.response;
  try {
    const row = await context.env.PAYMENT_DB.prepare("SELECT state_json, state_version, updated_at FROM noteshub_dashboard_states WHERE user_id = ?1").bind(auth.user.userId).first();
    if (!row) return json({ state: null, stateVersion: 1, updatedAt: null });
    const state = normalizeState(JSON.parse(row.state_json));
    if (!state) return json({ error: "Stored dashboard state is invalid" }, 500);
    return json({ state, stateVersion: row.state_version, updatedAt: row.updated_at });
  } catch {
    return json({ error: "Dashboard persistence is not configured" }, 503);
  }
}

export async function onRequestPut(context) {
  const auth = await requireAuth(context);
  if (auth.response) return auth.response;
  if (!originIsSameSite(context.request)) return json({ error: "Cross-site request rejected" }, 403);
  const body = await readJson(context.request);
  const state = normalizeState(body?.state ?? body);
  if (!state) return json({ error: "Invalid dashboard state" }, 400);
  const updatedAt = new Date().toISOString();
  try {
    await context.env.PAYMENT_DB.prepare(`INSERT INTO noteshub_dashboard_states (user_id, state_json, state_version, updated_at)
      VALUES (?1, ?2, 1, ?3)
      ON CONFLICT(user_id) DO UPDATE SET state_json = excluded.state_json, state_version = excluded.state_version, updated_at = excluded.updated_at`)
      .bind(auth.user.userId, JSON.stringify(state), updatedAt)
      .run();
    return json({ saved: true, stateVersion: 1, updatedAt });
  } catch {
    return json({ error: "Dashboard persistence is not configured" }, 503);
  }
}
