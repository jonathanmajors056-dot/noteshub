# NextUp × SciLoop verification — 15 October 2026

## Scope and evidence
The workflow is in POLISH-WORKFLOW.md. QA uses the real browser and an isolated
local production origin (localhost:3210), not a static mockup. Existing dev server
on port 3200 is preserved.

| Requirement | Evidence |
| --- | --- |
| SciLoop identity | Legacy SciLoop live page inspected; black stars, luminous pointer, bevelled navigation, tilt and coherent portal accents retained. |
| Every portal distinct | Nine named Three.js scenes; frontier lattice and lab gyroscope added. Nine routes checked at 390×844, 820×1180 and 1440×1000. Each has one h1, nonzero WebGL canvas and no document overflow. |
| Content below heroes | Editorial cards, source briefs, wave graph, projectile graph, contribution studio and local profile inspected in full-page captures. |
| Useful discovery controls | Search, category, deadline, clear filters, no-result recovery, save and selected feedback exercised. Date filtering uses calendar calculations rather than IDs. |
| Shortlist | New-browser empty state, saving, note edit, full reload restoration and JSON download tested. Download contains the actual note and example label. |
| Local profile | Nickname, interest and goal saved; edit/view states tested. Actual event counts replace invented activity and fake email sign-in. |
| Contributions | Valid UI draft saved locally; success and new-draft states tested. Whitespace title rejected in UI. API valid payload returns 200/local-draft; invalid fields and malformed JSON return 400. |
| News | Three curated briefs rendered. Blocked test API produces error/recovery link; clearing the test block and Refresh restores content. All three primary evidence URLs return HTTP 200. |
| Frontier | Biology and energy selectors change the brief. Mechanism disclosures and primary-source links are usable. |
| Wave model | Amplitude/frequency keyboard adjustment, reference toggle and reset tested; numerical sine values checked in tests. |
| Projectile model | Gravity change, comparison, launch/pause, flight scrub and reset tested. Range/height/time match analytical tests; limitations displayed. |
| Accessibility/performance | Labeled form/slider controls, visible focus and live result feedback. Reduced motion disables automatic 3D/replay. Scene motion pauses offscreen/hidden; DPR ≤1.5. Replay updates bounded to about 30fps. Lightweight mode removes WebGL. |
| Failure recovery | Missing opportunity renders custom 404. Feed retry and validation failure tested. A discovered renderer fallback regression was fixed and all nine 3D routes rechecked. |
| Project checks | Full ESLint, tsc, learning tests, student-tool tests and optimized Next.js build passed. |

## Declared product limits
- The inherited four opportunities are fictional examples, not verified calls.
- Profiles, shortlist notes and contribution drafts are browser-local. Drafts are
  not published or delivered to a moderation service.
- Authentication/cross-device account sync is not connected. Existing learning
  APIs retain cookie fallback when the configured shared schema is unavailable.
- The connected SciLoop adapter can return the curated archive; that state is
  explicitly distinguished from current news.
- Exact-candidate QA found the remote feed's `fallback: true` flag despite HTTP
  200. The adapter now honors it and links known briefs directly to their primary
  evidence. Tests cover fallback, malformed payloads and unsafe/missing URLs.

## Release gate
Stage production with --skip-domain on nextup-platform / al-pha-4-agi-os, verify
that exact candidate in the browser and APIs, then promote without rebuilding.
The final chat delivery records the actual deployment URL and release evidence.
