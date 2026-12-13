import { PASSWORD_ITERATIONS, authRuntimeResponse, createSession, json, originIsSameSite, passwordHash, readJson, sessionCookie, validEmail } from "./_shared.js";

export async function onRequestPost(context) {
  const { env, request } = context;
  const runtimeResponse = authRuntimeResponse(env);
  if (runtimeResponse) return runtimeResponse;
  if (!env.PAYMENT_DB || !env.PAYMENT_KV) return json({ error: "Authentication is not configured" }, 503);
  if (!originIsSameSite(request)) return json({ error: "Cross-site request rejected" }, 403);
  const body = await readJson(request);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!validEmail(email) || password.length < 12 || password.length > 128) return json({ error: "Use a valid email and a password of 12–128 characters" }, 400);
  const ip = request.headers.get("cf-connecting-ip") || "anonymous";
  const key = `rate:auth-register:v2:${ip}:${Math.floor(Date.now() / 900000)}`;
  const count = Number(await env.PAYMENT_KV.get(key) || 0);
  if (count >= 5) return json({ error: "Too many registration attempts" }, 429);
  await env.PAYMENT_KV.put(key, String(count + 1), { expirationTtl: 1800 });
  const existing = await env.PAYMENT_DB.prepare("SELECT user_id FROM payment_users WHERE email = ?1").bind(email).first();
  if (existing) return json({ error: "Unable to create account with those details" }, 409);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hashed = await passwordHash(password, salt, PASSWORD_ITERATIONS);
  const userId = crypto.randomUUID();
  await env.PAYMENT_DB.prepare("INSERT INTO payment_users (user_id, email, password_salt, password_hash, created_at) VALUES (?1, ?2, ?3, ?4, ?5)").bind(userId, email, btoa(String.fromCharCode(...salt)), hashed.hash, new Date().toISOString()).run();
  const session = await createSession(env, userId);
  return json({ user: { userId, email } }, 201, { "set-cookie": sessionCookie(session.token) });
}
