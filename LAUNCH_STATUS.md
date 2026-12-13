# NotesHub launch status

Updated: 2026-12-13

## Current classification

**FREE LIVE candidate verified and hosted; paid release remains gated.**

- Free preview: https://9dbbcdb1.noteshub-qa.pages.dev
- Stable preview alias: https://codex-omega-free.noteshub-qa.pages.dev
- Root and `/guide.json` return HTTP 200.
- The candidate contains no payment UI or private content delivery. Its payment config fails closed with HTTP 503.
- Local desktop and mobile browser verification passed for 11 subjects, 55 worked sections, 18 practice sets, search, progress isolation/reload, PDFs and fallback behavior.
- Paid production remains at https://noteshub-3g0.pages.dev/ and was not replaced by the free candidate.

## Remaining paid gates

- Authoritative price confirmation: production is configured for ₹1.00 (`RAZORPAY_AMOUNT=100`), while the brief conditionally mentions ₹99.
- Qualified academic review: automated structural checks report 0/50 independently verified publication-ready units.
- Official first-year examination timetable artifact remains unavailable.

## Synchronization

- Branch: `codex/omega`
- Latest synchronized commit: `72c8ab7` plus the free-candidate deployment metadata recorded in `EVIDENCE.md`.
