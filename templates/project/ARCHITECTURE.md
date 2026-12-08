# Architecture — {{PROJECT_NAME}}

> Owner: `system-architect` · Inputs: `docs/product/`, `docs/api/`, `docs/database/`

## Context

_What the system does, who uses it, and what is outside its boundary._

## Quality attributes

| Attribute | Target | Tradeoff accepted |
| --- | --- | --- |
| Demo reliability | Works offline with fixture fallback | Less real-time |
| Latency | p95 < 2s for demo path | Caching |
| Security | No secrets client-side | Extra proxy hop |

## Components

| Component | Responsibility | Technology | Owner agent |
| --- | --- | --- | --- |
| Web client | | | frontend-developer |
| API | | | backend-developer |
| AI service | | | ai-ml-engineer |
| Database | | | database-engineer |

## Data flow

```text
Browser → Web client → API → (AI provider | database | external API)
```

## Trust boundaries

- Browser is untrusted.
- Secrets only in server environment variables.
- Validate every external payload before persistence.

## Failure modes

| Failure | Detection | User-visible behaviour | Recovery |
| --- | --- | --- | --- |
| AI provider timeout | Request timeout | Cached/fallback answer labelled as fallback | Retry button |
| Database unavailable | Health check | Read-only demo mode | Restart + seed |
| External API 429 | Status code | Degraded feature, no crash | Backoff |

## Decisions

Record every non-obvious choice in `DECISIONS.md` with context, alternatives and consequences.

## Deployment topology

_Where each component runs, how it is configured, and how it is verified._
