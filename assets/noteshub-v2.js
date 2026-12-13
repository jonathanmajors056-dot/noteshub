(() => {
  "use strict";

  const SUBJECTS = typeof __NOTESHUB_SUBJECTS__ !== "undefined" && Array.isArray(__NOTESHUB_SUBJECTS__) ? __NOTESHUB_SUBJECTS__ : [];
  const PYQ_FOLDER_URL = "https://drive.google.com/drive/folders/1iELomFXDjzvC90V-uDDjpljxdUhbh2MT";
  const NOTE_PACKS = {};
  const REMAINING = SUBJECTS.filter((subject) => subject && subject.branch === "first" && subject.id !== "math1");
  const STORAGE_KEY = "noteshub:v2:dashboard";
  const MODES = {
    "7 days": "Cover every high-priority unit once, then use the final day for recall and error review.",
    "3 days": "Prioritize the first two units of each subject, recurring PYQ patterns, and a short recall check.",
    "24 hours": "Use one pass of essential definitions, formulas, diagrams, and the most repeated question patterns.",
    "6 hours": "Choose the highest-value units only; alternate 25-minute study blocks with five-minute recall checks.",
    "1 hour": "Read the rapid revision points, write the key formulas from memory, and review only marked weak concepts.",
  };
  const COLORS = ["#b78bff", "#a63c27", "#2f7562", "#c19a58", "#4f78b7"];
  const DEFAULT_STATE = {
    profile: { branch: "common", semester: "all", dailyMinutes: 60, preparation: "Building", targetMarks: "" },
    completed: {},
    recall: {},
    practice: {},
    lastTopic: "",
    schedule: [],
    mode: "7 days",
    updatedAt: "",
  };
  let state = readState();
  let openSubjectId = null;
  let notesReady = false;
  let notesPromise = null;
  let remoteStateLoaded = false;
  let remotePersistence = null;
  let remoteStatePromise = null;
  let remoteSaveTimer = null;

  function loadNotes() {
    if (notesReady) return Promise.resolve();
    if (!notesPromise) notesPromise = fetch("/data/noteshub-v2-notes.json", { credentials: "omit" })
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("note pack unavailable")))
      .then((payload) => { Object.assign(NOTE_PACKS, payload?.subjects || {}); notesReady = true; })
      .catch(() => { notesReady = true; });
    return notesPromise;
  }

  function freshState() {
    return { profile: { ...DEFAULT_STATE.profile }, completed: {}, recall: {}, practice: {}, lastTopic: "", schedule: [], mode: DEFAULT_STATE.mode };
  }
  function readState() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return freshState();
      const parsed = JSON.parse(raw);
      return {
        ...freshState(),
        ...parsed,
        profile: { ...DEFAULT_STATE.profile, ...(parsed.profile || {}) },
        completed: parsed.completed && typeof parsed.completed === "object" ? parsed.completed : {},
        recall: parsed.recall && typeof parsed.recall === "object" ? parsed.recall : {},
        practice: parsed.practice && typeof parsed.practice === "object" ? parsed.practice : {},
        lastTopic: typeof parsed.lastTopic === "string" ? parsed.lastTopic : "",
        schedule: Array.isArray(parsed.schedule) ? parsed.schedule.filter((entry) => entry && entry.subjectId && entry.date) : [],
      };
    } catch {
      return freshState();
    }
  }

  function persist() {
    state.updatedAt = new Date().toISOString();
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* Browser storage is optional. */ }
    queueRemoteSave();
  }

  function queueRemoteSave() {
    if (!remoteStateLoaded || remotePersistence !== true) return;
    window.clearTimeout(remoteSaveTimer);
    remoteSaveTimer = window.setTimeout(() => { void saveRemoteState(); }, 500);
  }

  async function saveRemoteState() {
    if (!remoteStateLoaded || remotePersistence !== true) return;
    try {
      const response = await fetch("/api/dashboard/state", { method: "PUT", credentials: "include", headers: { "content-type": "application/json" }, body: JSON.stringify({ state }) });
      if (!response.ok && response.status === 401) remotePersistence = false;
    } catch { /* Local storage remains the offline fallback. */ }
  }

  function recordActivity(subjectId, index, result) {
    const send = () => {
      if (remotePersistence !== true) return;
      void fetch("/api/content/activity", { method: "POST", credentials: "include", headers: { "content-type": "application/json" }, body: JSON.stringify({ subjectId, unitIndex: index, signal: result === "correct" ? "practice_correct" : "practice_incorrect" }) }).catch(() => { /* Aggregate signals are optional. */ });
    };
    if (remoteStatePromise) void remoteStatePromise.then(send);
    else send();
  }

  function loadRemoteState() {
    if (remoteStatePromise) return remoteStatePromise;
    remoteStatePromise = fetch("/api/dashboard/state", { credentials: "include" })
      .then(async (response) => {
        if (response.status === 401) { remotePersistence = false; return null; }
        if (!response.ok) return null;
        remotePersistence = true;
        const payload = await response.json();
        if (!payload?.state) return payload;
        const remoteTime = Date.parse(payload.updatedAt || "");
        const localTime = Date.parse(state.updatedAt || "");
        if (!localTime || (remoteTime && remoteTime >= localTime)) {
          state = { ...freshState(), ...payload.state, profile: { ...DEFAULT_STATE.profile, ...(payload.state.profile || {}) } };
          try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* Browser storage is optional. */ }
        } else {
          queueRemoteSave();
        }
        return payload;
      })
      .catch(() => null)
      .finally(() => { remoteStateLoaded = true; queueRemoteSave(); });
    return remoteStatePromise;
  }

  function esc(value) {
    return String(value ?? "").replace(/[&<>'"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[character]));
  }

  function subject(id) { return REMAINING.find((item) => item.id === id); }
  function units(item) { return Array.isArray(item?.units) ? item.units : []; }
  function unitKey(subjectId, index) { return `${subjectId}:${index}`; }
  function practiceRecord(subjectId, index) { return state.practice?.[unitKey(subjectId, index)] || null; }
  function reviewDue(record) { return !record?.nextReviewAt || Number.isNaN(Date.parse(record.nextReviewAt)) || Date.parse(record.nextReviewAt) <= Date.now(); }
  function reviewLabel(record) {
    if (!record?.nextReviewAt || reviewDue(record)) return "Due for review now";
    return `Next review ${formatDateTime(record.nextReviewAt)}`;
  }
  function formatDateTime(value) {
    try { return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(value)); } catch { return value; }
  }
  function reviewDelayHours(item, result) {
    const exam = nextScheduledExam(item?.id);
    const days = exam ? daysUntil(exam.date) : null;
    if (result === "incorrect") return days !== null && days <= 1 ? 2 : days !== null && days <= 3 ? 6 : 24;
    return days !== null && days <= 1 ? 4 : days !== null && days <= 3 ? 12 : 48;
  }
  function savePractice(subjectId, index, result) {
    const key = unitKey(subjectId, index);
    if (!state.practice || typeof state.practice !== "object" || Array.isArray(state.practice)) state.practice = {};
    if (!state.recall || typeof state.recall !== "object" || Array.isArray(state.recall)) state.recall = {};
    const item = subject(subjectId);
    const previous = practiceRecord(subjectId, index);
    const now = new Date();
    const next = new Date(now.getTime() + (reviewDelayHours(item, result) * 60 * 60 * 1000));
    const attempts = Math.min(100, Number(previous?.attempts || 0) + 1);
    state.practice[key] = {
      attempts,
      correct: Math.min(attempts, Number(previous?.correct || 0) + (result === "correct" ? 1 : 0)),
      incorrect: Math.min(attempts, Number(previous?.incorrect || 0) + (result === "incorrect" ? 1 : 0)),
      lastResult: result,
      lastAt: now.toISOString(),
      nextReviewAt: next.toISOString(),
    };
    state.recall[key] = result === "correct" ? "know" : "review";
    state.lastTopic = key;
    persist();
    recordActivity(subjectId, index, result);
  }
  function progress(item) {
    const total = units(item).length;
    const done = units(item).filter((_, index) => state.completed[unitKey(item.id, index)]).length;
    return { done, total, percent: total ? Math.round((done / total) * 100) : 0 };
  }
  function applicableSubjects() {
    return REMAINING.filter((item) => state.profile.semester === "all" || String(item.semester) === state.profile.semester);
  }
  function totalProgress() {
    const all = applicableSubjects().map(progress);
    const total = all.reduce((sum, item) => sum + item.total, 0);
    const done = all.reduce((sum, item) => sum + item.done, 0);
    return { done, total, percent: total ? Math.round((done / total) * 100) : 0 };
  }
  function nextScheduledExam(itemId) {
    return state.schedule
      .filter((entry) => entry.subjectId === itemId && daysUntil(entry.date) >= 0)
      .sort((a, b) => a.date.localeCompare(b.date))[0] || null;
  }
  function unitPriority(item, index) {
    if (!item || state.completed[unitKey(item.id, index)]) return Number.NEGATIVE_INFINITY;
    const itemProgress = progress(item);
    const exam = nextScheduledExam(item.id);
    const days = exam ? daysUntil(exam.date) : null;
    const incompleteUnits = Math.max(1, itemProgress.total - itemProgress.done);
    const estimatedMinutes = Math.max(10, Math.round(Number(item.minutes || 30) / Math.max(1, itemProgress.total)));
    let score = 0;
    if (days !== null) score += days === 0 ? 80 : Math.max(10, 70 - (days * 3));
    if (state.recall[item.id] === "review" || state.recall[unitKey(item.id, index)] === "review") score += 30;
    const practice = practiceRecord(item.id, index);
    if (practice?.lastResult === "incorrect") score += 34;
    if (reviewDue(practice)) score += 12;
    if (index === units(item).findIndex((_, unitIndex) => !state.completed[unitKey(item.id, unitIndex)])) score += 18;
    score += (incompleteUnits / Math.max(1, itemProgress.total)) * 12;
    score += Math.min(10, (item.pyqs || []).length * 2);
    score -= Math.min(10, estimatedMinutes / 10);
    return score;
  }
  function bestNextUnit() {
    return applicableSubjects().flatMap((item) => units(item).map((unit, index) => ({ item, unit, index, score: unitPriority(item, index) })))
      .filter((candidate) => Number.isFinite(candidate.score))
      .sort((a, b) => b.score - a.score)[0] || null;
  }
  function nextAction() {
    const candidate = bestNextUnit();
    if (!candidate) return { title: "Choose a subject", detail: "Select a semester or add the first subject to begin.", subjectId: "" };
    const exam = nextScheduledExam(candidate.item.id);
    const days = exam ? daysUntil(exam.date) : null;
    const examDetail = exam ? ` Exam date: ${formatDate(exam.date)} (${days} day${days === 1 ? "" : "s"}).` : " No verified exam date is saved yet.";
    return { title: `Study ${candidate.item.title}`, detail: `${candidate.item.title} · ${candidate.index + 1}. ${candidate.unit.title}.${examDetail} Use one ${Math.min(25, Number(state.profile.dailyMinutes) || 25)}-minute block, then test recall.`, subjectId: candidate.item.id };
  }
  function lastTopicCandidate() {
    const match = String(state.lastTopic || "").match(/^([^:]+):(\d+)$/);
    if (!match) return null;
    const item = subject(match[1]);
    const index = Number(match[2]);
    const unit = item && units(item)[index];
    return item && unit ? { item, unit, index } : null;
  }
  function formatDate(value) {
    try { return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(new Date(`${value}T12:00:00`)); } catch { return value; }
  }
  function daysUntil(value) {
    const target = new Date(`${value}T00:00:00`);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    return Math.ceil((target.getTime() - today.getTime()) / 86400000);
  }
  function subjectCard(item, index) {
    const stateProgress = progress(item);
    const isOpen = openSubjectId === item.id;
    const color = COLORS[index % COLORS.length];
    const unitMarkup = units(item).map((unit, unitIndex) => {
      const done = Boolean(state.completed[unitKey(item.id, unitIndex)]);
      const note = NOTE_PACKS[item.id]?.units?.[unitIndex] || {};
      const practice = practiceRecord(item.id, unitIndex);
      const practiceMarkup = note.practice ? `<details class="nh-v2-practice"><summary>Practice check</summary><p><strong>${esc(note.practice.question)}</strong></p><div class="nh-v2-practice-actions"><button type="button" class="nh-v2-btn ghost" data-action="practice" data-subject="${esc(item.id)}" data-unit="${unitIndex}" data-value="correct">I got it</button><button type="button" class="nh-v2-btn ghost" data-action="practice" data-subject="${esc(item.id)}" data-unit="${unitIndex}" data-value="incorrect">I missed it</button></div>${practice?.lastResult ? `<p class="nh-v2-practice-result">${practice.lastResult === "correct" ? "Marked correct." : "Marked for review."} ${esc(reviewLabel(practice))}</p><details class="nh-v2-answer" open><summary>Verified answer</summary><p>${esc(note.practice.answer)}</p></details>` : `<p class="nh-v2-caption">Choose an outcome to reveal the answer and schedule the next review.</p>`}</details>` : "";
      const noteMarkup = note.rapid ? `<div class="nh-v2-note-depths"><details><summary>Rapid revision</summary><p>${esc(note.rapid)}</p></details><details><summary>Exam preparation</summary><p>${esc(note.exam)}</p></details><details><summary>Deep understanding</summary><p>${esc(note.deep)}</p></details>${practiceMarkup}<details class="nh-v2-feedback"><summary>Report an issue</summary><form data-feedback-form="true" data-subject="${esc(item.id)}" data-unit="${unitIndex}"><label>Issue type<select name="kind"><option value="incorrect">Incorrect</option><option value="unclear">Unclear</option><option value="missing">Missing content</option><option value="other">Other</option></select></label><label>What should be reviewed?<textarea name="message" maxlength="2000" required placeholder="Describe the problem briefly"></textarea></label><button type="submit" class="nh-v2-btn ghost">Send report</button><output data-feedback-status></output></form></details></div>` : "";
      return `<div class="nh-v2-unit"><span class="nh-v2-unit-index">0${unitIndex + 1}</span><div><h5>${esc(unit.title)}</h5><p>${esc(unit.focus || (unit.topics || []).slice(0, 3).join(" · "))}</p>${noteMarkup}</div><button type="button" class="${done ? "is-done" : ""}" data-action="unit" data-subject="${esc(item.id)}" data-unit="${unitIndex}" aria-label="${done ? "Mark incomplete" : "Mark complete"} ${esc(unit.title)}">${done ? "✓" : "○"}</button></div>`;
    }).join("");
    const bankMarkup = item.questionBankUrl ? `<a class="nh-v2-btn ghost" href="${esc(item.questionBankUrl)}" target="_blank" rel="noreferrer">${esc(item.questionBankLabel || "Protected question bank")} ↗</a>` : "";
    return `<article class="nh-v2-subject ${stateProgress.percent === 100 ? "is-done" : ""} ${isOpen ? "is-open" : ""}" style="--subject-color:${color}"><div><h4>${esc(item.title)}</h4><div class="nh-v2-subject-meta"><span>${esc(item.code)}</span><span>Semester ${esc(item.semester)}</span><span>${stateProgress.done}/${stateProgress.total} units</span></div><div class="nh-v2-track" aria-label="${stateProgress.percent}% complete"><i style="width:${stateProgress.percent}%"></i></div></div><div class="nh-v2-subject-actions"><button type="button" class="nh-v2-btn ghost" data-action="open-subject" data-subject="${esc(item.id)}">${isOpen ? "Close" : "Plan"}</button><button type="button" class="nh-v2-btn" data-action="notes" data-subject="${esc(item.id)}">Notes ↗</button>${bankMarkup}</div><div class="nh-v2-units">${unitMarkup || `<p class="nh-v2-caption">Unit map is not available for this subject yet.</p>`}</div></article>`;
  }
  function scheduleMarkup() {
    const entries = [...state.schedule].sort((a, b) => a.date.localeCompare(b.date));
    if (!entries.length) return `<div class="nh-v2-caption">No verified timetable entries are loaded. Add a date only after checking your official college or DBATU timetable.</div>`;
    return entries.map((entry) => { const item = subject(entry.subjectId); const days = daysUntil(entry.date); return `<div class="nh-v2-exam"><time>${esc(formatDate(entry.date))}</time><div><strong>${esc(item?.title || "Unknown subject")}</strong><small>${days >= 0 ? `${days} day${days === 1 ? "" : "s"} remaining` : "Date has passed"} · manually verified</small></div><button type="button" data-action="remove-exam" data-exam="${esc(entry.id)}" aria-label="Remove ${esc(item?.title || "exam")} date">×</button></div>`; }).join("");
  }
  function recallMarkup() {
    const candidates = applicableSubjects().flatMap((candidate) => units(candidate).map((unit, index) => ({ item: candidate, unit, index })));
    const target = candidates.find(({ item, index }) => state.recall[unitKey(item.id, index)] === "review") || candidates.find(({ item, index }) => reviewDue(practiceRecord(item.id, index)) && state.recall[unitKey(item.id, index)] !== "know") || candidates.find(({ item, index }) => state.recall[unitKey(item.id, index)] !== "know");
    if (!target) return `<div class="nh-v2-caption">No recall item is waiting. Complete a unit, then use the check below.</div>`;
    const note = NOTE_PACKS[target.item.id]?.units?.[target.index] || {};
    const question = note.recall || target.item.pyqs?.[0]?.questions?.[0] || `Explain the core idea of ${target.unit.title} in your own words.`;
    const key = unitKey(target.item.id, target.index);
    const choice = state.recall[key];
    const practice = practiceRecord(target.item.id, target.index);
    return `<div class="nh-v2-question"><span>Self-check · ${esc(target.item.title)} / ${esc(target.unit.title)}</span><p>${esc(question)}</p><div class="nh-v2-recall-actions"><button type="button" data-action="recall" data-subject="${esc(target.item.id)}" data-unit="${target.index}" data-value="know">I can explain it</button><button type="button" data-action="recall" data-subject="${esc(target.item.id)}" data-unit="${target.index}" data-value="review">Need review</button></div>${note.answer ? `<details class="nh-v2-answer"><summary>Show answer</summary><p>${esc(note.answer)}</p></details>` : ""}${choice ? `<p class="nh-v2-caption">Saved locally as “${choice === "know" ? "can explain" : "needs review"}”. ${esc(reviewLabel(practice))}. This is a recall signal, not a guaranteed mastery score.</p>` : ""}</div>`;
  }
  function renderInternal() {
    const panel = document.getElementById("nh-v2-panel"); if (!panel) return;
    const overall = totalProgress(); const action = nextAction(); const visible = applicableSubjects();
    panel.innerHTML = `<div class="nh-v2-head"><div><div class="nh-v2-kicker">NotesHub / student intelligence</div><h2>My Dashboard</h2></div><button type="button" class="nh-v2-close" data-action="close" aria-label="Close My Dashboard">×</button></div><div class="nh-v2-notice"><strong>Timetable status:</strong> No official DBATU first-year timetable is loaded in this build. Dates below are student-entered and marked manually verified; the system will never invent an examination date.</div><div class="nh-v2-pyq-callout"><div><strong>PYQ Papers</strong><span>Open the shared first-year paper folder</span></div><a class="nh-v2-btn" href="${PYQ_FOLDER_URL}" target="_blank" rel="noreferrer">Open folder ↗</a></div><div class="nh-v2-grid"><div class="nh-v2-stat"><strong>${overall.percent}%</strong><span>unit coverage</span></div><div class="nh-v2-stat"><strong>${overall.done}/${overall.total}</strong><span>units completed</span></div><div class="nh-v2-stat"><strong>${visible.length}</strong><span>active subjects</span></div></div><section class="nh-v2-section"><div class="nh-v2-section-head"><h3>Today’s best move</h3><span>${esc(state.profile.dailyMinutes)} min/day</span></div><div class="nh-v2-next"><span class="nh-v2-next-mark">→</span><div><strong>${esc(action.title)}</strong><p>${esc(action.detail)}</p><div class="nh-v2-actions"><button type="button" class="nh-v2-btn" data-action="focus" data-subject="${esc(action.subjectId)}">Open next notes</button></div></div></div></section><section class="nh-v2-section"><div class="nh-v2-section-head"><h3>Student profile</h3><span>saved on this device</span></div><form class="nh-v2-form" id="nh-v2-profile"><div class="nh-v2-fields"><label class="nh-v2-field">Semester<select name="semester"><option value="all" ${state.profile.semester === "all" ? "selected" : ""}>I + II</option><option value="1" ${state.profile.semester === "1" ? "selected" : ""}>Semester I</option><option value="2" ${state.profile.semester === "2" ? "selected" : ""}>Semester II</option></select></label><label class="nh-v2-field">Daily study time<select name="dailyMinutes"><option value="30" ${Number(state.profile.dailyMinutes) === 30 ? "selected" : ""}>30 minutes</option><option value="60" ${Number(state.profile.dailyMinutes) === 60 ? "selected" : ""}>1 hour</option><option value="120" ${Number(state.profile.dailyMinutes) === 120 ? "selected" : ""}>2 hours</option><option value="180" ${Number(state.profile.dailyMinutes) === 180 ? "selected" : ""}>3+ hours</option></select></label><label class="nh-v2-field">Preparation level<select name="preparation"><option ${state.profile.preparation === "Starting" ? "selected" : ""}>Starting</option><option ${state.profile.preparation === "Building" ? "selected" : ""}>Building</option><option ${state.profile.preparation === "Revising" ? "selected" : ""}>Revising</option></select></label><label class="nh-v2-field">Target marks <span class="nh-v2-caption">optional</span><input name="targetMarks" inputmode="numeric" placeholder="e.g. 60" value="${esc(state.profile.targetMarks)}" /></label></div><button type="submit" class="nh-v2-btn">Save profile</button></form></section><section class="nh-v2-section"><div class="nh-v2-section-head"><h3>Examination schedule</h3><span>manual entries only</span></div><form class="nh-v2-form" id="nh-v2-exam-form"><div class="nh-v2-fields"><label class="nh-v2-field">Subject<select name="subjectId">${visible.map((item) => `<option value="${esc(item.id)}">${esc(item.title)}</option>`).join("")}</select></label><label class="nh-v2-field">Verified exam date<input name="date" type="date" required /></label></div><div class="nh-v2-actions"><button type="submit" class="nh-v2-btn">Add verified date</button><span class="nh-v2-caption">Check the official notice before saving.</span></div></form><div class="nh-v2-schedule">${scheduleMarkup()}</div></section><section class="nh-v2-section"><div class="nh-v2-section-head"><h3>Adaptive subject plan</h3><span>urgency · gap · recall · effort</span></div><div class="nh-v2-subjects">${visible.map(subjectCard).join("") || `<div class="nh-v2-caption">No first-year subjects are available in the prepared data.</div>`}</div></section><section class="nh-v2-section"><div class="nh-v2-section-head"><h3>Active recall</h3><span>unit self-check, not marks</span></div><div class="nh-v2-recall">${recallMarkup()}</div></section><section class="nh-v2-section"><div class="nh-v2-section-head"><h3>Emergency revision</h3><span>deterministic plan</span></div><div class="nh-v2-modes">${Object.keys(MODES).map((mode) => `<button type="button" class="nh-v2-mode ${state.mode === mode ? "is-active" : ""}" data-action="mode" data-mode="${mode}">${mode}</button>`).join("")}</div><div class="nh-v2-mode-copy">${esc(MODES[state.mode] || MODES["7 days"])}${action.subjectId ? ` Priority now: ${esc(action.title)}.` : ""}</div></section><div class="nh-v2-footer"><button type="button" class="nh-v2-btn ghost" data-action="export">Export dashboard data</button><button type="button" class="nh-v2-btn danger" data-action="reset">Reset dashboard data</button><span class="nh-v2-caption">Premium downloads continue through the existing protected NotesHub payment/auth boundary.</span></div>`;
  }
  function addBranchField() { const fields = document.querySelector("#nh-v2-profile .nh-v2-fields"); if (!fields || fields.querySelector("[name=branch]")) return; fields.insertAdjacentHTML("afterbegin", `<label class="nh-v2-field">Branch<select name="branch"><option value="common" ${state.profile.branch === "common" ? "selected" : ""}>First-year common</option><option value="cse" ${state.profile.branch === "cse" ? "selected" : ""}>Computer Engineering</option><option value="it" ${state.profile.branch === "it" ? "selected" : ""}>Information Technology</option><option value="entc" ${state.profile.branch === "entc" ? "selected" : ""}>Electronics & Telecommunication</option><option value="mech" ${state.profile.branch === "mech" ? "selected" : ""}>Mechanical Engineering</option><option value="civil" ${state.profile.branch === "civil" ? "selected" : ""}>Civil Engineering</option><option value="elect" ${state.profile.branch === "elect" ? "selected" : ""}>Electrical Engineering</option></select></label>`); }
  function addResumeCard() {
    const panel = document.getElementById("nh-v2-panel");
    const anchor = panel?.querySelector(".nh-v2-pyq-callout");
    const lastTopic = lastTopicCandidate();
    panel?.querySelector(".nh-v2-resume")?.remove();
    if (!anchor || !lastTopic) return;
    anchor.insertAdjacentHTML("afterend", `<section class="nh-v2-resume"><div><span class="nh-v2-kicker">Resume where you left off</span><strong>${esc(lastTopic.item.title)} · ${esc(lastTopic.unit.title)}</strong><small>${esc(reviewLabel(practiceRecord(lastTopic.item.id, lastTopic.index)))}</small></div><button type="button" class="nh-v2-btn ghost" data-action="resume" data-subject="${esc(lastTopic.item.id)}">Open plan</button></section>`);
  }
  function render() { renderInternal(); addBranchField(); addResumeCard(); bindDirectActions(); }
  function open() { const panel = document.getElementById("nh-v2-panel"); const backdrop = document.getElementById("nh-v2-backdrop"); if (!panel || !backdrop) return; render(); panel.hidden = false; backdrop.hidden = false; document.body.classList.add("is-locked"); panel.querySelector("[data-action=close]")?.focus(); Promise.all([loadNotes(), loadRemoteState()]).then(() => { if (!panel.hidden) render(); }); }
  function close() { const panel = document.getElementById("nh-v2-panel"); const backdrop = document.getElementById("nh-v2-backdrop"); if (!panel || !backdrop) return; panel.hidden = true; backdrop.hidden = true; document.body.classList.remove("is-locked"); }
  function focusSubject(id) { const item = subject(id); if (!item) return; close(); const input = document.querySelector(".nh-search input"); if (input) { const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set; setter?.call(input, item.title); input.dispatchEvent(new Event("input", { bubbles: true })); input.dispatchEvent(new Event("change", { bubbles: true })); } document.getElementById("notes-shelf")?.scrollIntoView({ behavior: "smooth", block: "start" }); window.setTimeout(() => { const card = [...document.querySelectorAll(".nh-card")].find((node) => node.textContent.includes(item.title) || node.textContent.includes(item.code)); card?.querySelector(".nh-card-hit")?.click(); card?.scrollIntoView({ behavior: "smooth", block: "center" }); }, 250); }
  function exportState() { const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), kind: "NotesHub V2 local dashboard", state }, null, 2)], { type: "application/json" }); const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = "noteshub-v2-dashboard.json"; link.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000); }
  function handleAction(target) {
    const action = target?.dataset?.action;
    if (!action) return;
    if (action === "close") return close();
    if (action === "mode") { state.mode = target.dataset.mode || "7 days"; persist(); return render(); }
    if (action === "unit") { const key = unitKey(target.dataset.subject, Number(target.dataset.unit)); state.completed[key] = !state.completed[key]; state.lastTopic = key; persist(); return render(); }
    if (action === "open-subject") { openSubjectId = openSubjectId === target.dataset.subject ? null : target.dataset.subject; return render(); }
    if (action === "notes" || action === "focus") return focusSubject(target.dataset.subject);
    if (action === "resume") { openSubjectId = target.dataset.subject || null; return render(); }
    if (action === "practice") { savePractice(target.dataset.subject, Number(target.dataset.unit || 0), target.dataset.value === "incorrect" ? "incorrect" : "correct"); return render(); }
    if (action === "recall") { savePractice(target.dataset.subject, Number(target.dataset.unit || 0), target.dataset.value === "review" ? "incorrect" : "correct"); return render(); }
    if (action === "remove-exam") { state.schedule = state.schedule.filter((entry) => entry.id !== target.dataset.exam); persist(); return render(); }
    if (action === "export") return exportState();
    if (action === "reset" && window.confirm("Reset local dashboard progress, profile, recall checks, and saved dates?")) { state = freshState(); openSubjectId = null; persist(); render(); }
  }
  function bindDirectActions() {
    const panel = document.getElementById("nh-v2-panel");
    if (!panel) return;
    panel.querySelectorAll("[data-action]").forEach((element) => {
      element.addEventListener("click", (event) => { event.stopPropagation(); handleAction(element); });
    });
  }
  async function submitFeedback(form) {
    const output = form.querySelector("[data-feedback-status]");
    const data = new FormData(form);
    if (output) output.textContent = "Sending…";
    try {
      const response = await fetch("/api/content/feedback", { method: "POST", credentials: "include", headers: { "content-type": "application/json" }, body: JSON.stringify({ subjectId: form.dataset.subject, unitIndex: Number(form.dataset.unit), kind: String(data.get("kind") || "other"), message: String(data.get("message") || "").trim() }) });
      const payload = await response.json().catch(() => ({}));
      if (response.status === 401) { if (output) output.textContent = "Sign in to send a report."; return; }
      if (!response.ok) throw new Error(payload.error || "Report could not be saved.");
      form.reset(); if (output) output.textContent = "Saved for academic review.";
    } catch (error) { if (output) output.textContent = error.message || "Report could not be saved."; }
  }
  function mountNavigation() {
    const nav = document.querySelector(".nhs-nav");
    if (!nav || document.getElementById("nh-v2-nav")) return;
    const button = document.createElement("button"); button.id = "nh-v2-nav"; button.type = "button"; button.textContent = "My Dashboard"; button.addEventListener("click", open); nav.append(button);
    const pyq = document.createElement("a"); pyq.id = "nh-v2-pyq-nav"; pyq.className = "nh-v2-pyq-nav"; pyq.href = PYQ_FOLDER_URL; pyq.target = "_blank"; pyq.rel = "noreferrer"; pyq.textContent = "PYQ Papers ↗"; nav.append(pyq);
  }
  function mount() {
    mountNavigation();
    if (document.getElementById("nh-v2-panel")) return;
    const backdrop = document.createElement("div"); backdrop.id = "nh-v2-backdrop"; backdrop.className = "nh-v2-backdrop"; backdrop.hidden = true; backdrop.addEventListener("click", close);
    const panel = document.createElement("aside"); panel.id = "nh-v2-panel"; panel.className = "nh-v2-panel"; panel.hidden = true; panel.setAttribute("aria-label", "NotesHub My Dashboard"); panel.addEventListener("click", (event) => { const target = event.target.closest("[data-action]"); if (target) handleAction(target); });
    panel.addEventListener("submit", (event) => {
      event.preventDefault(); const form = event.target; if (form.dataset.feedbackForm === "true") { void submitFeedback(form); return; } const data = new FormData(form);
      if (form.id === "nh-v2-profile") state.profile.branch = String(data.get("branch") || "common");
      if (form.id === "nh-v2-profile") state.profile = { ...state.profile, semester: String(data.get("semester") || "all"), dailyMinutes: Number(data.get("dailyMinutes") || 60), preparation: String(data.get("preparation") || "Building"), targetMarks: String(data.get("targetMarks") || "").slice(0, 3) };
      if (form.id === "nh-v2-exam-form") { const subjectId = String(data.get("subjectId") || ""); const date = String(data.get("date") || ""); if (subject(subjectId) && /^\d{4}-\d{2}-\d{2}$/.test(date)) state.schedule = [...state.schedule.filter((entry) => entry.subjectId !== subjectId), { id: `${subjectId}-${date}`, subjectId, date }]; }
      persist(); render();
    });
    document.body.append(backdrop, panel);
    document.addEventListener("keydown", (event) => { if (event.key === "Escape" && !panel.hidden) close(); });
  }
  function startMountObserver() {
    mount();
    if (!document.body || window.__NOTESHUB_V2_MOUNT_OBSERVER) return;
    const observer = new MutationObserver(() => mount());
    observer.observe(document.body, { childList: true, subtree: true });
    window.__NOTESHUB_V2_MOUNT_OBSERVER = observer;
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", startMountObserver, { once: true }); else startMountObserver();
})();
