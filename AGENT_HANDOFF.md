# Resume
Use TASK_QUEUE.json in priority order. Check git status and git worktree list before resuming. Continue unfinished tasks only after dependencies pass. Record exact checks in EVIDENCE.md and update launch classification. Never assume a process survived a session.

## Local recovery
Use Node 24.14.0, npm 11.9.0, Python 3 with Playwright 1.62 and installed Chromium. In the Cloud checkout use the following commands from the project root.

```bash
export PATH="/workspace/.noteshub/node_modules/.bin:$PATH"
export npm_config_cache=/workspace/.npm-cache
bash scripts/verify-free.sh
```

The pipeline reinstalls dependencies, rebuilds both bundles, runs local checks and stops its own servers. For a study session run `python3 scripts/prepare_free.py` then `python3 -m http.server 8080 --bind 127.0.0.1 --directory tmp/free-release`. Do not upload the legacy staging directory. Use docs/OMEGA_RELEASE.md for isolated QA and rollback. No live payments or deployment in this verification script.

## Integration
Alpha delivered the checkout gate. Gamma verified local infrastructure and documented rollback. Beta indexed and corrected material. Review independently verified examples and extracts. Delta exercised desktop and touch journeys. Commander integrated, added the student interface, isolated packaging, client gate and verification pipeline. Integrated commits are on codex/omega. Do not merge the specialist branches a second time.
