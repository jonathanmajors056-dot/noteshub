# NotesHub multi-machine workflow

## Source of truth

The private GitHub repository jonathanmajors056-dot/noteshub is the shared source for NotesHub code and committed execution state. Do not treat neighboring repositories or local generated output as the source of truth.

## Start and resume

Install Git, Node.js 24.14.x, npm 11.9.0, Python 3, and clone the private repo. Run pwsh -File scripts/noteshub-bootstrap.ps1 -Branch main. Pass -GitHubUsername <authorized-login> if using another GitHub account. Read AGENTS.md, EXECUTION_STATE.md, HANDOFF.md, and DEPLOYMENT.md.

Start the local Pages app, including Cloudflare Pages Functions, with:

    npm run noteshub:local

It serves on 127.0.0.1:8789 and does not deploy to Cloudflare.

For an existing clean checkout:

    pwsh -File scripts/noteshub-sync.ps1 -Action Resume

To begin isolated work:

    pwsh -File scripts/noteshub-sync.ps1 -Action Start -Branch codex/short-task-name

To continue a branch pushed from another authorized machine:

    pwsh -File scripts/noteshub-sync.ps1 -Action Resume -Branch codex/short-task-name

## Handoff

Before leaving a machine, update HANDOFF.md with the current task, completed work, and next action. Commit the intended code and state changes, then publish the task branch:

    pwsh -File scripts/noteshub-sync.ps1 -Action Publish

The next machine can resume that published branch. Use one writer per task branch at a time. Uncommitted files, local environment variables, credentials, processes, and browser sessions do not sync through Git.

## Conflict safety

scripts/noteshub-sync.ps1 checks the repository remote and local worktree. Resume uses fetch plus fast-forward only; publish uses an ordinary non-force push. It never resets, stashes, rebases, merges divergent histories, or stages files. If it stops on dirty or divergent state, preserve the work and inspect the difference before proceeding.

Keep secrets out of Git. Never commit .env.local, access tokens, private keys, or production credentials. Generated deploy output under tmp/ is local and ignored.
