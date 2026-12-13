import { readFileSync } from "node:fs";
import { onRequestGet, onRequestPut } from "../functions/api/dashboard/state.js";

const token = "dashboard-unit-test-session-token-012345678901234567890";
const user = { user_id: "user_dashboard_test", email: "dashboard@example.test" };

class Statement {
  constructor(db, sql) { this.db = db; this.sql = sql; this.values = []; }
  bind(...values) { this.values = values; return this; }
  async run() { this.db.runs.push({ sql: this.sql, values: this.values }); return { success: true }; }
  async first() { return this.db.first(this.sql, this.values); }
}

class FakeDb {
  constructor() { this.row = null; this.runs = []; }
  prepare(sql) { return new Statement(this, sql); }
  async first(sql) {
    if (sql.includes("payment_sessions")) return user;
    if (sql.includes("noteshub_dashboard_states")) return this.row;
    throw new Error(`Unexpected query: ${sql}`);
  }
}

const db = new FakeDb();
const env = { PAYMENT_DB: db, RAZORPAY_MODE: "test", AUTH_MODE: "qa_password" };
const context = (request) => ({ request, env });
const request = (method, path, body, headers = {}) => new Request(`https://qa.example${path}`, {
  method,
  headers: { cookie: `nh_session=${token}`, ...(body ? { "content-type": "application/json" } : {}), ...headers },
  ...(body ? { body: JSON.stringify(body) } : {}),
});

const validState = {
  profile: { branch: "common", semester: "1", dailyMinutes: 60, preparation: "Building", targetMarks: "65" },
  completed: { "emechanics:0": true },
  recall: { "emechanics:0": "review" },
  practice: { "emechanics:0": { attempts: 1, correct: 0, incorrect: 1, lastResult: "incorrect", lastAt: "2026-12-12T10:00:00.000Z", nextReviewAt: "2026-12-12T16:00:00.000Z" } },
  lastTopic: "emechanics:0",
  schedule: [{ id: "emechanics-2026-12-20", subjectId: "emechanics", date: "2026-12-20" }],
  mode: "7 days",
};

const source = readFileSync(new URL("../functions/api/dashboard/state.js", import.meta.url), "utf8");
for (const marker of ["requireAuth", "originIsSameSite", "MAX_STATE_BYTES", "ON CONFLICT(user_id)", "user_id = ?1"]) {
  if (!source.includes(marker)) throw new Error(`dashboard API security/persistence marker missing: ${marker}`);
}

const empty = await onRequestGet(context(request("GET", "/api/dashboard/state")));
if (empty.status !== 200 || (await empty.json()).state !== null) throw new Error("empty dashboard GET contract failed");

const saved = await onRequestPut(context(request("PUT", "/api/dashboard/state", { state: validState }, { origin: "https://qa.example" })));
const savedJson = await saved.json();
if (saved.status !== 200 || savedJson.saved !== true) throw new Error(`dashboard save failed: ${saved.status}`);
if (!db.runs.at(-1)?.sql.includes("ON CONFLICT(user_id)")) throw new Error("dashboard save was not user-scoped and idempotent");

const invalid = await onRequestPut(context(request("PUT", "/api/dashboard/state", { state: { ...validState, profile: { ...validState.profile, targetMarks: "abc" } } }, { origin: "https://qa.example" })));
if (invalid.status !== 400) throw new Error(`invalid dashboard state was accepted: ${invalid.status}`);

const crossSite = await onRequestPut(context(request("PUT", "/api/dashboard/state", { state: validState }, { origin: "https://attacker.example" })));
if (crossSite.status !== 403) throw new Error(`cross-site dashboard write was accepted: ${crossSite.status}`);

db.row = { state_json: JSON.stringify(validState), state_version: 1, updated_at: "2026-12-12T10:00:00.000Z" };
const loaded = await onRequestGet(context(request("GET", "/api/dashboard/state")));
const loadedJson = await loaded.json();
if (loaded.status !== 200 || loadedJson.state?.profile?.targetMarks !== "65" || loadedJson.state?.practice?.["emechanics:0"]?.lastResult !== "incorrect" || loadedJson.state?.lastTopic !== "emechanics:0") throw new Error("stored dashboard state was not returned");

console.log(JSON.stringify({ ok: true, checks: ["auth-scoped GET", "idempotent PUT", "bounded state validation", "same-site write protection", "stored state round-trip"] }));
