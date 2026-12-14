# Setup checklist (Release 0)

Code is ready; these steps need your accounts. Order matters.

## 1. Accounts
- [ ] **Supabase**: create two projects, `platemates-staging` and `platemates-prod` (region: Mumbai/ap-south-1 if offered). Confirm the free plan allows both (risk R-07). If not, tell me and we fall back to local-only staging.
- [ ] **Vercel**: import the GitHub repo. Production branch `main`.
- [ ] **Sentry**: one project (Next.js). Copy the DSN.
- [ ] **Umami** (Umami Cloud free, or self-host): create a website, copy the website id and script URL.

## 2. Supabase (both projects)
- [ ] Auth -> URL configuration: Site URL = the deployment URL; add Redirect URL `<url>/auth/callback` (staging: also the Vercel preview wildcard, e.g. `https://*-<team>.vercel.app/auth/callback`; local: `http://localhost:3000/auth/callback`).
- [ ] Auth -> Providers: Email enabled (magic link). Google comes in R8.
- [ ] Apply the migration: `npx supabase login`, `npx supabase link --project-ref <ref>`, `npx supabase db push` (staging first, then prod).
- [ ] SQL editor: `insert into public.signup_allowlist (email) values ('<your email>');` (per project).
- [ ] Note per project: URL, anon key, and (prod) the session-pooler DB connection string.

## 3. Vercel env vars
| Var | Production | Preview (staging) |
|---|---|---|
| `APP_ENV` | production | staging |
| `SIGNUP_MODE` | owner_only | owner_only |
| `OWNER_EMAIL` | your email | your email |
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | prod project | staging project |
| `CRON_SECRET` | random string | random string |
| `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_AUTH_TOKEN` (optional, source maps) | set | set |
| `NEXT_PUBLIC_UMAMI_WEBSITE_ID`, `NEXT_PUBLIC_UMAMI_SRC` | set | leave unset |

Never set `SUPABASE_SERVICE_ROLE_KEY` in Vercel for R0; nothing uses it yet.

## 4. GitHub
- [ ] Repo secrets: `PROD_APP_URL` (e.g. `https://platemates.vercel.app`), `CRON_SECRET` (same as prod), `PROD_DATABASE_URL`, `BACKUP_PASSPHRASE` (long random; store it in a password manager).
- [ ] **Make the repo private** (or accept that encrypted backup artifacts are downloadable by anyone; see ADR-013).
- [ ] Branch protection on `main`: require the `check` and `database` jobs.
- [ ] Run the *Keep-alive* and *Daily DB backup* workflows once manually (Actions -> Run workflow).

## 5. Local development (optional, needs Docker Desktop)
`cp .env.example .env.local`, `npm run db:start`, copy the printed URL/anon key into `.env.local`, then `npm run dev`. `npm run db:test` runs the pgTAP tests.

## 6. R0 exit evidence to collect (record in `docs/releases/R0.md`)
PR preview deploys against staging; merge deploys prod; schema identical in both; a thrown test error appears in Sentry tagged with env + release; Umami shows pageviews; a second email cannot finish onboarding on prod; keep-alive and backup each ran once.
