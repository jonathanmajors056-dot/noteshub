import { authRuntimeResponse, constantTimeEqual, createSession, json, originIsSameSite, passwordHash, readJson, sessionCookie, validEmail } from "./_shared.js";

export async function onRequestPost(context) {
  const { env, request } = context;
  const runtimeResponse = authRuntimeResponse(env);
  if (runtimeResponse) return runtimeResponse;
  if (!env.PAYMENT_DB || !env.PAYMENT_KV) return json({ error: "Authentication is not configured" }, 503);
  if (!originIsSameSite(request)) return json({ error: "Cross-site request rejected" }, 403);
  const body = await readJson(request);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!validEmail(email) || password.length < 1 || password.length > 128) return json({ error: "Invalid email or password" }, 400);
  const ip = request.headers.get("cf-connecting-ip") || "anonymous";
  const key = `rate:auth-login:v2:${ip}:${Math.floor(Date.now() / 900000)}`;
  const count = Number(await env.PAYMENT_KV.get(key) || 0);
  if (count >= 20) return json({ error: "Too many login attempts" }, 429);
  await env.PAYMENT_KV.put(key, String(count + 1), { expirationTtl: 1800 });
  const row = await env.PAYMENT_DB.prepare("SELECT user_id, email, password_salt, password_hash FROM payment_users WHERE email = ?1").bind(email).first();
  if (!row) return json({ error: "Invalid email or password" }, 401);
  const salt = Uint8Array.from(atob(row.password_salt), (character) => character.charCodeAt(0));
  const hashed = await passwordHash(password, salt);
  if (!constantTimeEqual(hashed.hash, row.password_hash)) return json({ error: "Invalid email or password" }, 401);
  const session = await createSession(env, row.user_id);
  return json({ user: { userId: row.user_id, email: row.email } }, 200, { "set-cookie": sessionCookie(session.token) });
}
