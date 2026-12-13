from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (
    BaseDocTemplate, PageTemplate, Frame, Paragraph, Spacer, PageBreak,
    Table, TableStyle, KeepTogether
)
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfbase import pdfmetrics
from reportlab.lib.colors import HexColor
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "output" / "pdf" / "DBATU_BEEE_Question_Bank_60_Questions.pdf"
OUT.parent.mkdir(parents=True, exist_ok=True)


QUESTIONS = [
    ("Unit I - Electrical Circuits", [
        "State Ohm's law and explain the effect of temperature on the resistance of a metallic conductor.",
        "Differentiate between independent and dependent voltage/current sources with one example of each.",
        "A 12 V source is connected to a 6 ohm resistor. Calculate the current and power absorbed by the resistor.",
        "State Kirchhoff's current law and Kirchhoff's voltage law. Mention one practical application of each.",
        "Explain the steps used in nodal analysis for a linear DC resistive circuit.",
        "Explain mesh analysis for a two-loop circuit containing independent sources and resistors.",
        "Derive the equivalent resistance between two terminals for three equal resistors connected in a star network after star-to-delta conversion.",
        "Define instantaneous, average, RMS, active, reactive and apparent values for a sinusoidal AC waveform.",
        "A sinusoidal voltage has a peak value of 325 V. Find its RMS value and average value over a half cycle.",
        "For a series RLC circuit, explain the condition for resonance and state the behavior of impedance and current at resonance.",
        "A single-phase load consumes 2 kW at a power factor of 0.8 lagging from a 230 V supply. Find the apparent power and current.",
        "Explain why power factor correction toward unity is desirable in an AC power system."
    ]),
    ("Unit II - Electrical Machines", [
        "Differentiate between an electrical generator and an electrical motor in terms of energy conversion and operating principle.",
        "Describe the main constructional parts of a DC motor and state the function of each.",
        "Explain the working principle of a DC motor using the force on a current-carrying conductor in a magnetic field.",
        "Classify DC motors and compare the characteristics of shunt, series and compound motors.",
        "Derive the back-emf relation of a DC motor and explain why back emf is important for current limitation.",
        "State the torque equation of a DC motor and identify the quantities on which torque depends.",
        "Sketch and explain the speed-torque characteristic of a DC series motor. Why must it not be started without load?",
        "Explain the working principle of a three-phase induction motor and the production of rotating magnetic field.",
        "Define synchronous speed and slip for an induction motor. Write the relation between them.",
        "Describe the construction of a single-phase transformer and distinguish its magnetic and electrical circuits.",
        "State the transformer EMF equation and explain the meaning of turns ratio in an ideal transformer.",
        "Explain transformer losses, efficiency and voltage regulation. Identify which losses are nearly constant and which vary with load."
    ]),
    ("Unit III - Rectifiers and Power Supplies", [
        "Explain the formation of a PN junction and the role of the depletion region and barrier potential.",
        "Draw and explain the forward-bias and reverse-bias regions of the PN junction diode V-I characteristic.",
        "Write the diode current equation and explain the meaning of saturation current, applied voltage and ideality factor.",
        "Differentiate between avalanche breakdown and other reverse-bias breakdown behavior in a PN junction.",
        "Draw the block diagram of a basic DC power supply and state the function of each block.",
        "Explain the operation of a full-wave bridge rectifier during the positive and negative half cycles.",
        "Compare half-wave and full-wave rectifiers with respect to ripple frequency, transformer utilization and output quality.",
        "Explain the purpose of a capacitor filter connected across a rectifier load. Why does it reduce ripple?",
        "Describe the construction and operation of a Zener diode in reverse breakdown.",
        "Explain how a Zener diode acts as a shunt voltage regulator when the input voltage or load changes.",
        "What are the functions of the 78xx and 79xx linear regulator families? Give one example of each.",
        "A 5.1 V Zener regulator supplies 20 mA to a load from a higher DC source. List the checks required to select a safe series resistor and Zener power rating."
    ]),
    ("Unit IV - BJT and Amplifiers", [
        "Compare the construction and operation of NPN and PNP transistors using the directions of current and voltage polarities.",
        "Explain transistor action in the common-emitter configuration and identify the input and output terminals.",
        "Define alpha, beta and gamma current gains and derive the relation between alpha and beta.",
        "Sketch the input and output characteristics of a BJT in common-emitter configuration and label the operating regions.",
        "Explain the cutoff, active and saturation regions of a BJT and state one application of each region.",
        "What is a DC load line? Explain how the Q-point is located on the output characteristic of a CE transistor.",
        "Define stability factor and explain why bias stability is important in a BJT amplifier.",
        "Compare fixed-bias, collector-to-base bias and voltage-divider biasing methods.",
        "Explain the transistor as a small-signal voltage amplifier and state the role of biasing.",
        "Describe the circuit and operation of a single-stage RC-coupled CE amplifier.",
        "Explain the effects of coupling and bypass capacitors on the frequency response of an RC-coupled amplifier.",
        "Sketch the frequency response of an RC-coupled amplifier and explain the lower cutoff frequency, midband and upper cutoff frequency."
    ]),
    ("Unit V - Measurements and Instrumentation", [
        "List the functional elements of a generalized measurement system and state the purpose of each.",
        "Explain the operating principle of a permanent-magnet moving-coil instrument.",
        "Explain the operating principle of a moving-iron instrument and distinguish attraction and repulsion types.",
        "Compare moving-coil and moving-iron instruments in terms of scale, accuracy, polarity and AC/DC use.",
        "Explain how an ammeter is connected in a circuit and why its internal resistance should be low.",
        "Explain how a voltmeter is connected in a circuit and why its internal resistance should be high.",
        "Describe the operating principle of an electrodynamometer wattmeter and identify its current and pressure coils.",
        "Explain the basic working principle of a single-phase energy meter and the meaning of one unit of electrical energy.",
        "Draw a functional block diagram of a digital multimeter and describe its voltage, current and resistance measurement modes.",
        "What is a function generator? List the common waveforms it can produce and two uses in an electronics laboratory.",
        "Draw the functional block diagram of a digital storage oscilloscope and explain the role of sampling and memory.",
        "A 10 V analog voltmeter has a sensitivity of 20 k ohm/V. Calculate its input resistance on the 10 V range and explain loading error."
    ])
]

