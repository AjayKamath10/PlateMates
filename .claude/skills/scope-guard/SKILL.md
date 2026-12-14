---
name: scope-guard
description: Compare the current diff against the active Platemates release scope and flag out-of-scope work. Use before commits/PRs, or when a session seems to be drifting. Argument: release number (optional, inferred from branch name).
---

# Scope guard

1. Determine release N from the argument or branch (`rN-...`). Read its **Included scope** and **Deferred** in plan §3.3, and spec §14 (out of scope).
2. Inspect `git diff main...HEAD` (plus uncommitted changes). Classify every changed file/feature as:
   - **In scope** (maps to a listed item / FR ID)
   - **Supporting** (needed infra: tests, types, docs the release lists)
   - **Out of scope** (belongs to a later release, spec §14, or unrequested)
3. Also flag: new dependencies not justified by the release; schema changes beyond the release's table list; flags not in plan §2.4.4; contract (destructive) migrations; missing tests/docs the release requires.
4. Report: in-scope summary, then each out-of-scope item with the release it belongs to and a recommendation (remove / move to backlog / ask user). Never delete anything without confirmation.
