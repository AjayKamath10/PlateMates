# DD-02 Data model

Target schema is spec section 9. This file records what exists.

## R0
| Table | Purpose | RLS |
|---|---|---|
| `profiles` | id (= auth user), `username` (citext, unique, `^[a-z0-9_]{3,20}$`), `display_name` (1-50), `created_at` | select/update own row; insert own row only if `signup_allowed()` |
| `signup_allowlist` | emails allowed to create a profile while signup is restricted | RLS on, **no policies** (deny-all); read only by `signup_allowed()` |

Functions (all `security definer`, `search_path = ''`, read-only): `signup_allowed()`, `is_username_available(text)`, `ping()`.

Deviations from spec section 9 profiles: columns added in R8 (avatar, bio, home city, default visibility, `is_demo`, `signup_source`).

Types: generated with `npm run types:gen` once local Supabase runs (needs Docker). Not generated yet; the R0 code uses an untyped client.
