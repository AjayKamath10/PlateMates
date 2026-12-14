# Platemates

*Share your foodprint.*

A mobile-first PWA where friends log restaurants, keep a to-try list, see everything on a map, and find what their friends recommend near them.

**Status:** pre-build. Requirements and plan are done; implementation starts at Release 0.

## Stack
Next.js (App Router, TypeScript strict) · Supabase (Postgres + PostGIS, Auth, Storage, RLS) · MapLibre + OpenFreeMap · Tailwind + shadcn/ui · TanStack Query · Vitest + Playwright · Sentry + Umami · Vercel

## Documentation
| Doc | Purpose |
|---|---|
| [Requirements spec](docs/requirements/spec.md) | What to build (FR/NFR IDs, data model, visibility rules) |
| [Implementation plan](docs/plan/implementation-plan.md) | 17 small releases (R0-R16), risks, design docs/ADRs per release. Supersedes spec §13 |
| [Design docs](docs/design/README.md) | Living DD-01..DD-08 |
| [ADRs](docs/adr/README.md) | Architecture decision records |
| [Release log](docs/releases/README.md) | Evidence per release (DD-08) |
| [CLAUDE.md](CLAUDE.md) | Standing rules for AI coding agents |

## Working agreement
- One release per branch/PR/agent session, named `rN-short-name`.
- Order within a release: design docs/ADRs -> migrations with RLS -> tests from exit criteria -> UI.
- Every migration goes local -> staging -> prod. Expand/contract only.
- Merge only when every exit criterion has evidence in the release log.

## Getting started
Not yet applicable. Release 0 creates the app, Supabase projects and CI. Copy `.env.example` to `.env.local` when it does.
