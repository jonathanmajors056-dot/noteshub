import { json, originIsSameSite, requireAuth, sessionCookie } from "./_shared.js";

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!originIsSameSite(request)) return json({ error: "Cross-site request rejected" }, 403);
  const auth = await requireAuth(context);
  if (!auth.response) await env.PAYMENT_DB.prepare("DELETE FROM payment_sessions WHERE session_hash = ?1").bind(auth.sessionHash).run();
  return json({ loggedOut: true }, 200, { "set-cookie": sessionCookie("", 0) });
}
