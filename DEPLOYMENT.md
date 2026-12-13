# NextUp / SciLoop deployment handoff

The `NEXTUP` workspace is intentionally separate from the existing SciLoop deployment. The original project is linked to Vercel project `sciloop-final`; this workspace has no Vercel link or credentials, so deployment should be performed after selecting the new project name.

## Recommended first deployment

From this directory:

```powershell
npm install -g vercel
vercel login
vercel link
```

Choose a new project such as `nextup-sciloop-students`. Do not link this workspace to `sciloop-final` unless the existing public SciLoop deployment is intentionally being replaced.

Set the optional live connection variable when a reachable SciLoop deployment is available:

```powershell
vercel env add SCILOOP_BASE_URL production
```

Then publish:

```powershell
vercel --prod
```

## Pre-publish checks

```powershell
npm run lint
npm run typecheck
npm run build
```

## Runtime behavior

- Without `SCILOOP_BASE_URL`, NextUp uses the bundled normalized SciLoop records.
- With `SCILOOP_BASE_URL`, `/api/sciloop/status` checks the remote SciLoop `/api/system-status` endpoint.
- The NextUp project should be deployed separately from `sciloop-final` until the source adapter and review storage are production-ready.
