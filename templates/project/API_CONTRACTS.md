# API Contracts — {{PROJECT_NAME}}

> Owner: `backend-architect` · Consumers: frontend, QA, integration, deployment.

Base URL: `/api`

## Conventions

- Content type: `application/json`
- Auth: _bearer token / session cookie / none for demo_
- Errors: `{ "error": { "code": "STRING", "message": "human readable", "details": {} } }`
- Timestamps: ISO-8601 UTC
- IDs: UUID v4 strings

## Endpoints

| Method | Path | Purpose | Auth | Success | Errors |
| --- | --- | --- | --- | --- | --- |
| GET | `/health` | Liveness | none | 200 `{status:"ok"}` | — |
| GET | `/api/...` | | | | |

## Request/response schemas

### `GET /api/example`

```json
{
  "id": "uuid",
  "createdAt": "2026-01-01T00:00:00.000Z"
}
```

## Validation rules

| Field | Type | Required | Rules | Error code |
| --- | --- | --- | --- | --- |
| | | | | |

## Rate limits and idempotency

- Limit:
- Idempotency key:
- Retry policy:

## Compatibility

- Versioning strategy:
- Breaking change policy:
