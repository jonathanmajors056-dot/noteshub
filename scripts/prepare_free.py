"""Build only the public study guide. Never copy the QA bundle or Functions."""
import json
import shutil
from pathlib import Path

root = Path(__file__).resolve().parents[1]
out = root / "tmp/free-release"
catalog = json.loads((root / "data/dbatu-subject-pdfs.json").read_text())
guide = json.loads((root / "data/omega-index.json").read_text(encoding="utf-8"))
files = {name: root / "free" / name for name in ("index.html", "study.js", "study.css")}
files["master.pdf"] = root / catalog["masterPdf"]["localPath"]
paths = {s["code"]: s["localPdf"] for s in catalog["subjects"]}
subjects = guide["subjects"]
if len(subjects) != 11 or {s["code"] for s in subjects} != set(paths):
    raise ValueError("Subject coverage mismatch")
for subject in subjects:
    path = paths[subject["code"]]
    if subject["pdfUrl"] != "/" + path or len(subject["units"]) != 5:
        raise ValueError(subject["code"])
    files[path] = root / path

headers = """/*
  Content-Security-Policy: default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Cache-Control: no-cache
"""
allowed = set(files) | {"guide.json", "_headers", "404.html"}
if out.is_symlink() or any(p.is_symlink() or (p.is_file() and p.relative_to(out).as_posix() not in allowed)
                           for p in out.rglob("*")):
    raise ValueError("Unexpected public files or links. Inspect staging first.")
for name, src in files.items():
    dest = out / name
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(src, dest)
(out / "_headers").write_text(headers, encoding="utf-8")
(out / "404.html").write_text('<title>Page unavailable</title><a href="/">Return to NotesHub</a>', encoding="utf-8")
(out / "guide.json").write_text(json.dumps({"subjects": subjects}, ensure_ascii=False), encoding="utf-8")
print("Prepared", out)
