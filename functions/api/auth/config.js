import { authRuntimeResponse, json, managedAuthConfig } from "./_shared.js";

export async function onRequestGet({ env }) {
  const runtimeResponse = authRuntimeResponse(env);
  if (runtimeResponse) return runtimeResponse;
  const config = managedAuthConfig(env);
  if (!config) return json({ enabled: false }, 200);
  return json({ enabled: true, provider: "supabase", url: config.url, publishableKey: config.key });
}
