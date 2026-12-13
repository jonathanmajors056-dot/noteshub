import { innovations } from "@/data/innovations";

export type SciloopSignal = {
  id: string;
  title: string;
  field: string;
  summary: string;
  source: string;
  sourceUrl: string;
  confidence: string;
  nextAction: string;
  evidenceKind: "primary" | "source";
};

export function listSciloopSignals(): SciloopSignal[] {
  return innovations.map((innovation) => ({
    id: innovation.slug,
    title: innovation.title,
    field: innovation.field,
    summary: innovation.summary,
    source: innovation.source,
    sourceUrl: innovation.evidence[0]?.url ?? "https://sciloop-final.vercel.app/sciloop-live",
    confidence: innovation.decision.confidence,
    nextAction: innovation.decision.nextAction,
    evidenceKind: "primary",
  }));
}

function localSignals() {
  return { source: "sciloop-local-adapter", signals: listSciloopSignals(), connected: false, curated: true };
}

function safeSource(value: unknown) {
  if (typeof value !== "string") return "";
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password ? url.href : "";
  } catch { return ""; }
}

export function normalizeSciloopFeed(payload: unknown) {
  if (!payload || typeof payload !== "object") return localSignals();
  const feed = payload as Record<string, unknown>;
  // A successful HTTP connection is not proof of a current news feed. SciLoop's
  // launch fallback repeats these known background briefs without source URLs.
  if (feed.fallback === true) return { ...localSignals(), source: "sciloop-remote-curated", connected: true };
  if (!Array.isArray(feed.articles)) return localSignals();
  const signals = feed.articles.flatMap((article): SciloopSignal[] => {
    if (!article || typeof article !== "object") return [];
    const item = article as Record<string, unknown>;
    const title = typeof item.title === "string" ? item.title.trim() : "";
    if (!title) return [];
    const slug = typeof item.slug === "string" && item.slug ? item.slug : title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    const known = innovations.find((innovation) => innovation.slug === slug);
    const sourceUrl = safeSource(known?.evidence[0]?.url ?? item.url);
    if (!sourceUrl) return [];
    return [{ id: slug, title, field: typeof item.subject === "string" ? item.subject : "Science", summary: typeof item.summary === "string" ? item.summary : "Follow the linked source for details.", source: typeof item.source === "string" ? item.source : "SciLoop source", sourceUrl, confidence: known?.decision.confidence ?? "Source not independently reviewed", nextAction: "Watch", evidenceKind: known ? "primary" : "source" }];
  });
  return signals.length ? { source: "sciloop-remote-adapter", signals, connected: true, curated: false } : localSignals();
}

export async function readSciloopSignals() {
  const baseUrl = process.env.SCILOOP_BASE_URL?.replace(/\/+$/, "");
  if (!baseUrl) return localSignals();
  try {
    const response = await fetch(`${baseUrl}/api/sciloop-ai-proxy/news?topic=science`, { cache: "no-store", signal: AbortSignal.timeout(6000) });
    if (!response.ok) throw new Error(`SciLoop feed returned ${response.status}`);
    return normalizeSciloopFeed(await response.json());
  } catch {
    return { ...localSignals(), source: "sciloop-remote-fallback" };
  }
}

export async function readSciloopStatus() {
  const baseUrl = process.env.SCILOOP_BASE_URL?.replace(/\/+$/, "");
  if (!baseUrl) return { connected: false, mode: "local-adapter", detail: "Using the bundled SciLoop innovation records." };
  try {
    const response = await fetch(`${baseUrl}/api/system-status`, { cache: "no-store", signal: AbortSignal.timeout(6000) });
    return { connected: response.ok, mode: "remote", baseUrl, status: response.status };
  } catch (error) {
    return { connected: false, mode: "remote-fallback", baseUrl, detail: error instanceof Error ? error.message : "Sciloop status unavailable" };
  }
}
