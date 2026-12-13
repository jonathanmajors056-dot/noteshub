import { onRequestGet as overviewGet } from "../functions/api/admin/overview.js";
import { onRequestPost as contentPost } from "../functions/api/admin/content.js";
import { onRequestPost as jobsPost } from "../functions/api/admin/jobs.js";
import { onRequestPost as feedbackPost } from "../functions/api/content/feedback.js";
import { onRequestPost as resourcePost } from "../functions/api/admin/resources.js";
import { onRequestPost as rollbackPost } from "../functions/api/admin/rollback.js";

const token = "admin-unit-test-session-token-012345678901234567890";

class Statement {
  constructor(db, sql) { this.db = db; this.sql = sql; this.values = []; }
  bind(...values) { this.values = values; return this; }
  async run() { this.db.runs.push({ sql: this.sql, values: this.values }); return { success: true }; }
  async first() { return this.db.first(this.sql, this.values); }
  async all() { return this.db.all(this.sql, this.values); }
}

class FakeDb {
  constructor(user) { this.user = user; this.runs = []; }
  prepare(sql) { return new Statement(this, sql); }
  async first(sql) {
    if (sql.includes("payment_sessions")) return this.user;
    if (sql.includes("WHERE content_id")) return { content_id: "source-content-v1", subject_id: "emechanics", unit_index: 0, content_json: JSON.stringify({ rapid: "Rapid", exam: "Exam", deep: "Deep", recall: "Recall", practice: { question: "Question", answer: "Answer" } }), source_json: JSON.stringify({ syllabusVersion: "AY 2024-25", references: ["official syllabus"], origin: "admin-authored", lastUpdated: "2026-12-12" }) };
    if (sql.includes("MAX(version)")) return { version: 0 };
    if (sql.includes("COUNT(*)")) return { count: 0 };
    throw new Error(`Unexpected first query: ${sql}`);
  }
  async all(sql) { if (sql.includes("noteshub_content_versions")) return { results: [] }; return { results: [] }; }
}

const admin = { user_id: "admin_user", email: "admin@example.test" };
const regular = { user_id: "student_user", email: "student@example.test" };
const db = new FakeDb(admin);
const env = { PAYMENT_DB: db, RAZORPAY_MODE: "test", AUTH_MODE: "qa_password", NOTESHUB_ADMIN_EMAILS: "admin@example.test" };
const request = (method, path, body, headers = {}) => new Request(`https://qa.example${path}`, { method, headers: { cookie: `nh_session=${token}`, ...(body ? { "content-type": "application/json" } : {}), ...headers }, ...(body ? { body: JSON.stringify(body) } : {}) });
const context = (requestValue, envValue = env) => ({ request: requestValue, env: envValue });

const overview = await overviewGet(context(request("GET", "/api/admin/overview")));
if (overview.status !== 200) throw new Error(`admin overview failed: ${overview.status}`);

const denied = await overviewGet(context(request("GET", "/api/admin/overview"), { ...env, PAYMENT_DB: new FakeDb(regular) }));
if (denied.status !== 403) throw new Error(`regular user reached admin overview: ${denied.status}`);

const content = { rapid: "Rapid", exam: "Exam", deep: "Deep", recall: "Recall", practice: { question: "Question", answer: "Answer" } };
const source = { syllabusVersion: "AY 2024-25", references: ["official syllabus"], origin: "admin-authored", lastUpdated: "2026-12-12" };
const rejectedApproval = await contentPost(context(request("POST", "/api/admin/content", { subjectId: "emechanics", unitIndex: 0, status: "published", verificationStatus: "unreviewed", content, source }, { origin: "https://qa.example" })));
if (rejectedApproval.status !== 400) throw new Error(`unverified content was publishable: ${rejectedApproval.status}`);

const saved = await contentPost(context(request("POST", "/api/admin/content", { subjectId: "emechanics", unitIndex: 0, status: "draft", verificationStatus: "unreviewed", content, source }, { origin: "https://qa.example" })));
if (saved.status !== 201 || !db.runs.at(-1)?.sql.includes("noteshub_content_versions")) throw new Error(`draft save failed: ${saved.status}`);

const rollback = await rollbackPost(context(request("POST", "/api/admin/content/rollback", { contentId: "source-content-v1" }, { origin: "https://qa.example" })));
if (rollback.status !== 201 || !db.runs.at(-1)?.sql.includes("verification_status")) throw new Error(`rollback draft failed: ${rollback.status}`);

const job = await jobsPost(context(request("POST", "/api/admin/jobs", { jobType: "verify", subjectId: "emechanics", unitIndex: 0 }, { origin: "https://qa.example" })));
if (job.status !== 201 || !db.runs.at(-1)?.sql.includes("noteshub_generation_jobs")) throw new Error(`job queue failed: ${job.status}`);

const feedback = await feedbackPost(context(request("POST", "/api/content/feedback", { subjectId: "emechanics", unitIndex: 0, kind: "unclear", message: "Explain the sign convention." }, { origin: "https://qa.example" })));
if (feedback.status !== 201 || !db.runs.at(-1)?.sql.includes("noteshub_content_feedback")) throw new Error(`feedback submission failed: ${feedback.status}`);

const crossSite = await jobsPost(context(request("POST", "/api/admin/jobs", { jobType: "verify", subjectId: "emechanics", unitIndex: 0 }, { origin: "https://attacker.example" })));
if (crossSite.status !== 403) throw new Error(`cross-site admin write accepted: ${crossSite.status}`);

const noStorage = await resourcePost(context(request("POST", "/api/admin/resources", null, { origin: "https://qa.example" })));
if (noStorage.status !== 503) throw new Error(`resource upload did not fail closed without R2: ${noStorage.status}`);

console.log(JSON.stringify({ ok: true, checks: ["admin allowlist", "admin overview", "publication quality gate", "versioned draft write", "append-only rollback draft", "bounded verification queue", "student feedback write", "same-site admin protection", "resource upload fails closed without R2"] }));
