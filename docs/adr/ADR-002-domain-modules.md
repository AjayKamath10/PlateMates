# ADR-002: Domain-module structure and cross-module access rule

- **Status:** accepted
- **Date:** 2026-12-14

## Context
Plan 2.2 defines modules (platform, identity, places, visits, wishlist, map, ...). AI agents drift unless boundaries are explicit.

## Decision
Code is organised by domain under `lib/<module>/` (logic, schemas), `components/<module>/` (UI) and `app/` (routes). Config lives in `config/`. A module may read another module's data only through its RPCs/views or its exported functions, never by querying that module's tables from UI code. This keeps visibility logic in one place.

## Consequences
- Visibility rules cannot be re-implemented ad hoc in components.
- Slightly more indirection for cross-module reads, accepted for privacy safety.
- R0 modules present: `platform` (config, errors, observability), `identity` (session, signup, validation), `map` (components).
