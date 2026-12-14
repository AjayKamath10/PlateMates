# ADR-013: Backups on the free tier

- **Status:** accepted
- **Date:** 2026-12-14

## Context
Supabase free has no point-in-time restore (R-08). Photos in Storage are not covered by DB dumps (R-11, accepted for beta).

## Decision
- A GitHub Actions cron (`.github/workflows/backup.yml`) runs a daily `pg_dump` (custom format, `public` + `auth` schemas) against prod, encrypts it with GPG (AES256, passphrase in a secret) and stores it as an artifact for 14 days.
- On-demand dump (same workflow, `workflow_dispatch`) before any migration with data-loss risk.
- Restore drill in R8: restore the latest dump into staging and verify.
- Keep the repository **private** (or move dumps to private storage): artifacts of public repos are downloadable by anyone, and encryption is the only protection.

## Consequences
RPO is up to 24 h. Restore is manual (DD-07). Revisit photo backup before public launch (R16).
