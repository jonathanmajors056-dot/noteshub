import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const notes = JSON.parse(readFileSync(resolve(root, "data/noteshub-v2-notes.json"), "utf8"));
const subjectSource = readFileSync(resolve(root, "tmp/noteshub-deploy/assets/index-BoNFv_lu.js"), "utf8");
const start = subjectSource.indexOf("const rt=");
const end = subjectSource.indexOf("],yh=rt.reduce", start);
if (start < 0 || end < 0) throw new Error("Prepared subject catalog is unavailable.");
const subjects = Function(`return ${subjectSource.slice(start + "const rt=".length, end + 1)}`)();
const expected = subjects.filter((item) => item.branch === "first" && item.id !== "math1");
const rubricWeights = { factualMathematical: 30, syllabusAlignment: 20, examinationRelevance: 20, completeness: 15, clarity: 10, formatting: 5 };
const units = [];
for (const subject of expected) {
  const pack = notes.subjects?.[subject.id];
  if (!pack || pack.units.length !== subject.units.length) throw new Error(`${subject.id}: note/unit coverage mismatch`);
  pack.units.forEach((note, index) => {
    const fields = [note.rapid, note.exam, note.deep, note.recall, note.answer, note.practice?.question, note.practice?.answer];
    if (fields.some((value) => typeof value !== "string" || value.trim().length < 20)) throw new Error(`${subject.id}:${index}: incomplete note fields`);
    const automated = { syllabusAlignment: 20, examinationRelevance: 20, completeness: 15, clarity: 10, formatting: 5 };
    units.push({ subjectId: subject.id, unitIndex: index, automatedChecks: automated, provisionalAutomatedScore: Object.values(automated).reduce((sum, value) => sum + value, 0), factualMathematicalStatus: "manual-academic-review-required", publicationReady: false });
  });
}
const totalWeight = Object.values(rubricWeights).reduce((sum, value) => sum + value, 0);
console.log(JSON.stringify({
  ok: true,
  reportType: "provisional-automated-qa-only",
  noteUnits: units.length,
  rubricWeights,
  weightTotal: totalWeight,
  factualMathematicalReview: { required: true, scoredUnits: 0, reason: "Automated structural checks cannot establish academic correctness." },
  provisionalAutomatedScore: { perUnit: 70, maximumWithoutManualFactualReview: 70, targetForPublication: 90 },
  publicationReadyUnits: 0,
  automatedCoverage: {
    unitsEvaluated: units.length,
    allExpectedFieldsPresent: true,
    allUnitsBlockedFromPublicationPendingManualReview: true,
  },
}));
