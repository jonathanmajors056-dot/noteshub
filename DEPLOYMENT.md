# NotesHub deployment preparation

NotesHub is prepared as a Cloudflare Pages bundle by scripts/prepare_noteshub_deploy.py. The generated bundle is written to tmp/noteshub-deploy/ and is ignored by Git.

## Local preparation

Use Node.js 24.14.x, Python 3, and the committed npm lockfile:

    npm ci
    python scripts/prepare_noteshub_deploy.py

This prepares files only. It does not deploy or alter QA or production bindings.

To run the prepared Pages app and its Functions locally:

    npm run noteshub:local

This rebuilds tmp/noteshub-deploy/ and starts Wrangler on 127.0.0.1:8789 using local bindings. It does not deploy. Local-only secrets may be placed in .dev.vars; that file pattern is ignored by Git.

## Environments and release safety

- wrangler.toml describes the repository's non-production/QA bindings. Review it before any Cloudflare command.
- wrangler.production.example.toml is a template, not a live production configuration. Do not copy secrets into Git.
- Keep .env.local, API tokens, service credentials, production configuration, and private keys out of the repository.
- Do not deploy to or promote production without the user's explicit release instruction.
- Before any authorized deployment, read EXECUTION_STATE.md, check the selected Cloudflare account and target, and validate the exact generated bundle.

The Codex Cloud environment is a development workspace, not a Cloudflare deployment target. It must have this private repository attached/selected and its own authorized GitHub integration before it can run the preparation workflow.
