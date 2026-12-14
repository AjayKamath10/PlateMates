# DD-01 System overview

Source of truth for the architecture is plan section 2.1-2.2. R0 status:

| Module | R0 contents |
|---|---|
| platform | `config/env.ts`, `config/external-services.ts`, `lib/errors.ts`, `lib/observability`, `proxy.ts`, env banner |
| identity | magic-link login, `/auth/callback`, `/auth/signout`, onboarding, `lib/identity/*`, profile validation |
| map | `/map` shell (MapLibre, lazy-loaded) |
| ops | `/api/health`, keep-alive and backup workflows |

Request flow: browser -> Next.js (proxy refreshes session, redirects signed-out users) -> server components/actions use the user's JWT -> Supabase (RLS). Third-party place data will go through our server only (from R2).

Tiles: OpenFreeMap loaded directly by the browser. Sentry and Umami are loaded directly by the browser too.
