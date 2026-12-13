const el = id => document.getElementById(id);
const node = (tag, text) => {
  const item = document.createElement(tag);
  item.textContent = text;
  return item;
};

function start({ subjects }) {
  const select = el("subject");
  const done = el("done");
  const saved = new Set();
  const key = (subject, index) => "notes:2024:" + subject.code + ":" + index;
  const temporary = () => { el("notice").textContent = "Progress lasts only until this page closes or reloads."; };
  el("notice").textContent = "Your progress stays in this browser. No sign-in needed.";
  for (const subject of subjects) {
    select.add(new Option(subject.title, subject.id));
    subject.units.forEach((_, index) => {
      const id = key(subject, index);
      try { if (localStorage.getItem(id) === "1") saved.add(id); }
      catch { temporary(); }
    });
  }

  function showSubject(section = 0) {
    const subject = subjects[select.selectedIndex];
    el("pdf").href = subject.pdfUrl;
    const units = subject.units;
    function count() {
      const total = units.filter((_, i) => saved.has(key(subject, i))).length;
      el("progress").value = total;
      el("count").textContent = total + " of " + units.length + " revised";
    }
    function showUnit(index) {
      const unit = units[index];
      const id = key(subject, index);
      buttons.forEach((b, i) => b.setAttribute("aria-pressed", String(index === i)));
      el("section").textContent = subject.code + " / SECTION " + (index + 1);
      el("title").textContent = unit.title;
      el("topics").replaceChildren(...unit.topics.map(t => node("li", t)));
      el("example").hidden = !unit.example;
      el("solution").open = false;
      if (unit.example) {
        el("question").textContent = unit.example.question;
        el("steps").textContent = unit.example.solution;
        el("answer").textContent = unit.example.answer;
      }
      done.checked = saved.has(id);
      done.onchange = () => {
        if (done.checked) saved.add(id);
        else saved.delete(id);
        count();
        try { localStorage.setItem(id, done.checked ? "1" : "0"); }
        catch { temporary(); }
      };
      count();
    }
    const buttons = units.map((unit, i) => {
      const button = node("button", "0" + (i + 1));
      button.setAttribute("aria-label", "Section " + (i + 1) + " " + unit.title);
      button.onclick = () => showUnit(i);
      return button;
    });
    el("units").replaceChildren(...buttons);
    el("practice").replaceChildren(...(subject.practiceSets || []).map((set, i) => {
      const details = document.createElement("details");
      const list = document.createElement("ol");
      list.append(...set.questions.map(q => node("li", q)));
      details.append(node("summary", "Revision prompts · set " + (i + 1)), list);
      return details;
    }));
    showUnit(section);
  }
  select.onchange = () => showSubject();
  const search = el("search");
  const results = el("results");
  search.oninput = () => {
    results.replaceChildren();
    const query = search.value.trim().toLowerCase();
    if (!query) return;
    for (const subject of subjects) {
      subject.units.forEach((unit, i) => {
        if (![subject.code, subject.title, unit.title, ...unit.topics]
          .some(t => t.toLowerCase().includes(query))) return;
        const link = node("button", subject.title + " · " + unit.title);
        link.onclick = () => {
          select.value = subject.id;
          showSubject(i);
          search.value = "";
          results.replaceChildren();
          el("units").children[i].focus();
        };
        results.append(link);
      });
    }
    if (!results.childElementCount) results.textContent = "No matching topics. Try a shorter term.";
  };
  showSubject();
  el("guide").hidden = false;
}

fetch("/guide.json").then(response => response.json()).then(start).catch(() => {
  const link = node("a", "Open the complete syllabus (PDF)");
  link.href = "/master.pdf";
  el("notice").replaceChildren("Study guide unavailable. ", link);
});
