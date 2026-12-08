# Deployment — {{PROJECT_NAME}}

> Owner: `deployment-engineer` · Approval required for production or irreversible actions.

## Target

| Field | Value |
| --- | --- |
| Host | not selected |
| Environment | production |
| Public URL | not deployed |
| Region | |
| Rollback | |

## Required environment variables

| Name | Purpose | Secret | Where set |
| --- | --- | --- | --- |
| DATABASE_URL | Persistence | yes | host dashboard |
| | | | |

## Build and run

```powershell
npm ci
npm run build
npm start
```

## Health checks

| Check | Expected |
| --- | --- |
| `GET /health` | 200 + `{"status":"ok"}` |
| Home page | 200 |
| Demo path | completes |

## Deployment verification

| Check | Observed | Timestamp |
| --- | --- | --- |
| Public URL status | not run | |
| Health endpoint | not run | |
| Demo smoke test | not run | |

## Rollback procedure

1. Revert to the previous deployment.
2. Verify health endpoint.
3. Record the incident in `PROJECT_STATE.md`.

## Known limitations

-
