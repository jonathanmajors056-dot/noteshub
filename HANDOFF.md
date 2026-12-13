# NotesHub handoff

Updated: 2026-12-13

## Canonical source

- Private GitHub repository: https://github.com/jonathanmajors056-dot/noteshub
- Default branch: main
- Each authorized machine must authenticate to GitHub with its own approved account. This file never contains credentials.
- Windows checkout created for this setup: C:\Users\moham\Documents\ChatGPT\Noteshub.

## Verified setup

- The private remote is reachable from Windows using the Jonathan GitHub account.
- The dedicated checkout is clean and tracks origin/main.
- Runtime: Node.js 24.14.0, npm 11.9.0, Python 3.12.10.
- npm ci completed successfully from package-lock.json.
- python scripts/prepare_noteshub_deploy.py succeeded and generated tmp/noteshub-deploy/ (7 existing PDF links, 4 new subjects, 11 total PDFs).
- This verifies preparation only. It does not deploy to Cloudflare.

## Resume on another machine

1. Clone the private repo and authenticate with an account that has repository access.
2. Install Node.js 24.14.x and Python 3.
3. Run npm ci.
4. Read AGENTS.md, EXECUTION_STATE.md, this file, and DEPLOYMENT.md.
5. Resume main with pwsh -File scripts/noteshub-sync.ps1 -Action Resume, or resume a published task branch with pwsh -File scripts/noteshub-sync.ps1 -Action Resume -Branch codex/<task>.
6. Run python scripts/prepare_noteshub_deploy.py when the deployable bundle needs rebuilding.

## Safe handoff between machines

- Start a task branch with pwsh -File scripts/noteshub-sync.ps1 -Action Start -Branch codex/<task>.
- Keep only one active writer on that branch. Before switching machines, finish or checkpoint the work: update this file with current task, completed work, and next action; commit all intended changes; then run pwsh -File scripts/noteshub-sync.ps1 -Action Publish.
- On the next machine, run Resume -Branch codex/<task> before editing. Git transfers committed code and this handoff state. It does not transfer uncommitted files, local secrets, running processes, or machine-local credentials.
- If the sync script reports a dirty, diverged, or non-fast-forward state, stop and preserve the local work. Do not reset, force-push, or stash automatically. Inspect both histories and resolve the conflict deliberately.
- When the task is complete, update this file and EXECUTION_STATE.md, publish the branch, and merge through the repository's normal review process.

## Codex Cloud

The saved Codex Cloud Default environment is currently runnable, but its saved configuration has no repository attached. A Cloud task must attach/select jonathanmajors056-dot/noteshub and use this repository's instructions before work begins. Do not assume that selecting the Default environment alone provides the repository or a synchronized checkout.

## Current task checkpoint

- Completed: private repository access, dedicated Windows clone, lockfile install, and deploy-preparation script.
- Completed: safely published the initial Windows setup to main and started the handoff sync check from that commit.
- Completed: end-to-end task branch sync verified. The Windows script published codex/handoff-sync-check, and a fresh clone resumed it at commit 420a3f6479fecd1d4ca8dba980616a3ae5a71a44 with a clean working tree.
- Next: configure and verify the Codex Cloud repository attachment.
- No production deployment or secret configuration was performed.
