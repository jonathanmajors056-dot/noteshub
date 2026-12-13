import { readFileSync, writeFileSync } from "node:fs";
import { strict as assert } from "node:assert";
import { examples } from "./omega-examples.mjs";

const root = new URL("../", import.meta.url);
const read = file => readFileSync(new URL(file, root), "utf8");
const source = read("noteshub-source/index.js");
const start = source.indexOf("const rt=");
const end = source.indexOf("],yh=rt.reduce", start);
assert(start >= 0 && end > start, "Subject array was moved");
// Same trusted repository catalog consumed by audit-noteshub-content.mjs.
const original = Function("return " + source.slice(start + 9, end + 1))();
const additions = JSON.parse(read("data/noteshub-missing-subjects.json"));
const index = JSON.parse(read("data/dbatu-subject-pdfs.json"));
let numeric = 0;
function example([question, solution, template, expected, computed]) {
  assert(question && solution && template);
  if (template.includes("#")) {
    assert.equal(Number(computed.toFixed(3)), expected, question);
    numeric++;
  }
  return { question, solution, answer: template.replace("#", String(expected)) };
}
// Retain the source sets as provenance but repair misleading or off-syllabus prompts.
const corrections = new Map([
  ["Set up the time-independent Schrödinger equation for a particle in a box and find its eigenfunctions.",
    "Compare the time-dependent and time-independent Schrödinger equations."],
  ["Explain call by value and call by reference with a swap example.",
    "C passes arguments by value. Explain how passing pointer values allows a swap function to modify the caller’s variables."],
  ["Find the image of a circle in the z-plane under a given complex transformation.",
    "Use De Moivre’s theorem to find all three cube roots of unity and plot them."],
  ["Verify the Cayley–Hamilton theorem for a 3×3 matrix and use it to find A⁻¹.",
    "Verify the Cayley–Hamilton theorem for a nonsingular 3×3 matrix A and use it to find A⁻¹."],
]);
// Review against master PDF positions 44–47.
const topicCorrections = new Map([
  ["Sustainable construction", "FRP and composite materials"],
  ["Chain and compass surveying", "Baselines and offsets"],
  ["Theodolite basics", "Plane table surveying"],
  ["Steam and gas turbines", "Two-stroke and four-stroke engines"],
  ["Hydraulic and thermal power plants", "Gas, thermal and nuclear power plants"],
  ["Natural resources", "Types of environment"],
  ["Sustainable development", "Segments of environment"],
  ["Energy demand", "Environmental pollution"],
  ["Environmental impact", "Ecosystem components"],
  ["Effects on health and environment", "Acid rain"],
  ["Particulate control", "Greenhouse effect"],
  ["Gaseous pollutant control", "Global warming"],
  ["Air quality", "Control of air pollution"],
  ["Water quality parameters", "Waterborne diseases"],
  ["Wastewater treatment", "Activated sludge process"],
]);
const subjects = [...original, ...additions].filter(s => s.branch === "first").map(s => {
  const {id, code} = s;
  const pdf = index.subjects.find(p => p.code === code);
  assert(pdf && readFileSync(new URL(pdf.localPdf, root)).subarray(0,5).toString() === "%PDF-", code);
  assert.equal(s.units.length, 5);
  assert.equal(examples[id].length, 5);
  return {
    id, code, title: pdf.name, pdfUrl: "/" + pdf.localPdf, pages: pdf.masterPdfPages,
    units: s.units.map(({title, topics}, i) => {
      assert(topics.length && topics.every(t => typeof t === "string" && t.trim()));
      if (id === "bcme" || id === "eeeenv") topics = topics.map(t => topicCorrections.get(t) ?? t);
      if (id === "bcme") title = (i < 3 ? "Civil module " + (i+1) : "Mechanical unit " + (i-2)) + " · " + title;
      return {title, topics, example: example(examples[id][i])};
    }),
    pyqs: [],
    practiceSource: additions.includes(s) ? "data/noteshub-missing-subjects.json" : "noteshub-source/index.js",
    practiceSets: s.pyqs.map(({questions}, i) => ({
      label: "Practice set " + (i+1) + " · no verified paper", questions: questions.map(q => corrections.get(q) ?? q)
    })),
  };
});
assert.equal(new Set(subjects.map(s => s.code)).size, 11);
const sets = subjects.flatMap(s => s.practiceSets);
assert.equal(sets.length, 18);
assert(sets.every(s => s.questions.length && s.questions.every(q => typeof q === "string" && q.trim())));
const result = {
  syllabusUrl: index.officialSyllabusPage, masterPdfUrl: index.masterPdf.url,
  academicYear: index.effectiveAcademicYear, scope: index.scope,
  pyqFolderUrl: "https://drive.google.com/drive/folders/1iELomFXDjzvC90V-uDDjpljxdUhbh2MT",
  examDate: null, provenance: "Original AI practice, no human approval. Shared folder contents and exam dates unverified. Pages refer to the master PDF file.",
  subjects
};
const rendered = JSON.stringify(result, null, 2) + "\n";
const output = "data/omega-index.json";
if (process.argv.includes("--write")) writeFileSync(new URL(output, root), rendered);
assert(read(output) === rendered, "Stale index, run node scripts/omega-index.mjs --write");
console.log({subjects: subjects.length, examples: subjects.flatMap(s => s.units).length, numeric, practiceSets: sets.length});
