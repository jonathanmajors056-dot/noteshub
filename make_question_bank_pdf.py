from pathlib import Path
import html
import re

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import BaseDocTemplate, PageBreak, Paragraph, Spacer, Table, TableStyle
from reportlab.platypus import Frame, PageTemplate, KeepTogether


ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "DBATU_M1_Question_Bank_60.md"
OUTPUT = ROOT / "output" / "pdf" / "DBATU_M1_Question_Bank_60.pdf"
OUTPUT.parent.mkdir(parents=True, exist_ok=True)


def register_font():
    candidates = [
        Path("C:/Windows/Fonts/arial.ttf"),
        Path("C:/Windows/Fonts/segoeui.ttf"),
        Path("C:/Windows/Fonts/dejavu/DejaVuSans.ttf"),
    ]
    for candidate in candidates:
        if candidate.exists():
            pdfmetrics.registerFont(TTFont("QuestionBankFont", str(candidate)))
            return "QuestionBankFont"
    return "Helvetica"


FONT = register_font()


def inline_markup(value: str) -> str:
    # Keep URLs readable and escape all other user content for ReportLab XML.
    parts = []
    pos = 0
    for match in re.finditer(r"\[([^]]+)\]\((https?://[^)]+)\)", value):
        parts.append(html.escape(value[pos:match.start()]))
        label = html.escape(match.group(1))
        url = html.escape(match.group(2), quote=True)
        parts.append(f'<link href="{url}" color="#155e9e"><u>{label}</u></link>')
        pos = match.end()
    parts.append(html.escape(value[pos:]))
    text = "".join(parts)
    text = text.replace("**", "")
    text = text.replace(r"\(", "").replace(r"\)", "")
    text = text.replace(r"\begin{bmatrix}", "[").replace(r"\end{bmatrix}", "]")
    text = re.sub(r"\\frac\{([^{}]+)\}\{([^{}]+)\}", r"(\1)/(\2)", text)
    text = re.sub(r"\\sqrt\{([^{}]+)\}", r"sqrt(\1)", text)
    text = re.sub(r"\\operatorname\{([^{}]+)\}", r"\1", text)
    text = text.replace(r"\partial", "partial")
    text = text.replace(r"\lambda", "lambda").replace(r"\pi", "pi").replace(r"\theta", "theta")
    text = text.replace(r"\infty", "infinity")
    text = text.replace("{", "(").replace("}", ")")
    text = text.replace("\\", "")
    text = text.replace("—", "-").replace("–", "-").replace("−", "-")
    return text


class NumberedDocTemplate(BaseDocTemplate):
    def __init__(self, filename, **kwargs):
        super().__init__(filename, **kwargs)
        frame = Frame(self.leftMargin, self.bottomMargin, self.width, self.height, id="normal")
        self.addPageTemplates([PageTemplate(id="question-bank", frames=frame, onPage=self.draw_header_footer)])

    def draw_header_footer(self, canvas, doc):
        canvas.saveState()
        canvas.setStrokeColor(colors.HexColor("#d7e2ea"))
        canvas.setLineWidth(0.5)
        canvas.line(doc.leftMargin, A4[1] - 16 * mm, A4[0] - doc.rightMargin, A4[1] - 16 * mm)
        canvas.setFont(FONT, 8)
        canvas.setFillColor(colors.HexColor("#52616b"))
        canvas.drawString(doc.leftMargin, A4[1] - 12 * mm, "DBATU Engineering Mathematics-I (M1)")
        canvas.drawRightString(A4[0] - doc.rightMargin, 10 * mm, f"Page {doc.page}")
        canvas.restoreState()


