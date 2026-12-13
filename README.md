# Notes Hub

This repository is the shared working copy for Notes Hub. It includes the Notes Hub source bundle, dashboard and admin assets, Cloudflare Pages Functions, data, and the scripts used to prepare the deployable site.

## Start on a new machine

1. Install Node.js 24.14.x, npm 11.9.0, Python 3, and Git.
2. Clone the private repository, selecting the authorized GitHub account:

       git -c credential.username=jonathanmajors056-dot clone https://github.com/jonathanmajors056-dot/noteshub.git Noteshub
       cd Noteshub

3. Run `pwsh -File scripts/noteshub-bootstrap.ps1 -Branch main`. It fast-forwards the checkout, installs the locked dependencies, and prepares the Pages bundle.
4. Read [AGENTS.md](AGENTS.md), [EXECUTION_STATE.md](EXECUTION_STATE.md), [HANDOFF.md](HANDOFF.md), and [DEPLOYMENT.md](DEPLOYMENT.md).
5. Run `npm run noteshub:local` to prepare the bundle and serve NotesHub Pages plus Functions at `http://127.0.0.1:8789`.

Use a `codex/<task>` branch for active changes. Commit and publish the handoff before moving to another machine; see [WORKFLOW.md](WORKFLOW.md). The sync script refuses dirty or divergent state instead of overwriting it.

For an authorized GitHub account other than `jonathanmajors056-dot`, use that login in `credential.username` when cloning and pass `-GitHubUsername <login>` to the bootstrap/sync scripts.

## Local configuration

Copy `.env.example` to `.env.local` only if a task needs local secrets. Keep `.env.local` and production Cloudflare configuration out of Git. The QA bindings in `wrangler.toml` are documented in the execution notes.
