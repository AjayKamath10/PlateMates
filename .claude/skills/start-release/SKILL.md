---
name: start-release
description: Kick off work on a Platemates release (R0-R16). Use when the user says "start R3", "begin release N", or asks what to do next in the plan. Argument: release number.
---

# Start release N

1. **Load context** (read, don't skim):
   - `docs/plan/implementation-plan.md`: §1.4 decisions, §1.5 (A1-A14 defaults), §2.4.1 conventions, §2.5 cross-cutting rules, and the **§3.3 section for release N**.
   - Spec FR/NFR text for every ID listed in that release (`docs/requirements/spec.md`).
   - `docs/design/` DD-02, DD-03, DD-04 if they exist; `CLAUDE.md`.
2. **Check preconditions:** previous release exited (evidence in `docs/releases/`), required sign-offs (e.g. A3 before R9), required ADRs listed under "Write before".
3. **Create branch** `rN-short-name`.
4. **Output a work outline in this order**, with the exit criteria mapped to tests:
   1. Design docs/ADRs to write or update
   2. Migrations (with RLS, design notes)
   3. Tests derived from exit criteria
   4. UI
   5. Flags/env vars introduced
   Also list explicit **deferred** items so scope is clear.
5. Ask the user to confirm the outline before writing code. If the plan has an ambiguity, ask rather than guess.
