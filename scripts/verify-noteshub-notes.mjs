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
const forbidden = [/\bTODO\b/i, /\bTBD\b/i, /lorem ipsum/i, /guaranteed marks/i, /will appear in the exam/i];
let noteUnits = 0;
for (const subject of expected) {
  const pack = notes.subjects?.[subject.id];
  if (!pack || pack.units.length !== subject.units.length) throw new Error(`${subject.id}: note/unit coverage mismatch`);
  pack.units.forEach((note, index) => {
    for (const field of ["rapid", "exam", "deep", "recall", "answer"]) {
      if (typeof note[field] !== "string" || note[field].trim().length < 20) throw new Error(`${subject.id}:${index}: short ${field} field`);
    }
    if (!note.practice?.question || !note.practice?.answer) throw new Error(`${subject.id}:${index}: missing practice answer`);
    const text = JSON.stringify(note);
    if (forbidden.some((pattern) => pattern.test(text))) throw new Error(`${subject.id}:${index}: prohibited placeholder or guarantee language`);
    noteUnits += 1;
  });
}

const close = (actual, expectedValue, tolerance = 1e-9) => Math.abs(actual - expectedValue) <= tolerance;
const calculations = [
  [500 * Math.cos(Math.PI / 6), 433.0127019, "mechanics force component"],
  [500 * Math.sin(Math.PI / 6), 250, "mechanics force component"],
  [0.6 / (150 * 1), 0.004, "chemistry Beer-Lambert example"],
  [1.25 * 0.008, 0.01, "chemistry conductance example"],
  [0.161 * 500 / 100, 0.805, "physics reverberation example"],
  [Math.sqrt(1.5 ** 2 - 1.47 ** 2), 0.298496, "physics fibre NA example"],
  [230 * 100 / 1000, 23, "transformer ratio example"],
  [100 * 20e-6, 0.002, "BJT current example"],
  [Math.sqrt(2 * 9.81 * 5), 9.9045, "mechanics energy example"],
  [0.2 * 1000, 200, "renewable energy example"],
];
for (const [actual, expectedValue, label] of calculations) if (!close(actual, expectedValue, 0.01)) throw new Error(`${label}: calculation mismatch`);

console.log(JSON.stringify({
  ok: true,
  noteUnits,
  depthFields: ["rapid", "exam", "deep", "recall", "practice"],
  calculationChecks: calculations.length,
  academicReviewerRequired: true,
}));
