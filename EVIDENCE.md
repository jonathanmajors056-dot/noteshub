# NotesHub evidence checkpoint

Updated: 2026-12-13

## Commands and results

- `npx wrangler whoami`: authenticated OAuth session; account `46c3d0d3f7a79a4ebcdee0d0447547e6`.
- `npx wrangler pages project list`: projects `noteshub` and `noteshub-qa` present.
- `npm run test:noteshub`: passed; 10 subjects, 50 units, 247 topic checkpoints, 16 PYQ sets, 50 note units.
- `npm run typecheck`: passed.
- `npm run lint -- --quiet`: passed.
- `npm run validate:production`: failed as expected with missing live secrets/bindings and non-live configuration.
- Public production and QA roots: HTTP 200.
- Unauthenticated dashboard state endpoints: HTTP 401.

## Local compute

- Ollama `0.40.19` is installed, but `/api/tags` exceeded a 5-second request timeout and `ollama ps` reported no running model.
- NVIDIA GeForce RTX 3050 Laptop GPU, 6 GiB VRAM, driver 610.91; approximately 444 MiB was in use during inspection.
- System RAM: approximately 15.7 GiB.

No model was downloaded and no paid inference or live payment was initiated.
