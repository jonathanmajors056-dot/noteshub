const SESSION_COOKIE = "nh_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;
// Pages Functions have a tight CPU budget; this QA-only local credential path
// is deliberately bounded. Production should use a managed auth provider.
const PASSWORD_ITERATIONS = 10000;

function bytesToBase64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

function base64UrlToBytes(value) {
  const normalized = value.replaceAll("-", "+").replaceAll("_", "/") + "=".repeat((4 - value.length % 4) % 4);
  const binary = atob(normalized);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

async function digest(value) {
  return bytesToBase64Url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))));
}

async function passwordHash(password, saltBytes, iterations = PASSWORD_ITERATIONS) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: saltBytes, iterations, hash: "SHA-256" }, key, 256);
  return { hash: bytesToBase64Url(new Uint8Array(bits)), iterations };
}

function constantTimeEqual(left, right) {
  const a = new TextEncoder().encode(left);
  const b = new TextEncoder().encode(right);
  let result = a.length ^ b.length;
  for (let index = 0; index < Math.max(a.length, b.length); index += 1) result |= (a[index % Math.max(1, a.length)] ?? 0) ^ (b[index % Math.max(1, b.length)] ?? 0);
  return result === 0;
}

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers } });
}

export function managedAuthConfig(env) {
  const url = env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL;
  const key = env.SUPABASE_PUBLISHABLE_KEY || env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (env.AUTH_PROVIDER !== "supabase" || !url || !key) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return null;
    return { url: parsed.href.replace(/\/$/, ""), key };
  } catch {
    return null;
  }
}

export function authRuntimeResponse(env) {
  if (env.RAZORPAY_MODE === "live" && (env.AUTH_MODE !== "managed" || !managedAuthConfig(env))) {
    return json({ error: "Managed authentication is not configured for Live Mode" }, 503);
  }
  return null;
}

function cookieValue(request, name) {
  return request.headers.get("cookie")?.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`))?.[1] ?? null;
}

function sessionCookie(token, maxAge = SESSION_TTL_SECONDS) {
  return `${SESSION_COOKIE}=${token}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
}

function originIsSameSite(request) {
  const origin = request.headers.get("origin");
  return !origin || origin === new URL(request.url).origin;
}

function validEmail(value) {
  return typeof value === "string" && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

async function readJson(request) {
  try {
    const body = await request.json();
    return body && typeof body === "object" ? body : null;
  } catch {
    return null;
  }
}

async function createSession(env, userId) {
  const token = bytesToBase64Url(crypto.getRandomValues(new Uint8Array(32)));
  const sessionHash = await digest(token);
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_TTL_SECONDS * 1000);
  await env.PAYMENT_DB.prepare("INSERT INTO payment_sessions (session_hash, user_id, created_at, expires_at) VALUES (?1, ?2, ?3, ?4)").bind(sessionHash, userId, now.toISOString(), expires.toISOString()).run();
  return { token, expires };
}

export async function requireAuth(context) {
  const runtimeResponse = authRuntimeResponse(context.env);
  if (runtimeResponse) return { response: runtimeResponse };
  if (!context.env.PAYMENT_DB) return { response: json({ error: "Payment ledger is not configured" }, 503) };
  const token = cookieValue(context.request, SESSION_COOKIE);
  if (!token || token.length < 40) return { response: json({ error: "Authentication required" }, 401) };
  const sessionHash = await digest(token);
  const row = await context.env.PAYMENT_DB.prepare("SELECT u.user_id, u.email FROM payment_sessions s JOIN payment_users u ON u.user_id = s.user_id WHERE s.session_hash = ?1 AND s.expires_at > ?2").bind(sessionHash, new Date().toISOString()).first();
  if (!row) return { response: json({ error: "Authentication required" }, 401) };
  return { user: { userId: row.user_id, email: row.email }, sessionHash };
}

export { PASSWORD_ITERATIONS, SESSION_COOKIE, base64UrlToBytes, constantTimeEqual, createSession, json, originIsSameSite, passwordHash, readJson, sessionCookie, validEmail };
