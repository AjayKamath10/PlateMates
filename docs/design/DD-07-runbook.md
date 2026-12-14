# DD-07 Runbook (v0)

## One-time setup per environment
See `docs/SETUP.md`.

## Allow the owner to sign up (each environment)
In the Supabase SQL editor for that project:
`insert into public.signup_allowlist (email) values ('<owner email>');`

## Deploy / rollback
- PR -> Vercel preview (pointed at staging). Merge to `main` -> production deploy.
- Rollback: Vercel dashboard -> Deployments -> promote the previous deployment. Safe because schema is N/N-1 compatible (ADR-005).

## Migrations
1. `supabase migration new <name>`; write it per ADR-005.
2. Local: `npm run db:reset && npm run db:test`.
3. Staging: `npx supabase link --project-ref <staging>` then `npx supabase db push`.
4. Verify on staging, then prod: link prod, `db push`.
5. Compare schemas: `npx supabase db diff --linked` should be empty for each.

## Flags
Change the env var in Vercel (Production or Preview scope), redeploy. `SIGNUP_MODE` can be reverted the same way.

## Keep-alive
`keepalive.yml` pings `/api/health` daily. If it fails: check the Vercel deployment, check whether the Supabase project is paused (dashboard -> Restore), re-run the workflow.

## Backups
`backup.yml` daily. Download the artifact, decrypt: `gpg --output x.dump --decrypt platemates-<stamp>.dump.gpg`, restore into a scratch DB with `pg_restore`. Full restore drill is R8.

## Incident basics
Stop the bleeding with a flag/`SIGNUP_MODE`, roll back the deploy, then investigate in Sentry.