ANSWERS = [
    "V = IR; metallic resistance generally rises with temperature.",
    "Independent source value is fixed; dependent source is controlled by another circuit variable.",
    "I = 2 A; P = 24 W.",
    "KCL: algebraic current sum at a node is zero. KVL: algebraic voltage sum around a loop is zero.",
    "Choose reference node, write KCL at unknown nodes, express branch currents in node voltages, solve simultaneous equations.",
    "Assign loop currents, write KVL for each loop, include shared-branch current differences, solve the equations.",
    "For equal star arms R, each delta arm is 3R; three equal delta arms are obtained.",
    "RMS is heating-equivalent value; active power is real power; reactive power oscillates; apparent power is VI; PF = P/S.",
    "Vrms = 325/sqrt(2) = 229.8 V; half-cycle average = 2Vm/pi = 206.9 V.",
    "At resonance XL = XC, impedance is minimum and current is maximum for a series circuit; fr = 1/(2pi sqrt(LC)).",
    "S = P/PF = 2.5 kVA; I = S/V = 10.87 A.",
    "It reduces current, copper loss, voltage drop and kVA demand for the same useful power.",
    "Generator: mechanical to electrical. Motor: electrical to mechanical.",
    "Yoke, poles, field winding, armature, commutator and brushes; each establishes/supports the magnetic and current paths.",
    "A current-carrying armature conductor in a magnetic field experiences force, producing torque.",
    "Shunt: nearly constant speed; series: high starting torque; compound: combined behavior.",
    "Eb = V - IaRa (plus brush drop if included); it limits armature current after startup.",
    "T proportional to flux times armature current: T = k phi Ia.",
    "Speed falls sharply with load; no-load operation can cause dangerous overspeed.",
    "Three-phase currents create a rotating field that induces rotor current and torque.",
    "Ns = 120f/P; slip s = (Ns - N)/Ns.",
    "Core, primary and secondary windings, insulation, tank/cooling and terminals form the main parts.",
    "E = 4.44 f N phi for sinusoidal flux; turns ratio sets voltage ratio inversely to current ratio.",
    "Core loss is nearly constant; copper loss varies with I squared; efficiency is output/input; regulation is load voltage change.",
    "A depletion region forms by carrier diffusion; forward bias narrows it and reverse bias widens it.",
    "Forward current rises exponentially after knee voltage; reverse current is small until breakdown.",
    "I = Is[exp(V/(eta VT)) - 1]; Is is saturation current, eta is ideality factor.",
    "Avalanche breakdown is carrier multiplication by impact ionization at high reverse voltage.",
    "AC source, transformer, rectifier, filter, regulator and load.",
    "Two diodes conduct on each half cycle, giving unidirectional load current in both halves.",
    "Full-wave gives higher ripple frequency and lower ripple than half-wave, with better utilization.",
    "The capacitor charges near peaks and discharges between peaks, smoothing the output.",
    "A heavily doped reverse-biased junction designed to operate safely in breakdown.",
    "It holds nearly constant voltage by varying Zener current as input or load changes.",
    "78xx are positive fixed regulators; 79xx are negative fixed regulators, e.g. 7805 and 7905.",
    "Check resistor current range, minimum Zener current, maximum Zener current and Pz >= Vz Iz(max).",
    "NPN uses n-p-n layers and conventional collector current into the device; PNP polarities and current directions are reversed.",
    "Emitter-base junction forward biased and collector-base junction reverse biased; emitter and collector carry the signal path.",
    "alpha = Ic/Ie, beta = Ic/Ib, gamma = Ie/Ib; beta = alpha/(1-alpha).",
    "Input is base current versus base-emitter voltage; output is collector current versus collector-emitter voltage.",
    "Cutoff: OFF/switch open; active: amplification; saturation: ON/switch closed.",
    "The line from VCE = VCC to IC = VCC/RC; Q-point is its intersection with the transistor characteristic.",
    "It measures sensitivity of collector current to parameter or temperature changes; good bias keeps Q stable.",
    "Fixed bias is simple but unstable; collector feedback improves stability; voltage-divider bias is widely used and stable.",
    "A small base signal controls a larger collector voltage/current variation around a correctly biased Q-point.",
    "A CE transistor stage with input/output coupling capacitors and a collector resistor; RC coupling passes AC and blocks DC.",
    "Coupling capacitors affect low-frequency response; transistor and stray capacitances affect high-frequency response.",
    "Gain is low below fL, flat in midband, and rolls off above fH; bandwidth is fH - fL.",
    "Primary sensing element, variable conversion, signal conditioning, transmission, data presentation and power supply.",
    "PMMC torque is proportional to current in a permanent magnetic field; scale is uniform and it is mainly for DC.",
    "Current in a magnetic field produces deflecting torque on soft iron; it can measure AC and DC.",
    "PMMC: uniform, accurate, DC only unless rectifier; MI: nonuniform, rugged, AC/DC.",
    "Series connection; low resistance minimizes voltage drop and measurement disturbance.",
    "Parallel connection; high resistance minimizes current drawn from the circuit.",
    "Interaction between fixed-coil current coil and moving-coil pressure coil produces torque proportional to VI cos(phi).",
    "The meter integrates torque proportional to power; one unit is 1 kWh.",
    "Input protection, range/attenuator, rectifier or shunt, ADC, display and control circuitry.",
    "It generates controlled sine, square and triangular signals; used for testing gain and frequency response.",
    "Input, attenuator, sampler/ADC, memory, processor, display and trigger; memory stores sampled waveforms.",
    "Sensitivity x range = 20 k ohm/V x 10 V = 200 k ohm; finite resistance causes loading error."
]


