from pathlib import Path
from pypdf import PdfReader, PdfWriter

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "pdf" / "syllabus" / "DBATU_First-Year_Common_2024-25.pdf"
OUT = ROOT / "pdf" / "syllabus"
OUT.mkdir(parents=True, exist_ok=True)

SUBJECTS = {
    "M1_Engineering_Mathematics-I.pdf": (15, 16),
    "EG_Engineering_Graphics.pdf": (38, 39),
    "E_Mechanics_Engineering_Mechanics.pdf": (20, 21),
    "EC_Engineering_Chemistry.pdf": (17, 18),
    "CS_Communication_Skills.pdf": (28, 29),
    "M2_Engineering_Mathematics-II.pdf": (33, 34),
    "BEEE_Basic_Electrical_and_Electronics_Engineering.pdf": (41, 42),
    "BCME_Basic_Civil_and_Mechanical_Engineering.pdf": (44, 45),
    "EEE_Energy_and_Environmental_Engineering.pdf": (46, 47),
    "EP_Engineering_Physics.pdf": (35, 36),
    "CPC_Programming_for_Problem_Solving.pdf": (23, 24),
}


def main():
    reader = PdfReader(str(SOURCE))
    for name, (first, last) in SUBJECTS.items():
        writer = PdfWriter()
        for page in range(first - 1, last):
            writer.add_page(reader.pages[page])
        with (OUT / name).open("wb") as handle:
            writer.write(handle)
        print(name, last - first + 1)


if __name__ == "__main__":
    main()
