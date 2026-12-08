# Database Schema — {{PROJECT_NAME}}

> Owner: `database-engineer` · Approved by: `system-architect`

Engine: _PostgreSQL / SQLite / other_

## Entity relationship overview

```text
User 1—* Project 1—* Item
```

## Tables

### `users`

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| id | uuid | PK | |
| email | text | unique, not null | lower-cased |
| created_at | timestamptz | not null, default now() | |

## Indexes

| Table | Index | Reason |
| --- | --- | --- |
| | | |

## Migrations

```text
[ ] 001_initial.sql
[ ] 002_seed.sql
```

Commands:

```powershell
# Fill in the real command
```

## Seed data

_Demo data must be deterministic and safe to commit (no PII, no secrets)._

## Privacy and retention

- PII stored:
- Retention:
- Deletion path:
- Backup:
