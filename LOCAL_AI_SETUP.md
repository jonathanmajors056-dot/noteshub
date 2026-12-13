# Local AI checkpoint

Ollama `0.40.19` is installed. The local endpoint is intended to remain loopback-only at `127.0.0.1:11434`.

At the 2026-12-13 checkpoint, `/api/tags` did not respond within five seconds and `ollama ps` showed no running model. No model download was started because the urgent release path does not require local inference and hardware benchmarking would not remove the production configuration blockers.

OpenCode, Kilo and `nvidia-smi` command discovery found no OpenCode or Kilo executable; NVIDIA inspection did verify an RTX 3050 Laptop GPU with 6 GiB VRAM.