def register_fonts():
    candidates = [
        Path("C:/Windows/Fonts/arial.ttf"),
        Path("C:/Windows/Fonts/ARIAL.TTF"),
    ]
    for p in candidates:
        if p.exists():
            pdfmetrics.registerFont(TTFont("Arial", str(p)))
            return "Arial"
    return "Helvetica"


FONT = register_fonts()


def footer(canvas, doc):
    canvas.saveState()
    canvas.setStrokeColor(HexColor("#D8E2EE"))
    canvas.line(18 * mm, 14 * mm, 192 * mm, 14 * mm)
    canvas.setFont(FONT, 8)
    canvas.setFillColor(HexColor("#5B6B7A"))
    canvas.drawString(18 * mm, 9 * mm, "DBATU BEEE Question Bank | Course 24AF1000ES206")
    canvas.drawRightString(192 * mm, 9 * mm, f"Page {doc.page}")
    canvas.restoreState()


styles = getSampleStyleSheet()
styles.add(ParagraphStyle(name="CoverTitle", fontName=FONT, fontSize=27, leading=32, textColor=HexColor("#12304A"), alignment=TA_CENTER, spaceAfter=10))
styles.add(ParagraphStyle(name="CoverSub", fontName=FONT, fontSize=13, leading=18, textColor=HexColor("#3C5B73"), alignment=TA_CENTER, spaceAfter=18))
styles.add(ParagraphStyle(name="H1x", fontName=FONT, fontSize=17, leading=21, textColor=HexColor("#12304A"), spaceBefore=5, spaceAfter=10))
styles.add(ParagraphStyle(name="H2x", fontName=FONT, fontSize=12.5, leading=16, textColor=HexColor("#167A8A"), spaceBefore=6, spaceAfter=7))
styles.add(ParagraphStyle(name="Bodyx", fontName=FONT, fontSize=9.5, leading=13.2, textColor=HexColor("#243746"), spaceAfter=5))
styles.add(ParagraphStyle(name="Question", fontName=FONT, fontSize=9.2, leading=12.6, leftIndent=4, firstLineIndent=-4, textColor=HexColor("#243746"), spaceAfter=5))
styles.add(ParagraphStyle(name="Smallx", fontName=FONT, fontSize=8.2, leading=11, textColor=HexColor("#536675"), spaceAfter=4))
styles.add(ParagraphStyle(name="Answer", fontName=FONT, fontSize=8.5, leading=11.5, leftIndent=4, firstLineIndent=-4, textColor=HexColor("#243746"), spaceAfter=3))


