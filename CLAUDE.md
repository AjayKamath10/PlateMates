# Platemates: instructions for coding agents

Read before any work:
- `docs/requirements/spec.md`: requirements. IDs (`FR-VIS-1`) are stable; cite them in commits/PRs.
- `docs/plan/implementation-plan.md`: release plan. **Supersedes spec §13** and applies the deltas in plan §1.4 / §1.5 (A1-A14 defaults).

## Rules
1. Work on **one release at a time** (plan §3.3). Do not add features from later releases or from spec §14.
2. Order: update design docs/ADRs listed for the release -> migrations with RLS -> tests derived from exit criteria -> UI.
3. RLS is the authorisation boundary. Every table ships with its policies in the same migration. Never disable RLS to "make it work". Never use the service-role key in client code or user-request paths.
4. Migrations: forward-only, expand -> migrate -> contract, N/N-1 compatible, tested local -> staging -> prod. Each has a design note (purpose, step, reversal, data-loss risk).
5. All OSM-ecosystem calls go through our server with cache + throttle. No Google APIs, no scraping Google/Zomato.
6. Feature flags are env vars only (ADR-006). Flag off = nav hidden, route 404, handler returns `FEATURE_DISABLED`.
7. TypeScript strict; DB types generated (`supabase gen types`), never handwritten; Zod validation at boundaries; errors use the plan §2.4.1 taxonomy.
8. Never log or send coordinates, user IDs or free text to Sentry/Umami/logs.
9. Record exit-criteria evidence in `docs/releases/`. Update `CHANGELOG.md`.
10. Conventional commits (`feat:`, `fix:`, `docs:`, `chore:`, `test:`), referencing FR IDs where relevant.

## Layout (created from R0)
`/app` routes · `/components` · `/lib` (supabase, osm, import, validation) · `/config` · `/supabase/{migrations,tests}` · `/e2e` · `/docs`

## Next.js note
This project uses a Next.js version newer than most training data (v16: `middleware` is now `proxy.ts`, `cookies()`/`searchParams` are async). Read the relevant guide in `node_modules/next/dist/docs/` before using an API. See also `AGENTS.md`.

## Commands
`npm run dev|build|lint|typecheck|test|test:e2e|format` � `npm run db:start|db:reset|db:test|types:gen` (Docker needed for db:*).
