---
name: Security Review
description: Audit secrets, auth, input handling, dependencies, headers, CORS and AI risks; report severity-ranked evidence and fixes.
---

# Security Review

Use this before deployment and before the final demo.

## Inputs

- Repository, dependency manifests, CI and deployment config.
- Architecture and data-flow docs.
- Environment variable **names** only.

## Workflow

1. **Map the attack surface.** Entry points: UI, API, webhooks, uploads, AI prompts, admin routes, CI, hosting dashboard.
2. **Scan for secrets.** Check tracked files, history, logs, fixtures and client bundles. Redact any finding; never print the value.
3. **Review authn/authz.** Build a matrix of role × resource × action. Look for missing checks, IDOR, tenant leakage, client-side role trust.
4. **Review inputs.** SQL/NoSQL injection, path traversal, SSRF, command injection, unsafe deserialization, open redirects, oversized payloads.
5. **Review web security.** CORS allowlist, cookies (`HttpOnly`, `Secure`, `SameSite`), CSRF, security headers, error leakage, rate limits.
6. **Review dependencies.** Run the ecosystem audit command (e.g. `npm audit --omit=dev`). Prioritize exploitable, reachable issues.
7. **Review AI risks.** Prompt injection, tool abuse, data exfiltration, untrusted model output rendered as HTML, cost/DoS.
8. **Review deployment.** Debug mode off, secrets in host store, database exposure, default credentials, public buckets.
9. **Rank findings** by exploitability × impact with file:line evidence and a concrete fix.
10. **Re-test blocking findings** after repair.

## Useful checks (PowerShell)

```powershell
git grep -n -I -E "AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{36}|sk-[A-Za-z0-9]{20,}"
git ls-files | Select-String -Pattern "\.env$|\.pem$|\.key$"
npm audit --omit=dev
```

## Report template

```markdown
# Security Report
## Scope and method
## Summary (counts by severity)
## Findings
### SEC-001 — Title
- Severity: P0/P1/P2/P3
- Evidence: file:line
- Impact:
- Reproduction:
- Fix:
- Status: open | fixed | accepted
## Not tested / coverage gaps
## Secret-scan result
```

## Verification

- [ ] Secret scan run; result recorded (values redacted).
- [ ] Authz matrix traced in code, not assumed.
- [ ] At least injection, SSRF and file-upload paths considered.
- [ ] Dependency audit run or marked blocked.
- [ ] Errors do not leak stack traces or secrets.
- [ ] AI prompt/tool risks reviewed if AI is used.
- [ ] Blocking findings fixed and re-tested.

## Anti-patterns

- Relying on a scanner without reading the code path.
- Reporting style issues as vulnerabilities.
- Printing a real secret in the report.
- Assuming authentication implies authorization.
- Testing exploits against production.
