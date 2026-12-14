---
name: exit-check
description: Verify a Platemates release against its exit criteria and record evidence. Use before merging a release or when asked "is R_ done?". Argument: release number.
---

# Exit check

1. Open the release's **Exit / verification** list in `docs/plan/implementation-plan.md` §3.3, plus the shared steps (staging first, e2e on the preview).
2. For **every criterion**, determine status with real evidence, not assumption:
   - Run the relevant test/command and capture output; or
   - Mark **manual** with exactly what the user must do/measure (real-device checks, Lighthouse, Sentry event, coverage probe).
3. Also check: spec ACs for the release's FR IDs have tests; migrations applied local/staging/prod identically; flags in `.env.example` match plan §2.4.4; `CHANGELOG.md` updated; no scope outside the release (`scope-guard`); `privacy-lint` clean.
4. Write results into `docs/releases/README.md` (row) and `docs/releases/RN.md`: criterion | status (pass / fail / manual-pending) | evidence.
5. Report a verdict: **ready / not ready**, with failing items first. Never mark pass without evidence; say so plainly when something is untested.
