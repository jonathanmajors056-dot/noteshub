"""Run with python3 scripts/test-omega-browser.py [site URL].

Requires Python Playwright and Chromium on PATH or a Playwright Chromium install.
Use a fresh browser context per device. No account or payment is needed.
"""

import json
import re
import shutil
import sys
from pathlib import Path
from urllib.parse import unquote, urlsplit

from playwright.sync_api import expect, sync_playwright

SITE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8080/"
ROOT = Path(__file__).resolve().parents[1]
CATALOG = json.loads((ROOT / "data/dbatu-subject-pdfs.json").read_text(encoding="utf-8"))
SYLLABI = {Path(s["localPdf"]).name: ROOT / s["localPdf"] for s in CATALOG["subjects"]}
CHECKOUT = re.compile(r"razorpay|checkout|\bbuy now\b|\bpay now\b|₹", re.I)


def check_pdf(page, master=False):
    link = page.locator('a[href="/master.pdf"]' if master else "#pdf")
    expect(link).to_be_visible()
    url = link.evaluate("a => a.href")
    path = urlsplit(url)
    assert path.netloc == urlsplit(page.url).netloc, url
    filename = Path(unquote(path.path)).name
    if master:
        expected = ROOT / CATALOG["masterPdf"]["localPath"]
    else:
        assert filename in SYLLABI, filename
        expected = SYLLABI[filename]
        row = next(s for s in CATALOG["subjects"] if s["localPdf"] == expected.relative_to(ROOT).as_posix())
        expect(page.locator("#section")).to_contain_text(row["code"])
        expect(page.locator("#subject option:checked")).to_have_text(row["name"])
    response = page.request.get(url, max_redirects=0)
    try:
        assert response.status == 200, url
        assert response.headers["content-type"].startswith("application/pdf"), url
        body = response.body()
        assert body.startswith(b"%PDF-") and body == expected.read_bytes(), url
    finally:
        response.dispose()
    return filename


def check_device(browser, width, height, mobile):
    context = browser.new_context(
        viewport={"width": width, "height": height}, is_mobile=mobile, has_touch=mobile
    )
    page = context.new_page()
    page.set_default_timeout(5000)
    failures = []
    page.on("pageerror", lambda error: failures.append(str(error)))
    page.on("response", lambda r: failures.append(r.status) if r.status >= 400 else None)

    def block_payment(route):
        failures.append("payment request")
        route.abort()

    page.route(CHECKOUT, block_payment)
    assert page.goto(SITE).status == 200
    expect(page).to_have_title(re.compile("NotesHub", re.I))
    subject = page.locator("#subject")
    expect(subject).to_be_visible()
    choices = subject.locator("option:not([disabled])")
    expect(choices).to_have_count(11)
    ids = choices.evaluate_all("options => options.map(o => o.value)")
    assert len(set(ids)) == 11 and all(ids)
    units = page.locator("#units button")
    topics = page.locator("#topics li")
    done = page.locator("#done")
    check_pdf(page, master=True)
    pdfs = set()
    worked = 0
    sets = 0
    for value in ids:
        subject.select_option(value)
        expect(units).to_have_count(5)
        pdfs.add(check_pdf(page))
        for practice in page.locator("#practice details").all():
            practice.locator("summary").click()
            expect(practice.locator("li").first).to_be_visible()
            sets += 1
        seen = set()
        for index in range(5):
            button = units.nth(index)
            if mobile:
                button.tap()
            else:
                button.click()
            expect(topics.first).to_be_visible()
            texts = tuple(topic.strip() for topic in topics.all_inner_texts())
            assert all(texts) and texts not in seen, (value, index, texts)
            seen.add(texts)
            if page.locator("#example").is_visible():
                expect(page.locator("#question")).to_have_text(re.compile(r"\S"))
                summary = page.locator("#solution summary")
                summary.click()
                for field in ("#steps", "#answer"):
                    expect(page.locator(field)).to_be_visible()
                    expect(page.locator(field)).to_have_text(re.compile(r"\S"))
                summary.click()
                worked += 1
            expect(done).not_to_be_checked()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (width, value, index)
            assert not CHECKOUT.search(page.locator("body").inner_text()), value
    assert pdfs == set(SYLLABI), pdfs
    assert worked == 55 and sets == 18, (worked, sets)
    search = page.locator("#search")
    search.fill("no-such-subject-12345")
    expect(page.locator("#results")).to_contain_text("No matching")
    search.fill(" 24af1000bs101 ")
    matches = page.locator("#results button")
    expect(matches).to_have_count(5)
    matches.nth(2).click()
    expect(page.locator("#section")).to_contain_text("24AF1000BS101 / SECTION 3")
    expect(units.nth(2)).to_be_focused()
    expect(matches).to_have_count(0)
    # Persist a single unit across reload and verify no progress leaks across subjects.
    subject.select_option(ids[0])
    units.first.click()
    done.check()
    expect(page.locator("#progress")).to_have_js_property("value", 1)
    page.reload()
    subject.select_option(ids[1])
    units.first.click()
    expect(done).not_to_be_checked()
    subject.select_option(ids[0])
    units.first.click()
    expect(done).to_be_checked()
    units.nth(1).click()
    expect(done).not_to_be_checked()
    done.check()
    expect(page.locator("#progress")).to_have_js_property("value", 2)
    done.uncheck()
    expect(page.locator("#progress")).to_have_js_property("value", 1)
    assert not failures, failures
    context.close()
    print(f"PASS {width}x{height}: 11 subjects, 11 subject PDFs + master, "
          f"{worked} worked sections, {sets} practice sets, search, progress isolation and reload, free UI")


def check_fallbacks(browser):
    page = browser.new_page()
    page.add_init_script("""Object.defineProperty(window, 'localStorage', {
        get() { throw new DOMException('Storage denied', 'SecurityError'); }
    });""")
    page.goto(SITE)
    expect(page.locator("#notice")).to_contain_text("until")
    page.locator("#done").check()
    buttons = page.locator("#units button")
    buttons.nth(1).click()
    buttons.first.click()
    expect(page.locator("#done")).to_be_checked()
    page.route("**/guide.json", lambda route: route.abort())
    page.reload()
    expect(page.locator("#guide")).to_be_hidden()
    expect(page.locator('#notice a[href="/master.pdf"]')).to_be_visible()
    page.close()
    print("PASS: session progress without storage, PDF fallback without study data")


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Enable Python assertions to run browser checks")
    with sync_playwright() as playwright:
        chromium = playwright.chromium.launch(executable_path=shutil.which("chromium"))
        try:
            check_device(chromium, 1366, 768, False)
            check_device(chromium, 360, 800, True)
            check_fallbacks(chromium)
        finally:
            chromium.close()
