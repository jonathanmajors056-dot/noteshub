import json
import hashlib
import re
import shutil
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
src = ROOT / "noteshub-source/index.js"
css = ROOT / "noteshub-source/index.css"
out = ROOT / "tmp/noteshub-deploy"
js = src.read_text(encoding="utf-8")

pdfs = {
    "24AF1000BS101": "M1_Engineering_Mathematics-I.pdf",
    "24AF2EGRES204": "EG_Engineering_Graphics.pdf",
    "24AF1CHEBS102": "EC_Engineering_Chemistry.pdf",
    "24AF1000ES106": "CPC_Programming_for_Problem_Solving.pdf",
    "24AF1000BS201": "M2_Engineering_Mathematics-II.pdf",
    "24AF2PHYBS202": "EP_Engineering_Physics.pdf",
    "24AF1000ES206": "BEEE_Basic_Electrical_and_Electronics_Engineering.pdf",
}
for code, filename in pdfs.items():
    old = f'code:"{code}",'
    new = f'code:"{code}",pdfUrl:"/pdf/syllabus/{filename}",'
    if old not in js:
        raise RuntimeError(f"missing existing subject code: {code}")
    js = js.replace(old, new, 1)

missing = json.loads((ROOT / "data/noteshub-missing-subjects.json").read_text(encoding="utf-8"))
for subject in missing:
    subject["pdfUrl"] = "/pdf/syllabus/" + {
        "emechanics": "E_Mechanics_Engineering_Mechanics.pdf",
        "communication": "CS_Communication_Skills.pdf",
        "bcme": "BCME_Basic_Civil_and_Mechanical_Engineering.pdf",
        "eeeenv": "EEE_Energy_and_Environmental_Engineering.pdf",
    }[subject["id"]]
marker = "],yh=rt.reduce"
if marker not in js:
    raise RuntimeError("subject data marker not found")
payload = ",".join(json.dumps(item, ensure_ascii=False, separators=(",", ":")) for item in missing)
js = js.replace(marker, "," + payload + marker, 1)
reader_actions = 'c.jsxs("div",{className:"nh-reader-actions",children:['
official_link = 'c.jsx("a",{className:"btn btn-outline",href:ce.pdfUrl,target:"_blank",rel:"noreferrer",children:"Open official syllabus PDF"}),'
if reader_actions not in js:
    raise RuntimeError("reader actions marker not found")
js = js.replace(reader_actions, reader_actions + official_link, 1)

# The V2 dashboard reuses the prepared first-year subject/unit/PYQ knowledge base.
# Extract the bundle's subject literal after the missing-subject additions above,
# so the static dashboard does not maintain a second academic catalog by hand.
subject_start = js.index("const rt=") + len("const rt=")
subject_end = js.index("],yh=rt.reduce", subject_start) + 1
subject_literal = js[subject_start:subject_end]
dashboard_js = (ROOT / "assets/noteshub-v2.js").read_text(encoding="utf-8")
dashboard_js = dashboard_js.replace("__NOTESHUB_SUBJECTS__", subject_literal)
dashboard_version = hashlib.sha256(dashboard_js.encode("utf-8")).hexdigest()[:12]

out.mkdir(parents=True, exist_ok=True)
(out / "assets").mkdir(exist_ok=True)
(out / "pdf/syllabus").mkdir(parents=True, exist_ok=True)
(out / "functions/api/razorpay").mkdir(parents=True, exist_ok=True)
(out / "functions/api/auth").mkdir(parents=True, exist_ok=True)
(out / "functions/api/content").mkdir(parents=True, exist_ok=True)
(out / "functions/api/dashboard").mkdir(parents=True, exist_ok=True)
(out / "functions/api/admin").mkdir(parents=True, exist_ok=True)
(out / "assets/index-BoNFv_lu.js").write_text(js, encoding="utf-8")
shutil.copy2(ROOT / "assets/razorpay-checkout.js", out / "assets/razorpay-checkout.js")
(out / "assets/noteshub-v2.js").write_text(dashboard_js, encoding="utf-8")
shutil.copy2(ROOT / "assets/noteshub-v2.css", out / "assets/noteshub-v2.css")
shutil.copy2(ROOT / "assets/noteshub-admin.js", out / "assets/noteshub-admin.js")
shutil.copy2(ROOT / "assets/noteshub-admin.css", out / "assets/noteshub-admin.css")
(out / "data").mkdir(exist_ok=True)
shutil.copy2(ROOT / "data/noteshub-v2-notes.json", out / "data/noteshub-v2-notes.json")
shutil.copy2(css, out / "assets/index-xJLjNCYh.css")
for asset_path in sorted(set(re.findall(r'url\((/assets/[^)]+)\)', css.read_text(encoding="utf-8")))):
    asset_name = asset_path.rsplit("/", 1)[-1]
    urllib.request.urlretrieve("https://noteshub-theta-dun.vercel.app" + asset_path, out / "assets" / asset_name)
