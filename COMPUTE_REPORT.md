# OMEGA compute report

Updated: 2026-12-13

## Hardware and runtimes

- GPU: NVIDIA GeForce RTX 3050 Laptop GPU, 6 GiB VRAM; driver 610.91; approximately 444 MiB used during inspection.
- System RAM: approximately 15.7 GiB.
- Ollama: 0.40.19 installed. A separate loopback server on `127.0.0.1:11435` exposed six installed models, including `qwen3:4b-instruct`, `qwen3:4b`, `qwen3:8b`, and `qwen2.5-coder:7b`.
- OpenCode and Kilo: no executable found on PATH.

## Measured task execution

- Deterministic NotesHub validation, typecheck, lint and deployment preparation completed successfully.
- `qwen3:4b-instruct` completed one repository-scoped analysis through the documented Ollama chat API in 14,962 ms (1,142 prompt tokens, 155 generated tokens; approximately 49 generated tokens/second from Ollama CUDA logs). This was an advisory analysis, not a substitute for deterministic verification.
- Production deployment used the verified deterministic bundle at commit `263048ec19e6ad3f3abb817ec30c99a642fe9767`.

## Release-cost safety

No additional model was downloaded, no paid inference was initiated, and no real-money payment was initiated.
