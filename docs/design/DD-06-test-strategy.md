# DD-06 Test strategy

| Layer | Tool | Where | Covers |
|---|---|---|---|
| Unit | Vitest (`npm test`) | `lib/**/*.test.ts` | validation, parsers, scoring, sign-up gate, redirect safety |
| DB / RLS | pgTAP (`npm run db:test`, needs Docker) | `supabase/tests/` | policies, helpers, constraints; positive and negative per matrix row |
| E2E | Playwright (`npm run test:e2e`) | `e2e/` | critical flows on a mobile viewport |
| Static | ESLint, `tsc`, Prettier | CI | |

CI (`.github/workflows/ci.yml`): job `check` (format, lint, typecheck, unit, build, e2e smoke) and job `database` (local Supabase, `db lint`, pgTAP).

Spec critical flows (NFR-CQ-3), added as releases land: sign-up/onboard (R0 partial), add place via link (R6), log visit (R1), friend request -> feed (R11), Near me (R10).

Authenticated e2e needs a test user on staging; magic links are awkward to automate, so use Supabase admin-generated sessions in a Playwright setup step (to design when R1 needs it).
