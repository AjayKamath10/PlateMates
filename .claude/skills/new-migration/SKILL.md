---
name: new-migration
description: Create a Supabase SQL migration for Platemates with RLS in the same file, a design note, and expand/contract discipline. Use for any schema change.
---

# New migration

1. Create with `supabase migration new <short_name>` (forward-only; never edit an applied migration).
2. **Header comment (mandatory):**
   ```
   -- Release: RN        Requirement: FR-...
   -- Purpose:
   -- Step: expand | migrate | contract
   -- Reversal: (manual approach)
   -- Data-loss risk: none | low | requires backup
   ```
3. **Rules**
   - **Expand-only** by default: nullable columns, new tables, add-only enum values. Contract steps (drop/rename) only in a later release after the app stops using the old shape. N/N-1 compatibility: the previous app version must still work.
   - **RLS in the same migration** as each table: `enable row level security` + explicit policies. No table exists without policies, even briefly.
   - Security helpers: `security definer`, pinned `search_path`, read-only behaviour.
   - Put CHECKs on lengths per spec §9. Do **not** use `current_date` in CHECKs (A1): use a trigger with +1 day tolerance.
   - Indexes for every new query path (GiST on locations, trigram on names).
4. If risk is not "none": take a prod dump first (DD-07).
5. Apply local -> `supabase gen types typescript` (commit regenerated types) -> add RLS tests (`rls-test`) -> staging -> prod. Never skip staging.
6. Update `docs/design/DD-02-data-model.md` (and DD-03 if visibility changes).
