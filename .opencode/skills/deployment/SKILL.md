---
name: Deployment
description: Choose a host, configure envs and health checks, deploy with approval, verify the public demo path, and document rollback.
---

# Deployment

Use this after tests pass and the demo path is stable.

## Inputs

- Working build and start commands.
- Runtime requirements, database, background jobs, env vars.
- Target audience/timezone and demo time.
- Explicit user approval for any paid or production action.

## Workflow

1. **Classify the app:** static frontend, full-stack Node, Python API, container, or worker + API.
2. **Choose a host** against: free tier, build support, database, region, cold starts, custom domain, rollback. Prefer the fewest moving parts.
3. **Preflight locally:** clean install, production build, start, health check, demo smoke test.
4. **Configure environment variables** in the host dashboard. Record names only; never commit values.
5. **Provision persistence** (database/storage) and run migrations/seed with a deterministic demo dataset.
6. **Deploy** only after approval. Record the commit/version and deployment id.
7. **Verify** with real HTTP requests:
   - landing page 200
   - `/health` expected body
   - demo path end to end
   - logs free of errors/secrets
8. **Test failure behaviour:** cold start, expired token, missing optional env var.
9. **Document rollback:** previous deployment id, revert command, post-rollback check.
10. **Freeze** the deployment during pitch rehearsal; re-verify if code changes.

## Host heuristic

| App type | Good default | Watch out for |
| --- | --- | --- |
| Static/Vite/React | Netlify/Vercel/Cloudflare Pages | SPA routing fallback |
| Next.js full-stack | Vercel | serverless DB connection limits |
| Node API + DB | Render/Fly/Railway | cold starts, free DB expiry |
| Python API | Render/Fly | buildpack version, worker timeouts |
| Dockerized anything | Fly/Render/Docker host | image size, health check path |

## Verification

- [ ] Clean build and start commands succeed locally.
- [ ] Public URL returns expected status.
- [ ] Health endpoint returns expected body.
- [ ] Demo path works on the deployed URL.
- [ ] Env vars set in the host, not the repo.
- [ ] No secret in client bundle or logs.
- [ ] Rollback steps documented and feasible.
- [ ] Limitations and unverified items stated.

## Anti-patterns

- Deploying to production without approval.
- Testing only the landing page.
- Committing `.env` to make deployment "just work".
- Ignoring cold-start latency before a live demo.
- No fallback if the host is down.
