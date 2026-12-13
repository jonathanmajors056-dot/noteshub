<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# NotesHub agent instructions

This private repository, jonathanmajors056-dot/noteshub, is the source of truth for NotesHub. It is independent of the neighboring NEXTUP checkout and the AGI OS repository.

## Before work

- Read README.md, EXECUTION_STATE.md, HANDOFF.md, and DEPLOYMENT.md.
- Check git status --short --branch and preserve any existing changes.
- Use Node.js 24.14.x and Python 3. Install JavaScript dependencies with npm ci.
- Run python scripts/prepare_noteshub_deploy.py to regenerate tmp/noteshub-deploy/ when validating the deployable bundle.

## Shared-machine workflow

- Use pwsh -File scripts/noteshub-sync.ps1 -Action Resume before continuing work. Use -Branch codex/<task> to resume a pushed task branch on another machine.
- For a fresh clone, use pwsh -File scripts/noteshub-bootstrap.ps1 -Branch main. Pass -GitHubUsername <authorized-login> when the machine uses a different GitHub account.
- Start new work with pwsh -File scripts/noteshub-sync.ps1 -Action Start -Branch codex/<task>.
- Keep one active editor per task branch. At handoff, update HANDOFF.md, commit the changes, then use -Action Publish to push the current branch.
- The sync script only fast-forwards and performs ordinary pushes. It refuses dirty trees, diverged branches, and implicit overwrites. Do not bypass those checks with reset, force-push, or automatic stash operations; preserve the work and resolve the conflict explicitly.
- Do not work directly on main for feature changes. Keep each machine's credentials local; never commit or copy tokens, .env.local, private keys, production secrets, or generated tmp/ output.

## Release boundary

- QA/Test Mode and production are separate. Do not deploy or promote production unless the user explicitly asks for that release.
