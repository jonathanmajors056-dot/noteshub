import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const prepared = resolve(root, "tmp/noteshub-deploy/assets/index-BoNFv_lu.js");
if (!existsSync(prepared)) throw new Error("Prepared NotesHub bundle is missing; run python scripts/prepare_noteshub_deploy.py first.");

const source = readFileSync(prepared, "utf8");
const start = source.indexOf("const rt=");
const end = source.indexOf("],yh=rt.reduce", start);
if (start < 0 || end < 0) throw new Error("Could not locate the prepared subject catalog.");
const subjects = Function(`return ${source.slice(start + "const rt=".length, end + 1)}`)();
const index = JSON.parse(readFileSync(resolve(root, "data/dbatu-subject-pdfs.json"), "utf8"));
const notes = JSON.parse(readFileSync(resolve(root, "data/noteshub-v2-notes.json"), "utf8"));
const indexedCodes = new Set(index.subjects.map((item) => item.code));
const indexByCode = new Map(index.subjects.map((item) => [item.code, item]));
const firstYear = subjects.filter((item) => item.branch === "first");
const dashboardSubjects = firstYear.filter((item) => item.id !== "math1");
const missingFields = [];
let noteUnits = 0;
for (const item of dashboardSubjects) {
  if (!item.code || !item.title || !item.pdfUrl || !Array.isArray(item.units) || !item.units.length || !Array.isArray(item.pyqs)) missingFields.push(item.id);
  if (!indexedCodes.has(item.code)) missingFields.push(`${item.id}:not-in-official-index`);
  const sourceEntry = indexByCode.get(item.code);
  if (sourceEntry && !existsSync(resolve(root, sourceEntry.localPdf))) missingFields.push(`${item.id}:missing-local-syllabus-pdf`);
  const notePack = notes.subjects?.[item.id];
  if (!notePack || !Array.isArray(notePack.units) || notePack.units.length !== item.units.length) missingFields.push(`${item.id}:note-unit-count`);
  for (const note of notePack?.units || []) {
    noteUnits += 1;
    for (const field of ["rapid", "exam", "deep", "recall", "answer", "practice"]) if (!note[field]) missingFields.push(`${item.id}:note-missing-${field}`);
    if (!note.practice?.question || !note.practice?.answer) missingFields.push(`${item.id}:practice-answer`);
  }
}
if (missingFields.length) throw new Error(`Subject catalog integrity failure: ${missingFields.join(", ")}`);

const units = dashboardSubjects.reduce((sum, item) => sum + item.units.length, 0);
const topics = dashboardSubjects.reduce((sum, item) => sum + item.units.reduce((count, unit) => count + (unit.topics?.length || 0), 0), 0);
const pyqSets = dashboardSubjects.reduce((sum, item) => sum + item.pyqs.length, 0);
const result = {
  ok: true,
  scope: "DBATU first-year dashboard catalog excluding M1 from new intelligence",
  subjects: dashboardSubjects.length,
  units,
  topicCheckpoints: topics,
  pyqSets,
  localSyllabusPdfs: dashboardSubjects.length,
  noteUnits,
  excludedFromDashboard: firstYear.filter((item) => item.id === "math1").map((item) => item.id),
  sourceCoverage: "official syllabus index linked for every dashboard subject",
  contentLevels: {
    syllabusUnitMap: "present",
    pyqPatternMap: "present",
    rapidRevisionNotes: "present-in-isolated-qa",
    examPreparationNotes: "present-in-isolated-qa",
    deepUnderstandingNotes: "present-in-isolated-qa",
    activeRecallAndPracticeAnswers: "present-in-isolated-qa",
    independentlyVerifiedScores: "not claimed",
  },
};
console.log(JSON.stringify(result));
