# ADR-005: Migration policy

- **Status:** accepted
- **Date:** 2026-12-14

## Decision
1. Forward-only versioned SQL migrations in `supabase/migrations`.
2. Every migration runs local -> staging -> prod, never skipping staging.
3. Expand -> migrate -> contract. Expand adds nullable columns/tables/enum values; contract (drop/rename) happens only in a later release after the app stops using the old shape.
4. Schema N must work with app versions N and N-1, so an instant Vercel rollback is always safe.
5. Each migration starts with a header: release/requirement, purpose, step, reversal, data-loss risk.
6. A prod dump is taken before any migration whose data-loss risk is not "none".
7. Enum changes are add-only. RLS policies ship in the same migration as their table.

## Consequences
Rollback means redeploying the previous app, not reversing SQL. Destructive cleanups are deliberate, batched, and preceded by a fresh dump.