def build():
    text = SOURCE.read_text(encoding="utf-8")
    styles = getSampleStyleSheet()
    title = ParagraphStyle("Title", parent=styles["Title"], fontName=FONT, fontSize=20, leading=25, alignment=TA_CENTER, textColor=colors.HexColor("#12344d"), spaceAfter=8 * mm)
    subtitle = ParagraphStyle("Subtitle", parent=styles["Normal"], fontName=FONT, fontSize=10, leading=14, alignment=TA_CENTER, textColor=colors.HexColor("#52616b"), spaceAfter=7 * mm)
    h2 = ParagraphStyle("H2", parent=styles["Heading2"], fontName=FONT, fontSize=14, leading=18, textColor=colors.HexColor("#12344d"), spaceBefore=6 * mm, spaceAfter=3 * mm, keepWithNext=True)
    body = ParagraphStyle("Body", parent=styles["BodyText"], fontName=FONT, fontSize=9.2, leading=13, textColor=colors.HexColor("#1f2933"), spaceAfter=2.6 * mm)
    small = ParagraphStyle("Small", parent=body, fontSize=8.5, leading=11.5, textColor=colors.HexColor("#52616b"))
    qstyle = ParagraphStyle("Question", parent=body, leftIndent=2 * mm, firstLineIndent=-2 * mm, spaceAfter=2.4 * mm)

    story = []
    story.append(Paragraph("DBATU Engineering Mathematics-I (M1)", title))
    story.append(Paragraph("60-question bank with answer key", subtitle))
    story.append(Paragraph("Prepared from the official Dr. Babasaheb Ambedkar Technological University syllabus listing and the official NEP 2020 First Year detailed syllabus PDF for Computer Engineering (effective AY 2023-24). Course: COEES113, Semester I, 4 credits.", body))
    story.append(Spacer(1, 3 * mm))
    story.append(Paragraph("Official sources", h2))
    for line in [
        "DBATU syllabus index: https://dbatu.ac.in/syllabus-2/",
        "DBATU First Year syllabus page: https://dbatu.ac.in/first-year-common-to-all-b-tech/",
        "Official NEP 2020 First Year detailed syllabus PDF: https://dbatu.ac.in/wp-content/uploads/2023/08/deptR-NEP-First_Year_Detailed.pdf",
    ]:
        story.append(Paragraph(inline_markup("- " + line), small))
    story.append(Spacer(1, 2 * mm))
    story.append(Paragraph("Questions are original practice questions aligned to the listed topics; they are not copied from an examination paper.", small))

    for line in text.splitlines():
        if not line.strip() or line.startswith("# DBATU") or line.startswith("## 60-question") or line.startswith("Prepared from") or line.startswith("Official sources:") or line.startswith("- [DBATU") or line.startswith("The questions are original"):
            continue
        if line.startswith("## "):
            story.append(Paragraph(inline_markup(line[3:]), h2))
        elif re.match(r"^\d+\. ", line):
            story.append(Paragraph(inline_markup(line), qstyle))
        elif line.startswith("## Coverage check"):
            story.append(PageBreak())
            story.append(Paragraph("Coverage check", h2))
        elif line.startswith("| Unit |"):
            data = [
                ["Unit", "Syllabus focus", "Questions"],
                ["1", "Matrices and linear algebra", "1-12"],
                ["2", "Partial differentiation", "13-24"],
                ["3", "Jacobians, series and extrema", "25-36"],
                ["4", "Reduction formulae and curve tracing", "37-48"],
                ["5", "Multiple integrals and applications", "49-60"],
            ]
            table = Table(data, colWidths=[18 * mm, 112 * mm, 28 * mm], repeatRows=1)
            table.setStyle(TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#12344d")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, -1), FONT),
                ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                ("LEADING", (0, 0), (-1, -1), 11),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#b7c8d3")),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#eef4f7")]),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LEFTPADDING", (0, 0), (-1, -1), 5),
                ("RIGHTPADDING", (0, 0), (-1, -1), 5),
                ("TOPPADDING", (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ]))
            story.append(table)
    doc = NumberedDocTemplate(str(OUTPUT), pagesize=A4, rightMargin=18 * mm, leftMargin=18 * mm, topMargin=22 * mm, bottomMargin=16 * mm, title="DBATU Engineering Mathematics-I Question Bank")
    doc.build(story)
    print(OUTPUT)


if __name__ == "__main__":
    build()
