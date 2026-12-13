import type { Opportunity } from "@/data/opportunities";

export function localDay(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function daysUntil(deadline: string, today: string) {
  return Math.round((Date.parse(`${deadline}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000);
}
export function deadlineText(item: Opportunity, today: string) {
  const date = new Date(`${item.deadline}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  if (!today) return date;
  const days = daysUntil(item.deadline, today);
  return `${date} · ${days < 0 ? "closed" : days === 0 ? "today" : `${days}d left`}`;
}
export type Filters = { query: string; category: string; format: string; horizon: string; city: string; sort: string };
export const defaultFilters: Filters = { query: "", category: "All", format: "Any format", horizon: "Any deadline", city: "", sort: "Recommended" };
export function matchesFilters(item: Opportunity, lens: Filters, today: string) {
  const days = today ? daysUntil(item.deadline, today) : null;
  const dateMatch = lens.horizon === "Any deadline" || (days !== null && days >= 0 && (lens.horizon === "Next 7 days" ? days <= 7 : item.deadline.slice(0, 7) === today.slice(0, 7)));
  return (lens.category === "All" || item.category === lens.category) && (lens.format === "Any format" || item.format === lens.format) && dateMatch &&
    (!lens.city.trim() || item.format === "online" || item.location.toLowerCase().includes(lens.city.trim().toLowerCase())) &&
    `${item.title} ${item.description} ${item.organization} ${item.tags.join(" ")}`.toLowerCase().includes(lens.query.trim().toLowerCase());
}

export type DraftInput = { title: string; sourceUrl: string; context: string };
export type Draft = DraftInput & { id: string; createdAt: string };
export function validateDraft(value: unknown): { draft: DraftInput; error?: never } | { error: string; draft?: never } {
  if (!value || typeof value !== "object") return { error: "Enter a title, source link and student context." };
  const v = value as Record<string, unknown>;
  if (!["title", "sourceUrl", "context"].every((key) => typeof v[key] === "string")) return { error: "All fields must be text." };
  const draft = { title: (v.title as string).trim(), sourceUrl: (v.sourceUrl as string).trim(), context: (v.context as string).trim() };
  if (draft.title.length < 5 || draft.title.length > 160) return { error: "Use a title between 5 and 160 characters." };
  if (draft.context.length < 20 || draft.context.length > 2000) return { error: "Add 20–2,000 characters of student context." };
  try { const url = new URL(draft.sourceUrl); if (!["https:", "http:"].includes(url.protocol) || url.username || url.password || draft.sourceUrl.length > 2000) throw new Error(); }
  catch { return { error: "Use a complete http or https source link without credentials." }; }
  return { draft };
}

export function projectile(speed: number, angle: number, gravity: number) {
  const radians = angle * Math.PI / 180;
  const vx = speed * Math.cos(radians), vy = speed * Math.sin(radians);
  const flight = 2 * vy / gravity;
  return { range: vx * flight, height: vy * vy / (2 * gravity), flight, points: Array.from({ length: 61 }, (_, i) => { const t = flight * i / 60; return { x: vx * t, y: Math.max(0, vy * t - .5 * gravity * t * t), t }; }) };
}
export function wavePoints(amplitude: number, frequency: number, phase: number) {
  return Array.from({ length: 161 }, (_, i) => ({ x: i / 160, y: amplitude * Math.sin(2 * Math.PI * frequency * i / 160 + phase * Math.PI / 180) }));
}
