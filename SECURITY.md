# Security Policy

## Supported versions

HACKFORGE is pre-1.x in spirit even though the package version is 1.0.0. Security fixes target the latest `main`.

## Reporting a vulnerability

Do **not** open a public issue for a leaked credential or exploitable vulnerability.

1. Rotate any exposed credential immediately.
2. Contact the maintainer privately (GitHub security advisory is preferred).
3. Include: affected file/version, reproduction steps, impact, and a suggested fix if you have one.

You will receive an acknowledgement and a remediation plan. Please allow reasonable time before disclosure.

## Secrets

- `.env` is gitignored and denied to OpenCode agents for read and edit.
- `.env.example` documents variable **names** only.
- `hackforge validate` scans the repository for private keys and common API token formats.
- The benchmark and live-test logs are gitignored because they contain model output.

If you find a committed secret:

```powershell
# Identify the file and line, then remove it from the working tree and history.
git log --all --full-history -- .env
git grep -n -I -E "AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{36}|sk-[A-Za-z0-9]{20,}"
```

Treat the value as compromised and rotate it. Deleting the file is not enough; history may retain it.

## Agent safety model

- Only the orchestrator can launch subagents.
- Specialists cannot recursively launch subagents.
- Global rules deny force-push and editing/reading `.env` or key files.
- Global rules require approval before `git push`, repository creation, production deploys, `npm publish`, `terraform apply`, `kubectl apply`, destructive resets and recursive removals.
- Generated products are instructed to keep secrets server-side and never expose them to the browser.
- The deployment engineer must obtain explicit approval before production actions.

## Scope

HACKFORGE orchestrates other tools. Vulnerabilities in OpenCode, your model provider or a generated project are out of scope here, but coordination failures and unsafe defaults in HACKFORGE are in scope.
