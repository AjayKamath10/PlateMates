---
name: tdd
description: Test-driven development for Platemates. Use when implementing logic with clear inputs/outputs (parsers, ranking SQL, date rules, rate limiter, RLS policies, validation) or when asked for TDD / red-green-refactor.
---

# TDD

1. **Source the cases from the spec, not from the code.** Pull acceptance criteria (spec FRs) and the current release's exit criteria (`docs/plan/implementation-plan.md` §3.3). List cases first: happy path, boundaries, failure, and the IST day-boundary rule (A1) for any date logic.
2. **Red.** Write one failing test at the right layer:
   - Pure logic (parsers, scoring, price band, dates) -> Vitest unit.
   - SQL/RLS/RPC -> `supabase/tests/` (pgTAP or SQL scripts), see `rls-test`.
   - User flow -> Playwright in `e2e/`.
   Run it. Confirm it fails for the *expected reason*.
3. **Green.** Write the minimum code to pass. No extra features.
4. **Refactor** with tests green. Re-run the full affected suite.
5. Repeat per case. Commit at green (`test:` + `feat:`).

## Rules
- Never weaken or delete a test to make it pass. If a test is wrong, say why and fix it explicitly.
- Boundary values are mandatory (e.g. price band 299/300/700/1500, tag limit 10, rating 0.5/5).
- Fixtures use real-shaped data (Bangalore places, real-shaped Google/Zomato URLs).
- Report: cases added, which layer, pass/fail output.
