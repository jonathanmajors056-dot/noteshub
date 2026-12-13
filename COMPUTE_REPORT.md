# OMEGA compute report

Updated: 2026-12-13

## Hardware and runtimes

- GPU: NVIDIA GeForce RTX 3050 Laptop GPU, 6 GiB VRAM; driver 610.91; approximately 444 MiB used during inspection.
- System RAM: approximately 15.7 GiB.
- Ollama: 0.40.19 installed; no model running according to `ollama ps`.
- Ollama `/api/tags`: no response within a five-second bounded probe; no model download was started.
- OpenCode and Kilo: no executable found on PATH.

## Measured task execution

- Deterministic NotesHub validation, typecheck, lint and deployment preparation completed successfully.
- No local-model task was assigned, so no model throughput, correction rate, credit savings or delegated-task success rate is claimed.
- Production deployment used the verified deterministic bundle at commit `263048ec19e6ad3f3abb817ec30c99a642fe9767`.

## Release-cost safety

No additional model was downloaded, no paid inference was initiated, and no real-money payment was initiated.
