---
name: privacy-lint
description: Audit code for leaks of location, user identifiers or free text to logs, Sentry, Umami or storage, and for service-role misuse. Use before merging any release, and always on R10 (Near me).
---

# Privacy lint

Search the diff (or whole repo with `all`) and report file:line for each finding.

1. **Location:** lat/lng/coordinates/`radius` in `console.*`, logger calls, Sentry `setContext/setExtra/breadcrumbs`, error messages, request-logging middleware, analytics events, URLs sent to third parties other than our own server. Near me coordinates must be query-only and never stored.
2. **Identifiers & free text:** user IDs, emails, usernames, review/comment/note text in logs, Sentry payloads or Umami events. Umami events must be only the fixed list in plan §2.5.2.
3. **Sentry config:** `sendDefaultPii` off, request bodies/URLs scrubbed of query params, `beforeSend` redacts.
4. **Secrets:** `SUPABASE_SERVICE_ROLE_KEY` (or any non-`NEXT_PUBLIC_` var) referenced in client components or user-request route handlers; service-role usage outside cron/maintenance.
5. **RLS bypass:** `disable row level security`, tables without policies, `security definer` without pinned `search_path`, public storage buckets other than `avatars`.
6. **Third parties:** browser calls to Photon/Nominatim/Overpass (must go via our server); any Google API use or Google/Zomato page scraping.
7. **Public surface:** `/l/*` and OG routes exposing fields beyond the allow-list.

Output: table of findings (severity, file:line, why, fix). If none, say what was searched.
