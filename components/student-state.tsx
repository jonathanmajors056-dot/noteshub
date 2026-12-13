"use client";

import { createContext, startTransition, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { opportunities, type Opportunity } from "@/data/opportunities";
import { deriveLearningProfile, learningEventKey, normalizeLearningEvent, type LearningEvent, type LearningEventType, type LearningProfile } from "@/lib/learning-engine";
import { localDay, validateDraft, type Draft, type DraftInput } from "@/lib/student-tools";

type LocalProfile = { name: string; interest: string; goal: string };
type StudentState = {
  saved: string[]; events: LearningEvent[]; drafts: Draft[]; notes: Record<string, string>; localProfile: LocalProfile;
  profile: LearningProfile; ready: boolean; storageAvailable: boolean; today: string; linked: boolean | null; shared: boolean;
  toggleSave: (item: Opportunity) => void; record: (item: Opportunity, type: LearningEventType, value?: "useful" | "not-useful") => void;
  resetLearning: () => Promise<void>; updateProfile: (profile: LocalProfile) => void; updateNote: (id: string, note: string) => void;
  addDraft: (draft: DraftInput) => boolean; announce: (message: string) => void;
};
const StudentContext = createContext<StudentState | null>(null);
const emptyLocalProfile: LocalProfile = { name: "", interest: "Still exploring", goal: "" };
const ids = new Set(opportunities.map((item) => item.id));

export function StudentProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState<string[]>([]);
  const [events, setEvents] = useState<LearningEvent[]>([]);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [localProfile, setLocalProfile] = useState(emptyLocalProfile);
  const [ready, setReady] = useState(false);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [today, setToday] = useState("");
  const [linked, setLinked] = useState<boolean | null>(null);
  const [shared, setShared] = useState(false);
  const [toast, setToast] = useState({ message: "", id: 0 });
  const epoch = useRef(0);
  const syncChain = useRef<Promise<unknown>>(Promise.resolve());
  const announce = (message: string) => setToast((current) => ({ message, id: current.id + 1 }));

  useEffect(() => {
    let localEvents: LearningEvent[] = [];
    try {
      const read = (key: string, fallback: string) => { try { return JSON.parse(window.localStorage.getItem(key) ?? fallback); } catch { return JSON.parse(fallback); } };
      const storedSaved: unknown = read("nextup:saved", "[]");
      const storedEvents: unknown = read("nextup:learning-events", "[]");
      const desk = read("nextup:desk:v1", "{}") as Record<string, unknown> | null;
      localEvents = Array.isArray(storedEvents) ? storedEvents.map(normalizeLearningEvent).filter((event): event is LearningEvent => event !== null).slice(-80) : [];
      const rawProfile = desk?.profile as Partial<LocalProfile> | undefined;
      const restoredProfile = { name: typeof rawProfile?.name === "string" ? rawProfile.name.slice(0, 60) : "", interest: typeof rawProfile?.interest === "string" ? rawProfile.interest : "Still exploring", goal: typeof rawProfile?.goal === "string" ? rawProfile.goal.slice(0, 500) : "" };
      const restoredNotes = desk?.notes && typeof desk.notes === "object" ? Object.fromEntries(Object.entries(desk.notes).filter(([id, value]) => ids.has(id) && typeof value === "string").map(([id, value]) => [id, String(value).slice(0, 500)])) : {};
      const restoredDrafts = Array.isArray(desk?.drafts) ? desk.drafts.filter((draft): draft is Draft => Boolean(draft && !validateDraft(draft).error && typeof draft.id === "string" && typeof draft.createdAt === "string")).slice(-20) : [];
      startTransition(() => { setSaved(Array.isArray(storedSaved) ? [...new Set(storedSaved.filter((id): id is string => typeof id === "string" && ids.has(id)))] : []); setEvents(localEvents); setLocalProfile(restoredProfile); setNotes(restoredNotes); setDrafts(restoredDrafts); setToday(localDay()); setReady(true); });
    } catch { startTransition(() => { setStorageAvailable(false); setToday(localDay()); setReady(true); }); }
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 8000);
    const fetchJson = (url: string) => fetch(url, { signal: controller.signal }).then((r) => { if (!r.ok) throw new Error(); return r.json(); });
    const initialEpoch = epoch.current;
    void fetchJson("/api/learning/profile").then((data) => {
      if (controller.signal.aborted || epoch.current !== initialEpoch) return;
      if (Array.isArray(data.events)) {
        const serverEvents = data.events.map(normalizeLearningEvent).filter((e: LearningEvent | null): e is LearningEvent => e !== null);
        setEvents((current) => [...new Map([...serverEvents, ...localEvents, ...current].map((e: LearningEvent) => [learningEventKey(e), e])).values()].sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp)).slice(-80));
      }
    }).catch(() => undefined);
    void fetchJson("/api/learning/status").then((data) => setShared(Boolean(data.ready))).catch(() => undefined);
    void fetchJson("/api/sciloop/status").then((data) => setLinked(Boolean(data.connected))).catch(() => setLinked(false));
    const dayTimer = window.setInterval(() => setToday(localDay()), 60000);
    return () => { controller.abort(); clearTimeout(timeout); clearInterval(dayTimer); };
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem("nextup:saved", JSON.stringify(saved));
      window.localStorage.setItem("nextup:learning-events", JSON.stringify(events.slice(-80)));
      window.localStorage.setItem("nextup:desk:v1", JSON.stringify({ profile: localProfile, notes, drafts }));
    } catch { startTransition(() => setStorageAvailable(false)); }
  }, [saved, events, notes, drafts, localProfile, ready]);

  useEffect(() => { if (!toast.message) return; const timer = window.setTimeout(() => setToast((current) => ({ ...current, message: "" })), 4200); return () => clearTimeout(timer); }, [toast]);
  const profile = useMemo(() => deriveLearningProfile(events), [events]);
  const record: StudentState["record"] = (item, type, value) => {
    const event: LearningEvent = { type, opportunityId: item.id, category: item.category, format: item.format, tags: item.tags, value, timestamp: new Date().toISOString() };
    setEvents((current) => [...current, event].slice(-80));
    // Serialize writes so cookie fallback cannot lose overlapping feedback.
    syncChain.current = syncChain.current.then(() => fetch("/api/learning/profile", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ events: [event] }), signal: AbortSignal.timeout(8000) })).catch(() => undefined);
    if (type === "feedback") announce(value === "useful" ? "Feedback saved. More signals like this will rise." : "Feedback saved. This signal will move down your stream.");
  };
  const toggleSave = (item: Opportunity) => {
    const exists = saved.includes(item.id);
    setSaved((current) => exists ? current.filter((id) => id !== item.id) : [...current, item.id]);
    record(item, exists ? "unsave" : "save");
    announce(exists ? "Removed from your shortlist." : "Saved to your shortlist.");
  };
  const resetLearning = async () => {
    epoch.current += 1;
    await syncChain.current;
    const response = await fetch("/api/learning/profile", { method: "DELETE", signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error("Your profile could not be reset. Try again.");
    setEvents([]); announce("Recommendation history reset. Your shortlist is unchanged.");
  };
  const addDraft = (input: DraftInput) => {
    if (validateDraft(input).error) return false;
    try {
      const next = [...drafts, { ...input, id: crypto.randomUUID(), createdAt: new Date().toISOString() }].slice(-20);
      window.localStorage.setItem("nextup:desk:v1", JSON.stringify({ profile: localProfile, notes, drafts: next }));
      setDrafts(next); return true;
    } catch { setStorageAvailable(false); return false; }
  };
  return <StudentContext.Provider value={{ saved, events, drafts, notes, localProfile, profile, ready, storageAvailable, today, linked, shared, toggleSave, record, resetLearning, announce, addDraft, updateProfile: (value) => { setLocalProfile(value); announce("Local profile updated on this browser."); }, updateNote: (id, note) => setNotes((current) => ({ ...current, [id]: note.slice(0, 500) })) }}>
    {children}
    <div className="toast-region" role="status" aria-live="polite" aria-atomic="true">{toast.message && <div className="toast" key={toast.id}><span aria-hidden="true">✦</span>{toast.message}</div>}</div>
  </StudentContext.Provider>;
}
export function useStudent() { const state = useContext(StudentContext); if (!state) throw new Error("StudentProvider is required"); return state; }
