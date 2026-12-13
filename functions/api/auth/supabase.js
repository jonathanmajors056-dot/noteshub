import { authRuntimeResponse, createSession, json, managedAuthConfig, originIsSameSite, passwordHash, readJson, sessionCookie, validEmail } from "./_shared.js";

function randomSalt() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...bytes));
}

async function providerUser(config, accessToken) {
  const response = await fetch(`${config.url}/auth/v1/user`, { headers: { apikey: config.key, authorization: `Bearer ${accessToken}` }, cache: "no-store" });
  if (!response.ok) return null;
  const body = await response.json().catch(() => null);
  return body && typeof body === "object" ? body : null;
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const runtimeResponse = authRuntimeResponse(env);
  if (runtimeResponse) return runtimeResponse;
  if (!originIsSameSite(request)) return json({ error: "Cross-site request rejected" }, 403);
  if (!env.PAYMENT_DB) return json({ error: "Payment ledger is not configured" }, 503);
  const config = managedAuthConfig(env);
  if (!config) return json({ error: "Managed authentication is not configured" }, 503);
  const body = await readJson(request);
  const accessToken = body && typeof body.accessToken === "string" && body.accessToken.length >= 20 && body.accessToken.length <= 4096 ? body.accessToken : "";
  if (!accessToken) return json({ error: "A provider access token is required" }, 400);

  const provider = await providerUser(config, accessToken);
  const subject = provider && typeof provider.id === "string" && /^[0-9a-f-]{20,128}$/i.test(provider.id) ? provider.id : "";
  const email = provider && typeof provider.email === "string" && validEmail(provider.email) ? provider.email.trim().toLowerCase() : "";
  if (!subject || !email) return json({ error: "Provider identity could not be verified" }, 401);

  let identity = await env.PAYMENT_DB.prepare("SELECT i.user_id, u.email FROM payment_external_identities i JOIN payment_users u ON u.user_id = i.user_id WHERE i.provider = ?1 AND i.subject = ?2 LIMIT 1").bind("supabase", subject).first();
  if (!identity) {
    const userId = `supabase_${subject}`;
    const salt = randomSalt();
    const placeholderPassword = `${crypto.randomUUID()}${crypto.randomUUID()}`;
    const hashed = await passwordHash(placeholderPassword, Uint8Array.from(atob(salt), (character) => character.charCodeAt(0)));
    try {
      await env.PAYMENT_DB.batch([
        env.PAYMENT_DB.prepare("INSERT OR IGNORE INTO payment_users (user_id, email, password_salt, password_hash, created_at) VALUES (?1, ?2, ?3, ?4, ?5)").bind(userId, email, salt, hashed.hash, new Date().toISOString()),
        env.PAYMENT_DB.prepare("INSERT OR IGNORE INTO payment_external_identities (provider, subject, user_id, email, created_at) VALUES (?1, ?2, ?3, ?4, ?5)").bind("supabase", subject, userId, email, new Date().toISOString()),
      ]);
    } catch {
      return json({ error: "Managed account identity could not be created" }, 503);
    }
    identity = await env.PAYMENT_DB.prepare("SELECT i.user_id, u.email FROM payment_external_identities i JOIN payment_users u ON u.user_id = i.user_id WHERE i.provider = ?1 AND i.subject = ?2 LIMIT 1").bind("supabase", subject).first();
  }
  if (!identity?.user_id) return json({ error: "Managed account identity is unavailable" }, 503);
  const session = await createSession(env, identity.user_id);
  return json({ user: { userId: identity.user_id, email: identity.email } }, 200, { "set-cookie": sessionCookie(session.token) });
}