html = f'<!doctype html><html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width, initial-scale=1.0"/><title>NotesHub</title><link rel="stylesheet" crossorigin href="/assets/index-xJLjNCYh.css"><link rel="stylesheet" href="/assets/noteshub-v2.css"><link rel="stylesheet" href="/assets/noteshub-admin.css"></head><body><div id="root"></div><script type="module" crossorigin src="/assets/index-BoNFv_lu.js"></script><script defer src="/assets/noteshub-v2.js?v={dashboard_version}"></script><script defer src="/assets/noteshub-admin.js"></script><script defer src="/assets/razorpay-checkout.js?v=5"></script></body></html>'
(out / "index.html").write_text(html, encoding="utf-8")
(out / "_headers").write_text(
    "/*\n"
    "  X-Content-Type-Options: nosniff\n"
    "  Referrer-Policy: strict-origin-when-cross-origin\n"
    "  Permissions-Policy: camera=(), microphone=(), geolocation=()\n"
    "\n"
    "/\n"
    "  Cache-Control: no-cache\n"
    "/index.html\n"
    "  Cache-Control: no-cache\n"
    "\n"
    "/assets/*\n"
    "  Cache-Control: public, max-age=31536000, immutable\n"
    "/pdf/syllabus/*\n"
    "  Cache-Control: public, max-age=86400\n",
    encoding="utf-8",
)
for function_name in ("_shared.js", "order.js", "verify.js", "webhook.js", "reconcile.js", "reconcile-job.js"):
    shutil.copy2(ROOT / "functions/api/razorpay" / function_name, out / "functions/api/razorpay" / function_name)
for function_name in ("_shared.js", "register.js", "login.js", "me.js", "logout.js", "config.js", "supabase.js"):
    shutil.copy2(ROOT / "functions/api/auth" / function_name, out / "functions/api/auth" / function_name)
shutil.copy2(ROOT / "functions/api/razorpay/config.js", out / "functions/api/razorpay/config.js")
shutil.copy2(ROOT / "functions/api/content/engineering-mechanics-question-bank.js", out / "functions/api/content/engineering-mechanics-question-bank.js")
shutil.copy2(ROOT / "functions/api/content/feedback.js", out / "functions/api/content/feedback.js")
shutil.copy2(ROOT / "functions/api/content/activity.js", out / "functions/api/content/activity.js")
shutil.copy2(ROOT / "functions/api/dashboard/state.js", out / "functions/api/dashboard/state.js")
for function_name in ("_shared.js", "overview.js", "content.js", "rollback.js", "jobs.js", "feedback.js", "resources.js", "signals.js"):
    shutil.copy2(ROOT / "functions/api/admin" / function_name, out / "functions/api/admin" / function_name)
for filename in set(pdfs.values()) | {item["pdfUrl"].split("/")[-1] for item in missing}:
    source = ROOT / "pdf/syllabus" / filename
    if not source.exists():
        raise RuntimeError(f"missing PDF: {source}")
    shutil.copy2(source, out / "pdf/syllabus" / filename)

print(f"prepared {out}")
print(f"existing PDF links: {len(pdfs)}; new subjects: {len(missing)}; total PDFs: {len(pdfs)+len(missing)}")
