---
name: rls-test
description: Generate positive and negative Row Level Security tests for a Platemates table or RPC from the visibility matrix (DD-03 / plan §2.3 / spec §6). Use after any migration touching tables, policies or visibility helpers.
---

# RLS tests

1. Read `docs/design/DD-03-visibility-matrix.md` (or plan §2.3 + spec §6 if absent) and the table's policies.
2. Build a fixture graph of users: owner O, friend F, non-friend N, circle-mate C (once circles exist), unfriended ex-friend X, anonymous, and (later) demo user.
3. For **each matrix row** relevant to the table, write cases in `supabase/tests/` that run **as each role via the user's JWT** (never service role):
   - Positive: who should read / insert / update / delete -> succeeds.
   - Negative: who must be denied -> zero rows or error. Denied reads must look identical to missing rows.
4. Always include:
   - Insert/update with someone else's `user_id` is rejected.
   - Direct table access and via each RPC both obey the matrix.
   - Unfriend / leave circle -> access lost immediately.
   - Storage objects (photos) follow the visit's visibility; direct path and expired signed URL fail.
   - `private` visits never visible to anyone but the owner.
5. Mark any case that is only valid after a later release (e.g. `circles`) as pending, not absent.
6. Run the suite; paste the output. Suite must be green in CI from R9.
