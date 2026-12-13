import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { execFileSync } from "node:child_process";

const root = resolve(import.meta.dirname, "..");
const required = [
  ["assets/noteshub-v2.js", "My Dashboard"],
  ["assets/noteshub-v2.js", "localStorage"],
  ["assets/noteshub-v2.js", "unitPriority"],
  ["assets/noteshub-v2.js", "unit self-check"],
  ["assets/noteshub-v2.js", "savePractice"],
  ["assets/noteshub-v2.js", "nextReviewAt"],
  ["assets/noteshub-v2.js", "Resume where you left off"],
  ["assets/noteshub-v2.js", "questionBankUrl"],
  ["assets/noteshub-v2.js", "1iELomFXDjzvC90V-uDDjpljxdUhbh2MT"],
  ["assets/noteshub-v2.js", "PYQ Papers"],
  ["assets/noteshub-v2.js", "NOTE_PACKS"],
  ["data/noteshub-v2-notes.json", "isolated-qa"],
  ["assets/noteshub-v2.js", "7 days"],
  ["assets/noteshub-v2.css", "nh-v2-panel"],
  ["assets/noteshub-admin.js", "publication requires"],
  ["assets/noteshub-admin.css", "nh-admin-panel"],
  ["functions/api/admin/_shared.js", "NOTESHUB_ADMIN_EMAILS"],
  ["functions/api/admin/content.js", "noteshub_content_versions"],
  ["functions/api/admin/resources.js", "NOTEHUB_CONTENT"],
  ["functions/api/content/feedback.js", "noteshub_content_feedback"],
  ["functions/api/content/activity.js", "noteshub_content_signals"],
  ["functions/api/admin/signals.js", "noteshub_content_signals"],
  ["functions/api/dashboard/state.js", "PRACTICE_RESULTS"],
  ["assets/noteshub-v2.js", "submitFeedback"],
  ["assets/noteshub-admin.js", "Upload an academic resource"],
  ["assets/noteshub-admin.js", "Rollback as draft"],
  ["scripts/prepare_noteshub_deploy.py", "__NOTESHUB_SUBJECTS__"],
];
for (const [file, marker] of required) {
  const source = readFileSync(resolve(root, file), "utf8");
  if (!source.includes(marker)) throw new Error(`${file} is missing ${marker}`);
}
execFileSync(process.platform === "win32" ? "node.exe" : "node", ["--check", resolve(root, "assets/noteshub-v2.js")], { stdio: "inherit" });
execFileSync(process.platform === "win32" ? "node.exe" : "node", ["--check", resolve(root, "assets/noteshub-admin.js")], { stdio: "inherit" });
execFileSync(process.platform === "win32" ? "node.exe" : "node", ["--check", resolve(root, "functions/api/dashboard/state.js")], { stdio: "inherit" });
execFileSync(process.platform === "win32" ? "node.exe" : "node", [resolve(root, "scripts/audit-noteshub-content.mjs")], { stdio: "inherit" });
execFileSync(process.platform === "win32" ? "node.exe" : "node", [resolve(root, "scripts/verify-noteshub-notes.mjs")], { stdio: "inherit" });
execFileSync(process.platform === "win32" ? "node.exe" : "node", [resolve(root, "scripts/score-noteshub-notes.mjs")], { stdio: "inherit" });
execFileSync(process.platform === "win32" ? "node.exe" : "node", [resolve(root, "scripts/test-noteshub-dashboard.mjs")], { stdio: "inherit" });
execFileSync(process.platform === "win32" ? "node.exe" : "node", [resolve(root, "scripts/test-noteshub-admin.mjs")], { stdio: "inherit" });
execFileSync(process.platform === "win32" ? "node.exe" : "node", [resolve(root, "scripts/test-noteshub-activity.mjs")], { stdio: "inherit" });
const deployIndex = resolve(root, "tmp/noteshub-deploy/index.html");
if (existsSync(deployIndex)) {
  const html = readFileSync(deployIndex, "utf8");
  for (const marker of ["noteshub-v2.css", "noteshub-v2.js", "noteshub-admin.js", "noteshub-admin.css", "razorpay-checkout.js"]) if (!html.includes(marker)) throw new Error(`prepared deploy is missing ${marker}`);
  const preparedScript = resolve(root, "tmp/noteshub-deploy/assets/noteshub-v2.js");
  if (existsSync(preparedScript)) {
    execFileSync(process.platform === "win32" ? "node.exe" : "node", ["--check", preparedScript], { stdio: "inherit" });
    const source = readFileSync(preparedScript, "utf8");
    if (source.includes("__NOTESHUB_SUBJECTS__") || source.includes("__NOTESHUB_NOTES__")) throw new Error("prepared dashboard still has an academic-data placeholder");
    if (!source.includes("Engineering Mechanics") || !source.includes("Communication Skills")) throw new Error("prepared dashboard is missing injected first-year subjects");
    if (!source.includes("/api/content/engineering-mechanics-question-bank")) throw new Error("prepared dashboard is missing the protected question-bank link");
    if (!source.includes("/data/noteshub-v2-notes.json")) throw new Error("prepared dashboard is missing lazy note-pack loading");
    const preparedNotes = resolve(root, "tmp/noteshub-deploy/data/noteshub-v2-notes.json");
    if (!existsSync(preparedNotes)) throw new Error("prepared dashboard is missing its note-pack asset");
    const noteSource = readFileSync(preparedNotes, "utf8");
    if (!noteSource.includes('"rapid"') || !noteSource.includes('"deep"') || !noteSource.includes('"practice"')) throw new Error("prepared note-pack asset is incomplete");
    const preparedDashboardApi = resolve(root, "tmp/noteshub-deploy/functions/api/dashboard/state.js");
    if (!existsSync(preparedDashboardApi)) throw new Error("prepared bundle is missing the dashboard persistence function");
    execFileSync(process.platform === "win32" ? "node.exe" : "node", ["--check", preparedDashboardApi], { stdio: "inherit" });
    for (const [directory, filename] of [["admin", "overview.js"], ["admin", "content.js"], ["admin", "rollback.js"], ["admin", "jobs.js"], ["admin", "feedback.js"], ["admin", "resources.js"], ["admin", "signals.js"], ["content", "feedback.js"], ["content", "activity.js"]]) {
      const preparedFunction = resolve(root, `tmp/noteshub-deploy/functions/api/${directory}/${filename}`);
      if (!existsSync(preparedFunction)) throw new Error(`prepared bundle is missing ${directory}/${filename}`);
      execFileSync(process.platform === "win32" ? "node.exe" : "node", ["--check", preparedFunction], { stdio: "inherit" });
    }
  }
}
console.log(JSON.stringify({ ok: true, checks: ["dashboard source markers", "dashboard syntax", "prepared static assets", "injected remaining-subject data", "protected content-control assets and functions"] }));