def P(text, style="Bodyx"):
    return Paragraph(text.replace("&", "&amp;"), styles[style])


story = []
story.append(Spacer(1, 25 * mm))
story.append(P("BASIC ELECTRICAL AND ELECTRONICS ENGINEERING", "CoverTitle"))
story.append(P("60-Question Question Bank", "CoverSub"))
story.append(Spacer(1, 8 * mm))
story.append(P("Dr. Babasaheb Ambedkar Technological University, Lonere", "CoverSub"))
story.append(P("Course code: 24AF1000ES206 | NEP 2020 | 3 credits", "CoverSub"))
story.append(Spacer(1, 20 * mm))

summary_data = [
    [P("Prepared for", "Smallx"), P("First-year B.Tech. students (affiliated colleges)", "Smallx")],
    [P("Coverage", "Smallx"), P("5 units | 12 questions per unit | 60 questions total", "Smallx")],
    [P("Question style", "Smallx"), P("Conceptual, numerical and application-oriented; suitable for revision and internal/end-semester practice", "Smallx")],
    [P("Syllabus basis", "Smallx"), P("Latest directly applicable official DBATU affiliated-college first-year BEEE syllabus located during verification on 10 December 2026", "Smallx")],
]
t = Table(summary_data, colWidths=[35 * mm, 125 * mm])
t.setStyle(TableStyle([
    ("BACKGROUND", (0, 0), (0, -1), HexColor("#EAF4F6")),
    ("BOX", (0, 0), (-1, -1), 0.7, HexColor("#B7CED9")),
    ("INNERGRID", (0, 0), (-1, -1), 0.35, HexColor("#D5E4EA")),
    ("VALIGN", (0, 0), (-1, -1), "TOP"),
    ("LEFTPADDING", (0, 0), (-1, -1), 8), ("RIGHTPADDING", (0, 0), (-1, -1), 8),
    ("TOPPADDING", (0, 0), (-1, -1), 7), ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
]))
story.append(t)
story.append(Spacer(1, 18 * mm))
story.append(P("How to use this bank", "H2x"))
story.append(P("Attempt each unit without notes first. For numerical questions, show the governing equation, substitutions and units. For descriptive questions, use labelled diagrams wherever requested. A concise answer key is provided at the end for self-checking; it is not a substitute for full derivations or circuit diagrams.", "Bodyx"))
story.append(PageBreak())

