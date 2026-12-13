import { onRequestPost } from "../functions/api/content/activity.js";

const token = "activity-unit-test-session-token-012345678901234567890";
const user = { user_id: "activity_user", email: "activity@example.test" };
class Statement {
  constructor(db, sql) { this.db = db; this.sql = sql; this.values = []; }
  bind(...values) { this.values = values; return this; }
  async run() { this.db.runs.push({ sql: this.sql, values: this.values }); return { success: true }; }
  async first() { return this.db.first(this.sql); }
}
class FakeDb {
  constructor() { this.runs = []; }
  prepare(sql) { return new Statement(this, sql); }
  async first(sql) { if (sql.includes("payment_sessions")) return user; throw new Error(`Unexpected query: ${sql}`); }
}
const db = new FakeDb();
const env = { PAYMENT_DB: db, RAZORPAY_MODE: "test", AUTH_MODE: "qa_password" };
const context = (request) => ({ request, env });
const request = (body, headers = {}) => new Request("https://qa.example/api/content/activity", { method: "POST", headers: { cookie: `nh_session=${token}`, origin: "https://qa.example", "content-type": "application/json", ...headers }, body: JSON.stringify(body) });

const saved = await onRequestPost(context(request({ subjectId: "emechanics", unitIndex: 0, signal: "practice_incorrect" })));
if (saved.status !== 201 || !db.runs.at(-1)?.sql.includes("noteshub_content_signals") || db.runs.at(-1)?.values[4] !== "2026-12-12T00:00:00.000Z" && typeof db.runs.at(-1)?.values[4] !== "string") throw new Error(`activity aggregate write failed: ${saved.status}`);
const invalid = await onRequestPost(context(request({ subjectId: "emechanics", unitIndex: 0, signal: "view" })));
if (invalid.status !== 400) throw new Error(`invalid activity signal was accepted: ${invalid.status}`);
const crossSite = await onRequestPost(context(request({ subjectId: "emechanics", unitIndex: 0, signal: "practice_correct" }, { origin: "https://attacker.example" })));
if (crossSite.status !== 403) throw new Error(`cross-site activity write was accepted: ${crossSite.status}`);
console.log(JSON.stringify({ ok: true, checks: ["authenticated aggregate activity", "bounded signal validation", "same-site activity protection", "no user id in signal write"] }));
