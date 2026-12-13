(() => {
  "use strict";
  const nav = () => document.querySelector(".nhs-nav");
  const request = (path, options) => fetch(path, { credentials: "include", ...options });
  let panel;

  async function json(path, options) {
    const response = await request(path, options);
    let payload = null;
    try { payload = await response.json(); } catch { /* status is enough */ }
    if (!response.ok) throw new Error(payload?.error || `Request failed (${response.status})`);
    return payload;
  }

  function field(label, name, type = "text") {
    const wrapper = document.createElement("label"); wrapper.className = "nh-admin-field";
    const caption = document.createElement("span"); caption.textContent = label;
    const input = type === "textarea" ? document.createElement("textarea") : document.createElement("input");
    input.name = name; input.type = type === "textarea" ? "" : type; input.required = true;
    wrapper.append(caption, input); return wrapper;
  }

  function message(value, error = false) {
    const node = panel?.querySelector("[data-admin-message]");
    if (node) { node.textContent = value; node.className = `nh-admin-message${error ? " is-error" : ""}`; }
  }

  async function renderPanel() {
    panel.innerHTML = "";
    const header = document.createElement("div"); header.className = "nh-admin-head";
    const title = document.createElement("h2"); title.textContent = "NotesHub content control";
    const close = document.createElement("button"); close.type = "button"; close.className = "nh-admin-close"; close.textContent = "×"; close.addEventListener("click", () => { panel.hidden = true; });
    header.append(title, close);
    const notice = document.createElement("p"); notice.className = "nh-admin-caption"; notice.textContent = "Protected admin surface. Drafts stay versioned; publication requires verification status passed and a quality score of at least 90. No AI provider is enabled in this QA build.";
    const metrics = document.createElement("div"); metrics.className = "nh-admin-metrics";
    const status = document.createElement("p"); status.dataset.adminMessage = ""; status.className = "nh-admin-message";
    panel.append(header, notice, metrics, status);
    try {
      const overview = await json("/api/admin/overview");
      Object.entries(overview.counts || {}).forEach(([key, value]) => { const card = document.createElement("div"); card.className = "nh-admin-metric"; const strong = document.createElement("strong"); strong.textContent = String(value); const small = document.createElement("span"); small.textContent = key; card.append(strong, small); metrics.append(card); });
    } catch (error) { message(error.message, true); return; }

    const signalBlock = document.createElement("section"); signalBlock.className = "nh-admin-signals";
    const signalTitle = document.createElement("h3"); signalTitle.textContent = "Aggregated practice signals"; signalBlock.append(signalTitle);
    try {
      const signalPayload = await json("/api/admin/signals?limit=10");
      const signals = signalPayload.signals || [];
      if (!signals.length) { const empty = document.createElement("p"); empty.className = "nh-admin-caption"; empty.textContent = "No authenticated practice signals yet."; signalBlock.append(empty); }
      signals.forEach((signal) => { const row = document.createElement("p"); row.className = "nh-admin-signal"; row.textContent = `${signal.subject_id} · unit ${Number(signal.unit_index) + 1} · ${signal.incorrect || 0} missed / ${signal.correct || 0} correct`; signalBlock.append(row); });
    } catch (error) { const unavailable = document.createElement("p"); unavailable.className = "nh-admin-caption"; unavailable.textContent = error.message; signalBlock.append(unavailable); }
    panel.append(signalBlock);

    const historyBlock = document.createElement("section"); historyBlock.className = "nh-admin-history";
    const historyTitle = document.createElement("h3"); historyTitle.textContent = "Version history"; historyBlock.append(historyTitle);
    try {
      const historyPayload = await json("/api/admin/content?limit=25");
      const versions = historyPayload.items || [];
      if (!versions.length) { const empty = document.createElement("p"); empty.className = "nh-admin-caption"; empty.textContent = "No content versions yet."; historyBlock.append(empty); }
      versions.forEach((version) => {
        const row = document.createElement("div"); row.className = "nh-admin-history-row";
        const summary = document.createElement("span"); summary.textContent = `${version.subject_id} · unit ${Number(version.unit_index) + 1} · v${version.version} · ${version.status}`;
        const rollback = document.createElement("button"); rollback.type = "button"; rollback.className = "nh-admin-button ghost"; rollback.textContent = "Rollback as draft";
        rollback.addEventListener("click", async () => { rollback.disabled = true; try { await json("/api/admin/content/rollback", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ contentId: version.content_id }) }); message("Rollback created as a new draft; verification is required before publication."); await renderPanel(); } catch (error) { message(error.message, true); rollback.disabled = false; } });
        row.append(summary, rollback); historyBlock.append(row);
      });
    } catch (error) { const unavailable = document.createElement("p"); unavailable.className = "nh-admin-caption"; unavailable.textContent = error.message; historyBlock.append(unavailable); }
    panel.append(historyBlock);

    const queue = document.createElement("form"); queue.className = "nh-admin-form";
    const queueTitle = document.createElement("h3"); queueTitle.textContent = "Queue bounded work"; queue.append(queueTitle, field("Subject ID", "subjectId"), field("Unit index", "unitIndex", "number"));
    const typeLabel = document.createElement("label"); typeLabel.className = "nh-admin-field"; const typeCaption = document.createElement("span"); typeCaption.textContent = "Job type"; const type = document.createElement("select"); type.name = "jobType"; ["generate", "verify"].forEach((value) => { const option = document.createElement("option"); option.value = value; option.textContent = value; type.append(option); }); typeLabel.append(typeCaption, type); queue.append(typeLabel);
    const queueButton = document.createElement("button"); queueButton.type = "submit"; queueButton.className = "nh-admin-button"; queueButton.textContent = "Queue job"; queue.append(queueButton);
    queue.addEventListener("submit", async (event) => { event.preventDefault(); const data = new FormData(queue); try { await json("/api/admin/jobs", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jobType: data.get("jobType"), subjectId: data.get("subjectId"), unitIndex: Number(data.get("unitIndex")) }) }); message("Job queued. It is metadata-only until a reviewed worker is enabled."); queue.reset(); } catch (error) { message(error.message, true); } });
    panel.append(queue);

    const upload = document.createElement("form"); upload.className = "nh-admin-form"; upload.enctype = "multipart/form-data";
    const uploadTitle = document.createElement("h3"); uploadTitle.textContent = "Upload an academic resource"; upload.append(uploadTitle, field("Subject ID", "subjectId"), field("Unit index", "unitIndex", "number"));
    const typeField = document.createElement("label"); typeField.className = "nh-admin-field"; const resourceTypeCaption = document.createElement("span"); resourceTypeCaption.textContent = "Resource type"; const resourceType = document.createElement("select"); resourceType.name = "resourceType"; ["syllabus", "reference", "diagram", "attachment"].forEach((value) => { const option = document.createElement("option"); option.value = value; option.textContent = value; resourceType.append(option); }); typeField.append(resourceTypeCaption, resourceType); upload.append(typeField);
    const fileField = document.createElement("label"); fileField.className = "nh-admin-field"; const fileCaption = document.createElement("span"); fileCaption.textContent = "PDF, PNG, JPEG or text file · max 10 MB"; const fileInput = document.createElement("input"); fileInput.type = "file"; fileInput.name = "file"; fileInput.accept = ".pdf,.png,.jpg,.jpeg,.txt"; fileInput.required = true; fileField.append(fileCaption, fileInput); upload.append(fileField);
    const uploadButton = document.createElement("button"); uploadButton.type = "submit"; uploadButton.className = "nh-admin-button"; uploadButton.textContent = "Upload as draft"; upload.append(uploadButton);
    upload.addEventListener("submit", async (event) => { event.preventDefault(); const data = new FormData(upload); try { const response = await request("/api/admin/resources", { method: "POST", body: data }); const payload = await response.json().catch(() => ({})); if (!response.ok) throw new Error(payload.error || `Upload failed (${response.status})`); message("Resource uploaded to private storage as a draft."); upload.reset(); } catch (error) { message(error.message, true); } });
    panel.append(upload);

    const draft = document.createElement("form"); draft.className = "nh-admin-form nh-admin-draft";
    const draftTitle = document.createElement("h3"); draftTitle.textContent = "Save a versioned draft"; draft.append(draftTitle, field("Subject ID", "subjectId"), field("Unit index", "unitIndex", "number"), field("Syllabus version", "syllabusVersion"), field("Source reference", "reference"), field("Rapid revision", "rapid", "textarea"), field("Exam preparation", "exam", "textarea"), field("Deep understanding", "deep", "textarea"), field("Recall prompt", "recall", "textarea"), field("Practice question", "practiceQuestion", "textarea"), field("Practice answer", "practiceAnswer", "textarea"));
    const saveButton = document.createElement("button"); saveButton.type = "submit"; saveButton.className = "nh-admin-button"; saveButton.textContent = "Save draft"; draft.append(saveButton);
    draft.addEventListener("submit", async (event) => { event.preventDefault(); const data = new FormData(draft); const value = (name) => String(data.get(name) || ""); try { await json("/api/admin/content", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ subjectId: value("subjectId"), unitIndex: Number(data.get("unitIndex")), status: "draft", verificationStatus: "unreviewed", content: { rapid: value("rapid"), exam: value("exam"), deep: value("deep"), recall: value("recall"), practice: { question: value("practiceQuestion"), answer: value("practiceAnswer") } }, source: { syllabusVersion: value("syllabusVersion"), references: [value("reference")], origin: "admin-authored", lastUpdated: new Date().toISOString() } }) }); message("Draft saved as a new immutable version."); draft.reset(); } catch (error) { message(error.message, true); } });
    panel.append(draft);
  }

  function open() { panel.hidden = false; void renderPanel(); }
  async function mount() {
    try {
      const response = await request("/api/admin/overview");
      if (response.status !== 200) return;
      const button = document.createElement("button"); button.id = "nh-admin-nav"; button.type = "button"; button.textContent = "Content Admin"; button.addEventListener("click", open); nav()?.append(button);
      panel = document.createElement("aside"); panel.id = "nh-admin-panel"; panel.className = "nh-admin-panel"; panel.hidden = true; panel.setAttribute("aria-label", "NotesHub content administration"); document.body.append(panel);
    } catch { /* Ordinary students do not receive an admin control. */ }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount, { once: true }); else void mount();
})();
