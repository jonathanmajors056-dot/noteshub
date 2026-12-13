# Notes Hub

This repository is the shared working copy for Notes Hub. It includes the Notes Hub source bundle, dashboard and admin assets, Cloudflare Pages Functions, data, and the scripts used to prepare the deployable site.

## Start on a new machine

1. Install Node.js `24.14.x` and Python 3.
2. Clone this repository and run `npm install`.
3. Read [EXECUTION_STATE.md](EXECUTION_STATE.md) for the current Notes Hub status and recovery steps.
4. Run `python scripts/prepare_noteshub_deploy.py` to rebuild the Cloudflare Pages bundle under `tmp/noteshub-deploy/`.

Use the same GitHub repository and branch for Notes Hub work from every machine. Commit and push changes so the next machine can pull them before continuing.

## Local configuration

Copy `.env.example` to `.env.local` only if a task needs local secrets. Keep `.env.local` and production Cloudflare configuration out of Git. The QA bindings in `wrangler.toml` are documented in the execution notes.
