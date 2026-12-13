import { json, requireAuth } from "./_shared.js";

export async function onRequestGet(context) {
  const auth = await requireAuth(context);
  if (auth.response) return auth.response;
  return json({ authenticated: true, user: auth.user });
}