story.append(P("Syllabus map", "H1x"))
map_rows = [[P("Unit", "Smallx"), P("Official topic scope", "Smallx"), P("Questions", "Smallx")]]
scopes = [
    "DC circuits, sources, KCL/KVL, nodal and mesh analysis, star-delta, AC parameters, power, RLC and power factor.",
    "DC motors, back emf and torque, induction motor principle, single-phase transformer, losses, efficiency and regulation.",
    "PN junction diode, V-I characteristics, avalanche breakdown, DC power supply, bridge rectifier, capacitor filter, Zener and 78xx/79xx regulators.",
    "NPN/PNP BJT, current gains, CE characteristics, load line, stability, biasing, transistor amplifier, RC-coupled amplifier and frequency response.",
    "Instrument functional elements, moving-coil and moving-iron instruments, ammeter, voltmeter, wattmeter, energy meter, multimeter, function generator and DSO."
]
for i, ((unit, qs), scope) in enumerate(zip(QUESTIONS, scopes), start=1):
    map_rows.append([P(f"{i}", "Smallx"), P(scope, "Smallx"), P("12", "Smallx")])
mt = Table(map_rows, colWidths=[15 * mm, 130 * mm, 20 * mm], repeatRows=1)
mt.setStyle(TableStyle([
    ("BACKGROUND", (0, 0), (-1, 0), HexColor("#12304A")),
    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
    ("BOX", (0, 0), (-1, -1), 0.7, HexColor("#B7CEDA")),
    ("INNERGRID", (0, 0), (-1, -1), 0.35, HexColor("#D9E7ED")),
    ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, HexColor("#F5FAFC")]),
    ("VALIGN", (0, 0), (-1, -1), "TOP"),
    ("LEFTPADDING", (0, 0), (-1, -1), 6), ("RIGHTPADDING", (0, 0), (-1, -1), 6),
    ("TOPPADDING", (0, 0), (-1, -1), 6), ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
]))
story.append(mt)
story.append(Spacer(1, 10 * mm))
story.append(P("Question bank", "H1x"))

qnum = 1
for unit, qs in QUESTIONS:
    story.append(P(unit, "H2x"))
    for q in qs:
        story.append(P(f"{qnum}. {q}", "Question"))
        qnum += 1
    story.append(Spacer(1, 3 * mm))
    if unit != QUESTIONS[-1][0]:
        story.append(PageBreak())

story.append(PageBreak())
story.append(P("Concise answer key", "H1x"))
story.append(P("Answers are intentionally brief. Expand them with diagrams, derivations and assumptions when writing a full-mark response.", "Smallx"))
for i, ans in enumerate(ANSWERS, start=1):
    story.append(P(f"{i}. {ans}", "Answer"))

story.append(PageBreak())
story.append(P("Official syllabus basis and references", "H1x"))
story.append(P("The question bank is aligned to the official DBATU syllabus text for Basic Electrical and Electronics Engineering. The directly applicable affiliated-college first-year curriculum located during verification lists course 24AF1000ES206, 3 credits, and the five units reproduced in the syllabus map above. DBATU's current syllabus index was checked for newer first-year material; no newer official affiliated-college BEEE unit outline was located during this verification.", "Bodyx"))
refs = [
    "DBATU official syllabus PDF (First Year B.Tech. syllabus common to all branches, effective from 2024-25), especially the BEEE course outline on pages 43-46:",
    "https://dbatu.ac.in/wp-content/uploads/2024/09/First-Year-B.Tech-syllabus-common-to-all-Branches_for_Affiliated-Institutes_as-per-NEP_w.e.f._2024-25.pdf",
    "DBATU official syllabus index:",
    "https://dbatu.ac.in/syllabus",
    "DBATU official first-year common syllabus page:",
    "https://dbatu.ac.in/first-year-common-to-all-b-tech/",
]
for idx, ref in enumerate(refs):
    story.append(P(ref, "Smallx" if idx % 2 == 0 else "Bodyx"))
story.append(Spacer(1, 8 * mm))
story.append(P("Verification date: 10 December 2026 | Prepared as a study aid, not an official DBATU examination paper.", "Smallx"))


doc = BaseDocTemplate(
    str(OUT), pagesize=A4,
    rightMargin=18 * mm, leftMargin=18 * mm,
    topMargin=17 * mm, bottomMargin=20 * mm,
    title="DBATU BEEE Question Bank - 60 Questions",
    author="OpenAI"
)
frame = Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height, id="normal")
doc.addPageTemplates([PageTemplate(id="all", frames=frame, onPage=footer)])
doc.build(story)
print(OUT)
