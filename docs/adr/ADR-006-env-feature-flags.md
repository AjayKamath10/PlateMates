# ADR-006: Env-var feature toggles and sign-up gate

- **Status:** accepted
- **Date:** 2026-12-14

## Context
Budget is free tier, so no flag service. Flags are global (risk R-09), which is acceptable.

## Decision
- Flags are environment variables (`FEATURE_*`), read server-side via `config/`. Off = nav hidden, route 404, handlers return `FEATURE_DISABLED`. DB objects still ship (dark launch).
- Preview unfinished work on staging, where flags can differ from prod.
- Flip = change Vercel env var and redeploy. Remove each flag one release after its feature is public.
- `APP_ENV` (local/staging/production) tags telemetry and shows a banner outside production.
- `SIGNUP_MODE` (owner_only / invite_code / open) is checked at **profile creation**. **Defence in depth (R0 decision):** the app checks `SIGNUP_MODE` + `OWNER_EMAIL`, and the database independently requires the caller's JWT email to be in `signup_allowlist` (RLS insert policy). A raw API call therefore cannot bypass the gate. In R8 the allowlist rule is extended for invite codes; in R16 for `open`.

## Consequences
The owner's email is never committed: it is a Vercel/GitHub secret plus one manual `insert` into `signup_allowlist` per environment (DD-07).
