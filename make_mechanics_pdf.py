from pathlib import Path
import html
import re

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import BaseDocTemplate, Frame, PageTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "DBATU_Engineering_Mechanics_Question_Bank_60.md"
OUTPUT = ROOT / "output" / "pdf" / "DBATU_Engineering_Mechanics_Question_Bank_60.pdf"
OUTPUT.parent.mkdir(parents=True, exist_ok=True)


def font_name():
    for p in [Path("C:/Windows/Fonts/arial.ttf"), Path("C:/Windows/Fonts/segoeui.ttf")]:
        if p.exists():
            pdfmetrics.registerFont(TTFont("MechanicsFont", str(p)))
            return "MechanicsFont"
    return "Helvetica"


FONT = font_name()


def markup(value):
    value = value.replace("&", " ").replace("—", "-").replace("–", "-").replace("−", "-")
    value = re.sub(r"\[([^]]+)\]\((https?://[^)]+)\)", r"\1 (\2)", value)
    value = html.escape(value)
    value = value.replace("**", "")
    value = value.replace(r"\(", "").replace(r"\)", "")
    value = re.sub(r"\\sqrt\{([^{}]+)\}", r"sqrt(\1)", value)
    value = re.sub(r"\\frac\{([^{}]+)\}\{([^{}]+)\}", r"(\1)/(\2)", value)
    value = value.replace(r"\sum", "sum").replace(r"\sin", "sin").replace(r"\cos", "cos")
    value = value.replace(r"\alpha", "alpha").replace(r"\beta", "beta").replace(r"\theta", "theta")
    value = value.replace(r"\omega", "omega").replace(r"\phi", "phi").replace(r"\int", "integral")
    value = value.replace(r"\cdot", "*").replace(r"\,", " ").replace("{", "(").replace("}", ")")
    return value.replace("\\", "")


class Doc(BaseDocTemplate):
    def __init__(self, path):
        super().__init__(path, pagesize=A4, leftMargin=18 * mm, rightMargin=18 * mm, topMargin=22 * mm, bottomMargin=16 * mm, title="DBATU Engineering Mechanics Question Bank")
        frame = Frame(self.leftMargin, self.bottomMargin, self.width, self.height, id="main")
        self.addPageTemplates([PageTemplate(id="default", frames=frame, onPage=self.header_footer)])

    def header_footer(self, canvas, doc):
        canvas.saveState()
        canvas.setStrokeColor(colors.HexColor("#d7e2ea"))
        canvas.line(doc.leftMargin, A4[1] - 16 * mm, A4[0] - doc.rightMargin, A4[1] - 16 * mm)
        canvas.setFont(FONT, 8)
        canvas.setFillColor(colors.HexColor("#52616b"))
        canvas.drawString(doc.leftMargin, A4[1] - 12 * mm, "DBATU Engineering Mechanics")
        canvas.drawRightString(A4[0] - doc.rightMargin, 10 * mm, f"Page {doc.page}")
        canvas.restoreState()


def build():
    styles = getSampleStyleSheet()
    title = ParagraphStyle("title", parent=styles["Title"], fontName=FONT, fontSize=20, leading=25, alignment=TA_CENTER, textColor=colors.HexColor("#12344d"), spaceAfter=8 * mm)
    subtitle = ParagraphStyle("subtitle", parent=styles["Normal"], fontName=FONT, fontSize=10, leading=14, alignment=TA_CENTER, textColor=colors.HexColor("#52616b"), spaceAfter=7 * mm)
    h2 = ParagraphStyle("h2", parent=styles["Heading2"], fontName=FONT, fontSize=14, leading=18, textColor=colors.HexColor("#12344d"), spaceBefore=6 * mm, spaceAfter=3 * mm, keepWithNext=True)
    body = ParagraphStyle("body", parent=styles["BodyText"], fontName=FONT, fontSize=9.2, leading=13, textColor=colors.HexColor("#1f2933"), spaceAfter=2.5 * mm)
    small = ParagraphStyle("small", parent=body, fontSize=8.5, leading=11.5, textColor=colors.HexColor("#52616b"))
    question = ParagraphStyle("question", parent=body, leftIndent=2 * mm, firstLineIndent=-2 * mm, spaceAfter=2.4 * mm)
    story = [Paragraph("DBATU Engineering Mechanics", title), Paragraph("60-question bank with answer key", subtitle)]
    story.append(Paragraph("Prepared from the official DBATU syllabus index and the latest official common first-year B.Tech. syllabus PDF for affiliated colleges, effective AY 2024-25. Course 24AF1EMES104, Semester I, ESC, 3 credits.", body))
    story.append(Paragraph("Official sources", h2))
    for source in [
        "DBATU syllabus index: https://dbatu.ac.in/syllabus-2/",
        "DBATU First Year syllabus page: https://dbatu.ac.in/first-year-common-to-all-b-tech/",
        "Official common first-year syllabus PDF: https://dbatu.ac.in/wp-content/uploads/2024/09/First-Year-B.Tech-syllabus-common-to-all-Branches_for-Affiliated-Institutes_as-per-NEP_w.e.f._2024-25.pdf",
    ]:
        story.append(Paragraph(markup("- " + source), small))
    story.append(Spacer(1, 2 * mm))
    story.append(Paragraph("Questions are original practice questions aligned to the official course contents. Take g = 9.81 m/s^2 unless another value is stated.", small))
    text = SOURCE.read_text(encoding="utf-8")
    for line in text.splitlines():
        if not line.strip() or line.startswith("# DBATU") or line.startswith("## 60-question") or line.startswith("Prepared from") or line.startswith("Official sources:") or line.startswith("- [DBATU") or line.startswith("The questions are original") or line.startswith("The questions are original practice"):
            continue
        if line.startswith("## "):
            story.append(Paragraph(markup(line[3:]), h2))
        elif re.match(r"^\d+\. ", line):
            story.append(Paragraph(markup(line), question))
        elif line.startswith("## Coverage check"):
            story.append(PageBreak())
            story.append(Paragraph("Coverage check", h2))
        elif line.startswith("| Module |"):
            data = [["Module", "Official syllabus focus", "Questions"], ["1", "Fundamentals, force systems and moments", "1-12"], ["2", "Equilibrium, centroids, inertia and friction", "13-24"], ["3", "Beams, reactions and trusses", "25-36"], ["4", "Particle kinematics", "37-48"], ["5", "Kinetics, work, energy, power and impact", "49-60"]]
            table = Table(data, colWidths=[20 * mm, 110 * mm, 28 * mm], repeatRows=1)
            table.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#12344d")), ("TEXTCOLOR", (0, 0), (-1, 0), colors.white), ("FONTNAME", (0, 0), (-1, -1), FONT), ("FONTSIZE", (0, 0), (-1, -1), 8.5), ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#b7c8d3")), ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#eef4f7")]), ("VALIGN", (0, 0), (-1, -1), "MIDDLE"), ("LEFTPADDING", (0, 0), (-1, -1), 5), ("RIGHTPADDING", (0, 0), (-1, -1), 5), ("TOPPADDING", (0, 0), (-1, -1), 5), ("BOTTOMPADDING", (0, 0), (-1, -1), 5)]))
            story.append(table)
    Doc(str(OUTPUT)).build(story)
    print(OUTPUT)


if __name__ == "__main__":
    build()
