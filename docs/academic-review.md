# Independent AI review of the free study guide

Reviewed on 2026-12-13 against the [archived DBATU first-year common syllabus](../pdf/syllabus/DBATU_First-Year_Common_2024-25.pdf) for affiliated colleges, effective AY 2024–25. This review covers the subject links and original worked examples. It does not certify the separate 50-unit notes pack, historical papers, timetable, or academic currency for a specific student cohort. No human sign-off is implied.

## Syllabus evidence

The archived master has SHA-256 `11a47410e48179a31318d306166cf1c25c70d82f28a5ffc82968fa6f6fbb58f6`. I extracted text with `pdftotext -layout`, split the master at form feeds, removed whitespace and folded case. All 11 local extracts matched the master ranges in [the source manifest](../data/dbatu-subject-pdfs.json). All 11 course codes and titles occur in the corresponding extracts. The ranges below count PDF pages from one. Printed page numbers may differ.

| Subject | Master PDF pages | What to check |
| --- | --- | --- |
| Mathematics I | 15–16 | Use the 24AF1000BS101 syllabus for this cohort. |
| Chemistry | 17–18 | Electrochemistry precedes instrumental methods. |
| Mechanics | 20–21 | Five modules, with friction in Module 2. |
| Programming | 23–24 | File handling is in Unit V. |
| Communication | 28–29 | Sounds precede grammar and writing. |
| Mathematics II | 33–34 | Fourier series precedes vector calculus. |
| Physics | 35–36 | Crystal structure shares Unit 4 with nuclear physics. |
| Graphics | 38–39 | Development of surfaces is in Unit 4. |
| Electrical and electronics | 41–42 | Instrumentation is in Unit V. |
| Civil and mechanical | 44–45 | Civil modules 1–3 followed by mechanical units 1–2. |
| Energy and environment | 46–47 | Air pollution precedes water and soil pollution. |

Group A and B have different semester assignments in the master scheme. For example, Chemistry is in Semester I for A and Semester II for B. Students should use their own college schedule.

## Worked practice checks

I reviewed all 55 worked examples in [the exercise source](../scripts/omega-examples.mjs), SHA-256 `e9ce22c06c8e1797e4cbceab1d9db103f36970a0bba8dd5954d632f9ffdc3f13`. I checked the prompts, reasoning and results separately from the author's checks. I used Python arithmetic, independent approximations, and C execution where applicable.

- Mathematics I. The matrix has one nonzero row after elimination. Centered differences give 12. The completed square has a global minimum of −4. A 200,000-panel midpoint sum gives 0.58904862255 for the sine integral, agreeing with 3π/16. The rectangular integral is 9.
- Mathematics II. Complex exponentiation gives −4. Substitution gives the initial-value constant 3 and characteristic roots 1 and 2. A 200,000-panel midpoint sum gives 2.00000000008 for the first sine coefficient. The divergence at the supplied point is 7.
- Chemistry. The four numerical results are 160 mg/L as CaCO₃, 20 kJ/g, 2 mS/cm and dimensionless absorbance 0.4. Gypsum controls flash setting by moderating early aluminate hydration.
- Programming. Unit I now asks about a compiler diagnostic, directly matching the listed compilation topic. Compiling and running the three C expressions with GCC in C11 mode gave 4, 10 and 7. Opening a file must succeed before a read.
- Physics. The estimates are 0.805 s, 1.581 mm and 0.2 nm. The FCC conventional cell count is four atoms for a monatomic lattice. The area of the B–H loop gives hysteretic energy loss per unit volume per cycle.
- Graphics. The lengths are 60 mm and 50 mm. The front projection gives true shape for the specified plate. The developed rectangle is approximately 125.664 mm by 70 mm. The projected positive axes are 120° apart.
- Electrical and electronics. Parallel equivalent resistance gives 6 A. The motor power balance gives 215 V. Full-wave rectification halves the period to 10 ms (100 Hz). Collector current is 4 mA and metered energy is 3 kWh.
- Mechanics. Vector magnitude is 5 N. Weighted distance gives 2.8 m. The right reaction is 4 kN upward by force and moment balance. Mean velocity gives 32 m displacement. The change in kinetic energy is 16 J.
- Communication. The prompts address ambiguity, constructive discussion, voicing of /p/ versus /b/, the initial /j/ in “university”, and a deadline in an email subject. The open-ended responses are examples with other valid alternatives.
- Civil and mechanical. The explanations correctly locate tension in a sagging beam and distinguish a lintel from a foundation. The net levelling change gives 99.15 m. Energy conservation gives +320 J and the allowable stress under the stated criterion is 80 MPa.
- Energy and environment. Dissolved oxygen is abiotic and sulfur dioxide contributes to acid deposition. The worked calculations give 156.96 kW, 6 kWh and 85% removal at equal flows.

## Material to keep separate

Both legacy 60-question banks describe original practice. Neither establishes an exam year or paper. The Mathematics I bank cites COEES113 for AY 2023–24. Unit 1 question 4 has an incorrect general solution. For the given equations, subtracting twice the first equation from the second gives y + 2z = 2. With z = t the family is x = 1 + t, y = 2 − 2t, z = t. Substitution gives 3, 8 and 5 in the three equations for all t. Correct and recheck the bank before publishing it.

Two further errata in the same bank merit correction before reuse.

- Question 23 omits the mixed second derivatives of ln(x² + y²). Differentiating 2x/(x² + y²) with respect to y gives −4xy/(x² + y²)² away from the origin. The other mixed derivative agrees.
- In question 43, for nonzero c the curve xy = c² is symmetric about the origin and the two lines y = ±x. Reflection across either coordinate axis gives xy = −c² instead. The coordinate axes are asymptotes.
