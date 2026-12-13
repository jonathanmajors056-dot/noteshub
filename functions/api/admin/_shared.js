import { json, originIsSameSite, readJson, requireAuth } from "../auth/_shared.js";

const SUBJECT_ID = /^[a-z0-9_-]{1,80}$/;
const STATUSES = new Set(["draft", "review", "approved", "published", "rejected"]);
const VERIFICATION_STATUSES = new Set(["unreviewed", "passed", "failed", "needs-review"]);
const JOB_TYPES = new Set(["generate", "verify"]);

export async function requireAdmin(context) {
  const auth = await requireAuth(context);
  if (auth.response) return auth;
  const allowed = String(context.env.NOTESHUB_ADMIN_EMAILS || "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
  if (!allowed.includes(String(auth.user.email || "").toLowerCase())) return { response: json({ error: "Admin access required" }, 403) };
  return auth;
}

export function sameSiteWrite(context) {
  return originIsSameSite(context.request) ? null : json({ error: "Cross-site request rejected" }, 403);
}

export function bodyTooLarge(request, maxBytes = 50000) {
  const length = Number(request.headers.get("content-length") || 0);
  return length > maxBytes ? json({ error: "Request body is too large" }, 413) : null;
}

export function boundedText(value, maxLength) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

export function validSubjectId(value) { return typeof value === "string" && SUBJECT_ID.test(value); }
export function validUnitIndex(value) { return Number.isInteger(value) && value >= 0 && value <= 999; }

export function normalizeContent(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const practice = input.practice && typeof input.practice === "object" && !Array.isArray(input.practice) ? input.practice : {};
  const content = {
    rapid: boundedText(input.rapid, 8000),
    exam: boundedText(input.exam, 16000),
    deep: boundedText(input.deep, 20000),
    recall: boundedText(input.recall, 4000),
    practice: { question: boundedText(practice.question, 4000), answer: boundedText(practice.answer, 8000) },
  };
  if (Object.values(content).some((value) => typeof value === "string" && !value) || !content.practice.question || !content.practice.answer) return null;
  return content;
}

export function normalizeSource(input) {
  const source = input && typeof input === "object" && !Array.isArray(input) ? input : {};
  const references = Array.isArray(source.references) ? source.references.filter((value) => typeof value === "string").slice(0, 20).map((value) => value.trim().slice(0, 300)).filter(Boolean) : [];
  const result = {
    syllabusVersion: boundedText(source.syllabusVersion, 100),
    references,
    origin: boundedText(source.origin, 100),
    lastUpdated: boundedText(source.lastUpdated, 40),
  };
  return result.syllabusVersion && result.references.length ? result : null;
}

export function normalizeStatus(value) { return STATUSES.has(value) ? value : "draft"; }
export function normalizeVerificationStatus(value) { return VERIFICATION_STATUSES.has(value) ? value : "unreviewed"; }
export function normalizeJobType(value) { return JOB_TYPES.has(value) ? value : null; }

export async function contentHash(content, source) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify({ content, source })));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function parseBody(request) {
  return readJson(request);
}
