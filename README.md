# Notes Hub

This repository is the shared working copy for Notes Hub. It includes the Notes Hub source bundle, dashboard and admin assets, Cloudflare Pages Functions, data, and the scripts used to prepare the deployable site.

## Start on a new machine

1. Install Node.js `24.14.x` and Python 3.
2. Clone this repository and run `npm ci`.
3. Read [AGENTS.md](AGENTS.md), [EXECUTION_STATE.md](EXECUTION_STATE.md), [HANDOFF.md](HANDOFF.md), and [DEPLOYMENT.md](DEPLOYMENT.md).
4. Resume from GitHub with `pwsh -File scripts/noteshub-sync.ps1 -Action Resume`.
5. Run `python scripts/prepare_noteshub_deploy.py` to rebuild the Cloudflare Pages bundle under `tmp/noteshub-deploy/`.

Use a `codex/<task>` branch for active changes. Commit and publish the handoff before moving to another machine; see [WORKFLOW.md](WORKFLOW.md). The sync script refuses dirty or divergent state instead of overwriting it.

## Local configuration

Copy `.env.example` to `.env.local` only if a task needs local secrets. Keep `.env.local` and production Cloudflare configuration out of Git. The QA bindings in `wrangler.toml` are documented in the execution notes.
