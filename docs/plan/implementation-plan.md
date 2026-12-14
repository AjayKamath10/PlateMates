# Platemates: Phased Implementation & Design Plan

**Version:** 1.0
**Date:** 14 Dec 2026
**Owner:** Ajay V Kamath
**Product:** Platemates: *Share your foodprint.*
**Input:** `Platemates-Requirements-Spec.md` v1.0 (referred to as *the spec*; IDs like `FR-VIS-1` point into it)
**Nature of this document:** design and planning only. It contains no implementation code. Where it describes schema, APIs or behaviour, it does so structurally, for the coding agent to implement.

> **Supersedes spec §13 (Build order).** The spec's 10 build phases are replaced by the 17 small releases in §3. Everything else in the spec still stands, except the deltas listed in §1.4.

---

## 1. Scope & Assumptions Summary

### 1.1 Core goals (from the spec)
| Goal | Summary | How this plan serves it |
|---|---|---|
| G1 | Portfolio-grade full-stack app: clean architecture, RLS-based security, good UX | ADRs, staged environments, RLS test suite, observability from Release 0 |
| G2 | Log a visit in < 60 s | The basic "log a visit" flow ships in Release 1 and is measured from then on |
| G3 | "What do my friends recommend near me?" in one tap | Near me ships in Release 10, the closed-beta gate |
| G4 | Data model ready for non-restaurant places | `place_category` enum and config-driven OSM filters from Release 1 |

### 1.2 Functional scope (condensed)
- **Capture:** places from OSM search, manual pin, Google Maps/Zomato links. Visits with overall + aspect ratings, dishes, photos, tags, price, repeat visits.
- **Plan:** personal wishlist, shared circle wishlists, curated lists (publishable).
- **See:** map with layers and filters, list view, place page with "who's been here".
- **Social:** mutual friends, circles, feed, reactions, comments, in-app notifications.
- **Discover:** Near me friend picks, ranked by rating, recency and distance.
- **Platform:** installable PWA with share target. Demo account.

### 1.3 Non-functional scope (condensed)
Every table protected by RLS · p95 < 300 ms for map/near/feed queries · LCP < 2.5 s on mid-range Android over 4G · WCAG 2.1 AA · OSM-ecosystem etiquette (proxy, cache, throttle, attribution) · TypeScript strict, generated DB types, Vitest + Playwright + RLS tests.

### 1.4 Decisions from this round, and the spec changes they cause
| # | Decision | Spec impact (update the spec when Release 0 lands) |
|---|---|---|
| P1 | Plan delivered as Markdown | None |
| P2 | Rollout audience: **owner only (dogfood) → closed friends beta (~10–20) → public** | Adds sign-up modes (§2.6.5) and three named milestones (§3.1) |
| P3 | Ordering: **solo-useful first**, social after | Replaces spec §13 phase order |
| P4 | Environments: local + **separate staging Supabase project** + prod | NFR-OPS-2 gains a staging environment |
| P5 | Feature gating: **env-var toggles only** (no flag service, no per-user flags) | New ADR-006. Per-user preview happens on staging, not prod |
| P6 | Near me & map "Friends' picks" layer: **friends only**. Circle-only content stays inside the circle page | FR-NEAR-2 and FR-MAP-1 change: drop "circle member" from candidate visits. Spec §15 Q2 is resolved |
| P7 | Budget: **free tiers only** (Vercel Hobby + Supabase Free) | NFR-OPS-4 becomes a requirement (keep-alive). Backups via scheduled logical dumps (no paid point-in-time restore) |
| P8 | Observability: **Sentry + Umami** | NFR-OPS-3 resolved to Umami |

### 1.5 Ambiguities and spec defects needing sign-off before build
Each item has a **proposed default**. If you don't object, the plan assumes that default.

| ID | Issue found in spec | Why it matters | Proposed default | Blocks release |
|---|---|---|---|---|
| A1 | **Date check in UTC.** Spec §9 checks `visited_on <= current_date` in the database. The DB runs in UTC, but users are in IST (UTC+5:30), so between 00:00 and 05:30 IST "today" is rejected as a future date. Also, database CHECK constraints should not depend on the current date | Users will hit failed saves on late-night visits | Validate "not in the future" in the app using the device's timezone, with a +1 day tolerance at DB level (enforced via a trigger, not a CHECK) | R1 |
| A2 | **"Friend pick" has two thresholds.** The glossary says overall ≥ 4.0; FR-NEAR-2 says ≥ 3.5 or would-recommend | Inconsistent results between map badge and Near me | Single definition everywhere: **≥ 3.5 OR would_recommend** | R10 |
| A3 | **Where circle content appears after P6.** P6 makes Map/Near me friends-only. What about the feed, "who's been here", and profiles? | Defines the visibility matrix | **Friends-only:** global Map layer, Near me. **Includes circle content:** circle pages, main feed (with circle chips), place page "who's been here" (labelled with circle name), profile (FR-AUTH-3 AC1 unchanged) | R9, R13 |
| A4 | **Env-var flags are global.** You can't show an unfinished feature only to yourself on prod | Affects how you dogfood | Preview unfinished work on **staging**. Prod flags flip only when a feature is beta-ready | R0 |
| A5 | **Gating the closed beta.** The spec has no sign-up restriction | Needed for "friends beta" | `SIGNUP_MODE` env var: `owner_only` → `invite_code` → `open` (§2.6.5) | R8 |
| A6 | **Unpublished public lists may stay cached.** FR-LST-2 AC2 requires an immediate 404 after unpublishing, but CDN/ISR caching can serve stale pages | Privacy | Public list pages render dynamically (no static caching) or are revalidated on unpublish. ADR-012 decides | R15 |
| A7 | **OSM licence (ODbL) share-alike.** We store OSM-derived rows in `places`. That's fine for display with attribution, but if the database were ever redistributed, share-alike would apply | Legal hygiene, low risk | Attribution everywhere. Never export or redistribute the `places` table. Record this in ADR-003 | R2 |
| A8 | **Storage quota on the free tier.** Photos (≤ 8 per visit at ~500 KB each) can fill the free storage quota during public launch | Cost/limit | Cap at **4 photos per visit at public launch** (spec says 8). Monitor usage. Verify current free-tier quotas at R0 | R5 |
| A9 | **Account deletion while you own a circle.** `circles.owner_id` has no delete rule | Deletion may fail | Ownership transfers before profile deletion, in the same transaction. Empty circles are deleted | R8 / R13 |
| A10 | **Rate limiting on serverless.** In-memory counters don't work across Vercel serverless instances, and there's no Redis on the free plan | NFR-SEC-4 compliance | Fixed-window counter table in Postgres (ADR-011) | R2 |
| A11 | **Dish-name autocomplete could leak private visits.** FR-VIS-2 AC1 sources names from other users' visits | Privacy | Suggestions come only from visits the viewer can see (RPC with visibility check) | R5 |
| A12 | **Demo account on prod** touches real data surfaces (feed, friend search) | Privacy/abuse | Demo users are flagged `is_demo` and isolated: not searchable, can't friend real users, and real users can't find them | R16 |
| A13 | Spec §11 `get_feed` signature differs from §9's (scope parameter) | Contract clarity | Use §9's version (with `scope`). Fix §11 | R11 |
| A14 | ~~App name is a placeholder~~ **Resolved (14 Dec 2026):** name **Platemates**, tagline **"Platemates: Share your foodprint."** | Domain, PWA manifest, OG images, landing page | Use the name and tagline from R0 (landing/title) and R6 (manifest, icons). Still to do: check domain/trademark availability before R6 | R6 |

**Sign-off ask:** confirm or override A1–A14. Everything else in the spec is treated as approved.

---

## 2. Target Architecture & Design Documents

### 2.1 System context and boundaries

```
                    ┌─────────────────────────── Trust boundary: our system ───────────────────────────┐
 Member (browser/   │                                                                                  │
 installed PWA) ────┼──► Next.js app on Vercel (UI + server route handlers)                            │
 Visitor (public    │         │  user JWT                       │  server-only secrets                  │
 list link) ────────┼──►      ▼                                 ▼                                       │
                    │   Supabase: Postgres (+PostGIS, pg_trgm, citext) · Auth · Storage · Cron          │
                    │         ▲ RLS is the authorisation boundary for ALL user data                     │
                    └─────────┼────────────────────────────────────────────────────────────────────────┘
                              │ (server-side only, cached + throttled)
          External, untrusted: Photon · Nominatim · Overpass · Google/Zomato redirect hosts (allow-listed)
          External, client-direct: OpenFreeMap vector tiles · Sentry · Umami
```

**Boundary rules**
1. **Authorisation lives in Postgres (RLS + SQL helpers).** The Next.js server is *not* a trusted bypass. Route handlers use the caller's JWT. The service-role key is used only by cron/maintenance jobs (demo reset, cache cleanup, storage cleanup).
2. **All third-party place-data calls go through our server.** The browser never calls Photon, Nominatim or Overpass directly.
3. **Public, unauthenticated surface** = landing page + `/l/[slug]` public lists + OG images. Nothing else.

### 2.2 Components and modules

The app is organised by domain. Each module owns its routes, UI components, validation schemas and DB objects.

| Module | Responsibility | Owns (DB) | Depends on | First release |
|---|---|---|---|---|
| **platform** | Config, env flags, error handling, telemetry, layout, nav, PWA shell | none | none | R0 |
| **identity** | Auth, onboarding, profile, settings, sign-up modes, account deletion | profiles | platform | R0 |
| **places** | Search proxy, OSM upsert, manual add, dedupe, link import, place page | places, osm_cache, rate_limits | identity | R1 |
| **visits** | Log/edit/delete, ratings, tags, dishes, photos, history | visits, visit_tags, tags, dishes, photos, visit_circles | places | R1 |
| **wishlist** | Personal and circle wishlists, auto-done | wishlist_items | places, visits | R3 |
| **map** | MapLibre rendering, layers, clustering, bbox loading, filters, list view | none (reads via RPC) | places, visits, wishlist | R0 (shell), R1 |
| **social-graph** | Friend search, requests, invite links, visibility helpers | friendships | identity | R9 |
| **discovery** | Near me ranking, "who's been here" aggregation | none (RPCs) | social-graph, visits | R9 |
| **feed** | Activity feed, reactions, comments | reactions, comments | social-graph, visits | R11 |
| **notifications** | Trigger-generated in-app notifications | notifications | feed, social-graph | R11 |
| **circles** | Circle lifecycle, membership, circle feed/map/wishlist tabs | circles, circle_members | social-graph | R13 |
| **lists** | Curated lists, publish, public SSR page, OG images | lists, list_items | places | R15 |
| **ops** | Keep-alive, backups, cache/notification pruning, demo reset | none | all | R0 → R16 |

**Dependency rule:** a module may read another module's data only via its RPCs or views, never by reaching into its tables from UI code. This keeps visibility logic in one place.

### 2.3 Data model, described conceptually

The spec's §9 is the target schema. This plan adds **when** each entity appears and the **schema changes** introduced by the decisions above.

| Domain | Entities | Introduced | Notes / changes vs spec |
|---|---|---|---|
| Identity | profile | R0 (minimal: username, display name), R8 (bio, avatar, home city, default visibility, deletion) | Add `signup_source` (owner/invite/open) for beta analytics |
| Access | **invite_codes** *(new)* | R8 | Code, created_by, max_uses, used_count, expires_at. Supports `SIGNUP_MODE=invite_code` (A5) |
| Places | place, osm_cache | R1 (manual places), R2 (OSM + cache) | `category` enum from day one (G4) |
| Ops | **rate_limits** *(new)* | R2 | Key (user + action + window start), count. Pruned daily (A10) |
| Visits | visit (core fields) | R1 | Core: place, date, overall rating, review, visibility (`private` only until R9) |
| Visits | aspect ratings, would_recommend, price, tags, visit_tags | R4 | **Expand-only** migration: nullable columns added to visit |
| Visits | dishes, photos | R5 | Storage bucket + storage policies in the same release |
| Wishlist | wishlist_item (personal) | R3 | Circle variant (`circle_id`) added in R14 via expand migration |
| Social | friendship | R9 | `blocked` enum value reserved, not used |
| Social | reactions, comments | R11, R12 | |
| Notifications | notification | R11 | Triggers added per release as new event types appear |
| Circles | circle, circle_member, visit_circles | R13 | `visit_visibility` gains `circles` in R13 (enum expand) |
| Lists | list, list_item | R15 | |

**Visibility enum evolution (expand-only):**
R1 `private` (single-user phase) → R9 add `friends` (and the default becomes `friends` for new visits) → R13 add `circles`.
Existing private visits stay private. No backfill changes anyone's data.

**Visibility matrix (authoritative after A3/P6 sign-off)**

| Surface | Own | Friends' `friends` visits | Circle-mates' `circles` visits | `private` (others) |
|---|---|---|---|---|
| Map: My layers | ✔ | none | none | ✘ |
| Map: Friends' picks layer | none | ✔ | ✘ (P6) | ✘ |
| Near me | flag "visited" | ✔ | ✘ (P6) | ✘ |
| Place page: who's been here | ✔ (my history) | ✔ | ✔ labelled with circle | ✘ |
| Main feed | ✘ | ✔ | ✔ (chip per circle) | ✘ |
| Circle page (feed/map/wishlist) | ✔ if shared to circle | ✔ if shared to circle | ✔ | ✘ |
| Profile `/u/x` | ✔ | ✔ | ✔ only circles shared with viewer | ✘ |
| Public list | author's own star rating only | ✘ | ✘ | ✘ |

### 2.4 Interface contracts

#### 2.4.1 Contract conventions (all RPCs and route handlers)
- **Inputs** validated twice: by shared validation schemas in the app (shared by client and server) and by DB constraints.
- **Pagination:** keyset (cursor = `created_at` + `id`), never offset.
- **Errors:** one error envelope for route handlers, with a stable `code` from this taxonomy:

| Code | Meaning | Client behaviour |
|---|---|---|
| `VALIDATION_FAILED` | Bad input, with field-level details | Inline field errors |
| `UNAUTHENTICATED` | No or expired session | Redirect to login, keep return URL |
| `FORBIDDEN` | RLS denied / not a member | Generic "not available" (never reveal that the resource exists) |
| `NOT_FOUND` | Missing, or hidden by RLS | Same UI as FORBIDDEN |
| `CONFLICT` | Duplicate (e.g. wishlist item, username) | Offer the existing item |
| `RATE_LIMITED` | Over a NFR-SEC-4 limit; includes retry-after | Toast + disable for retry-after |
| `UPSTREAM_UNAVAILABLE` | Photon/Overpass/Nominatim down or slow | Degrade: show DB-only results + manual add |
| `FEATURE_DISABLED` | Env flag off | Route acts as 404 |

- **Idempotency:** create actions triggered from flaky mobile networks (log visit, add wishlist, react) carry a client-generated id so retries don't duplicate.

#### 2.4.2 Server route handlers (Next.js)
| Contract | Input | Output | Release |
|---|---|---|---|
| Place search | query text (≥ 2 chars), lat/lng bias, limit | Merged candidates, each tagged `db` or `osm`, with distance and an "already on Platemates" flag | R2 |
| Resolve OSM place | OSM type + id | Our place id (upserted) | R2 |
| Import link | URL | Status `matched` / `new` / `needs_pin`, parsed name/coordinates/locality, candidate list | R6 |
| OSM restaurants in viewport | Bounding box, zoom (≥ 15) | GeoJSON features | R7 |
| Public list OG image | List slug | Image | R15 |
| Ops: keep-alive / health | none (secret header for cron) | DB reachability, version | R0 |

#### 2.4.3 Database RPCs
| RPC | Purpose | Visibility rule applied | Release |
|---|---|---|---|
| search_places_local | Trigram + distance search over our places | Places are public to members | R2 |
| find_duplicate_places | Same-name places within 150 m | none | R1 |
| places_in_bbox | Map pins and aggregates for a layer set + filters | Own layers; friends layer = friends only (P6) | R1 (own), R10 (friends) |
| my_place_history | My visits to a place, with rating deltas | Own | R4 |
| dish_suggestions | Dish names at a place | Visible visits only (A11) | R5 |
| are_friends / is_circle_member / can_view_visit | Security helpers used by RLS | Implements §2.3 matrix | R9 / R13 |
| place_friend_summary | Who's been here, aggregates, top dishes, wishlist count | Matrix row "place page" | R9 |
| friend_picks_near | Ranked friend picks | Friends only (P6), latest visit per friend | R10 |
| get_feed | Unified feed with scope (all / friends / circle) | Matrix row "main feed" | R11 |

#### 2.4.4 Configuration & flags contract (ADR-006)
| Env var | Values | Purpose | Introduced |
|---|---|---|---|
| `APP_ENV` | local / staging / production | Telemetry tagging, banner on staging | R0 |
| `SIGNUP_MODE` | owner_only / invite_code / open | Beta gating (A5) | R0 (owner_only), R8 |
| `FEATURE_OSM_SEARCH` | on/off | Kill switch for upstream calls; off = DB + manual add only | R2 |
| `FEATURE_LINK_IMPORT` | on/off | | R6 |
| `FEATURE_PHOTOS` | on/off | Kill switch if storage nears quota (A8) | R5 |
| `FEATURE_SOCIAL` | on/off | Friends, who's been here, friends layer | R9 |
| `FEATURE_NEAR_ME` | on/off | | R10 |
| `FEATURE_FEED` | on/off | Feed, reactions, comments, notifications | R11 |
| `FEATURE_CIRCLES` | on/off | | R13 |
| `FEATURE_PUBLIC_LISTS` | on/off | Off = all `/l/*` return 404 (privacy kill switch) | R15 |
| `FEATURE_DEMO` | on/off | | R16 |
| `LIMIT_*` | numbers | Rate limits, photo cap, circle caps | R2 onward |

**Flag semantics:** a flag that is off hides navigation, makes routes 404, and makes route handlers return `FEATURE_DISABLED`. The **database objects still ship** (dark launch). This is safe because RLS still governs them and nothing in the UI calls them. Flags are flipped by changing a Vercel env var and redeploying (minutes). Each flag is removed one release after its feature reaches public (contract step).

### 2.5 Cross-cutting concerns

#### 2.5.1 Authentication & authorisation
- Supabase Auth: magic link from R0, Google OAuth added in R8.
- Onboarding gate: any signed-in user without a completed profile is routed to onboarding (FR-AUTH-2 AC2).
- `SIGNUP_MODE` is checked at **profile creation** (server-side), not only in the UI, so a raw OAuth sign-in can't bypass it.
- Authorisation: RLS on every table from its first migration. Security helpers run with elevated rights, a pinned search path, and **read-only** behaviour. A **visibility test suite** (positive and negative cases for every row of the §2.3 matrix) runs in CI from R9.

#### 2.5.2 Observability
| Signal | Tool | What | From |
|---|---|---|---|
| Errors | Sentry (client + server) | Unhandled errors, route handler failures, upstream timeouts; tagged by `APP_ENV` + release version | R0 |
| Product analytics | Umami | Page views + a small, fixed event list: `visit_logged`, `place_added(source)`, `wishlist_added`, `link_import(result)`, `friend_request_sent/accepted`, `near_me_viewed(result_count bucket)`, `list_published`, `pwa_installed`. **No coordinates, no user IDs, no free text** | R0 (pageviews), events per release |
| Upstream health | Structured server logs + Sentry breadcrumbs | Latency and error rate per external provider, cache hit ratio | R2 |
| DB performance | Supabase query performance dashboard | Monthly check of p95 for the heavy RPCs vs NFR-PERF-2/3 | R10 onward |
| Uptime | Scheduled keep-alive (GitHub Actions cron or Vercel cron) hitting the health contract | Prevents free-tier pause; alerts on failure | R0 |

**G2 metric:** time from opening "log visit" to save is recorded as an Umami event property bucket (<30 s / 30–60 s / >60 s).

#### 2.5.3 Error handling & degradation
- Uses the error taxonomy in §2.4.1.
- **Graceful degradation order for place search:** our DB → Photon → Overpass → manual add. Any upstream failure falls through silently with a "Can't find it? Add manually" path.
- **Map:** tile failure shows a retry banner. Pins still render on an empty basemap.
- **Photos:** upload failures don't block saving a visit. The visit saves, and failed photos show "retry upload".
- **Offline:** shell-only banner (spec FR-PWA-1). Form drafts autosave locally (FR-VIS-1 AC3).

#### 2.5.4 Migrations & data evolution (ADR-005)
1. **Forward-only, versioned migrations.** Every migration runs on **local → staging → prod**, in that order. Staging is never skipped.
2. **Expand → migrate → contract.**
   - *Expand:* add nullable columns/tables/enum values. Old app versions keep working.
   - *Migrate:* backfill (if any) in a separate, re-runnable step.
   - *Contract:* drop/rename only in a **later** release, after the app no longer uses the old shape.
3. **N/N-1 compatibility:** schema version N must work with app versions N and N-1, so an instant Vercel rollback never breaks against the new schema.
4. **Each migration's design note** states: purpose, the expand/contract step, the manual reversal approach, and data-loss risk (none / low / requires backup).
5. **Pre-prod backup** before any migration with data-loss risk ≠ none (see 2.5.6).
6. **Enum changes** (visibility, place category) are add-only.
7. **RLS policies ship in the same migration as their table.** No table exists without policies, even for a moment.

#### 2.5.5 Environments & release mechanics
| Env | Supabase | Vercel | Data | Purpose |
|---|---|---|---|---|
| Local | CLI/Docker | dev server | Seed | Agent development |
| Staging | Free project #1 | Preview deployments (one per pull request, pointed at staging) | Seed + demo world | Verify migrations, preview unreleased features (flags on) |
| Production | Free project #2 | Production deployment | Real | Owner → beta → public |

*Verify at R0 that the free plan still allows two active projects; if not, staging falls back to local-only with a pre-prod checklist (risk R-07).*

**Release definition:** a release = a merged set of changes + its migrations applied to prod + its flag(s) turned on (or left off for a dark launch) + release notes in `CHANGELOG.md` + a git tag. Target cadence: **one release every few days**. Each release is small enough to review in one sitting.

#### 2.5.6 Backups & recovery (free tier)
- Scheduled **daily logical dump** of the prod database (schema + data) to private, access-controlled storage, plus an **on-demand dump before risky migrations**. Retain 14 days.
- **Restore drill** once in R8, before real users arrive: restore the latest dump into staging and verify it.
- Storage objects (photos) are not covered by DB dumps. Accept the risk for the beta. Revisit before public (R-11).

#### 2.5.7 Sign-up modes (beta gating)
- `owner_only`: only the owner's email can create a profile (R0–R7).
- `invite_code`: a profile requires a valid invite code. The owner mints codes; each user can share N codes (R8–R15).
- `open`: anyone (R16+).
Invite codes are separate from circle invite codes and friend invite links.

#### 2.5.8 Security baseline
SSRF allow-list for link import (FR-PLC-2 AC3) · Postgres-backed rate limiting (ADR-011) · strict content security policy allowing only our tile, Sentry and Umami hosts · private photo bucket with short-lived signed URLs · the service-role key only in server-side env vars, never available to the browser · dependency update bot.

### 2.6 Design documents & ADRs: what to author before each release

**Living design documents** (in `/docs/design`, updated as releases land):

| Doc | Contents | First authored |
|---|---|---|
| DD-01 System Overview | §2.1–2.2 of this plan, kept current | R0 |
| DD-02 Data Model | Entity diagram, table purposes, release-introduced column, retention | R0, updated every schema release |
| DD-03 Visibility & Privacy Matrix | §2.3 matrix + test case list | R1 (private only), major update R9, R13 |
| DD-04 Interface Contracts | §2.4 RPC and route-handler contracts, error taxonomy | R1 |
| DD-05 UX Flows | Per-release flow sketches (screens, states, empty/error states) | Per release |
| DD-06 Test Strategy | Unit/RLS/e2e layers, fixtures, the critical e2e flows | R0 |
| DD-07 Runbook | Deploy, rollback, flag flip, migration, backup/restore, keep-alive, incident steps | R0, updated R8, R16 |
| DD-08 Release Log | Release → scope → flags → migrations → verification evidence | R0 |

**Architecture Decision Records** (one page each: context, options, decision, consequences):

| ADR | Decision to record | Write before |
|---|---|---|
| ADR-001 | Single Next.js app + Supabase, with RLS as the authorisation boundary | R0 |
| ADR-002 | Domain-module structure & cross-module access rule | R0 |
| ADR-005 | Migration policy: expand/contract, N/N-1, staging-first | R0 |
| ADR-006 | Env-var feature toggles, dark launch, flag lifecycle | R0 |
| ADR-013 | Backups on free tier (logical dumps, restore drill) | R0 |
| ADR-004 | Map stack: MapLibre + OpenFreeMap, clustering approach, bbox loading | R1 |
| ADR-003 | Place-data provider strategy (Photon/Overpass/Nominatim), caching, ODbL (A7) | R2 |
| ADR-011 | Rate limiting on serverless via Postgres counters | R2 |
| ADR-008 | Photo pipeline: client compression, private bucket, signed URLs, quotas (A8) | R5 |
| ADR-007 | Link import: URL-only parsing, redirect allow-list, no scraping | R6 |
| ADR-014 | Sign-up modes & invite codes | R8 |
| ADR-010 | Visibility helpers & enforcement (rewrites ADR-001 consequences for the social graph) | R9 |
| ADR-015 | Near me ranking formula, friend-pick definition (A2), tuning knobs | R10 |
| ADR-009 | Feed computed on read (no fan-out) + when to revisit | R11 |
| ADR-016 | Circle visibility semantics (A3, P6) | R13 |
| ADR-012 | Public list rendering, caching and data exposure (A6) | R15 |
| ADR-017 | Demo-account isolation (A12) | R16 |

---

## 3. Feature Prioritisation & Release Roadmap

### 3.1 Prioritisation framework

Features were ordered with four rules, applied in order:

1. **Hard dependencies first:** e.g. places before visits, the friend graph before Near me.
2. **Solo-useful before social (P3):** the app must be worth using alone before friends arrive. That's also the fastest feedback loop, since you are the first user.
3. **Value ÷ (risk × effort):** within what is unblocked, ship high-value, low-risk slices first.
4. **De-risk early:** unknowns (OSM coverage in Bangalore, map performance, RLS complexity) get their thinnest slice early, so surprises surface before they're expensive.

**Scoring (1 = low, 3 = high)**

| Feature | Value | Risk | Effort | Depends on | Release |
|---|---|---|---|---|---|
| Walking skeleton (auth, DB, map shell, CI, envs) | 2 | 2 | 2 | none | R0 |
| Manual place + basic visit + my pins | 3 | 1 | 2 | R0 | R1 |
| OSM search | 3 | **3** (coverage, upstream limits) | 2 | R1 | R2 |
| Personal wishlist | 3 | 1 | 1 | R1 | R3 |
| Rich ratings, tags, history | 2 | 1 | 2 | R1 | R4 |
| Dishes + photos | 2 | 2 (storage, privacy) | 2 | R4 | R5 |
| Link import + installable PWA + share target | 3 | 2 | 2 | R2 | R6 |
| Map filters + list view | 2 | 1 | 2 | R4 | R7 |
| Beta readiness (OAuth, settings, deletion, invites, backups) | 3 (gate) | 2 | 2 | R0 | R8 |
| Friends + visibility | 3 | **3** (privacy) | 3 | R8 | R9 |
| Friends on map + Near me | 3 (core promise) | 2 | 2 | R9 | R10 |
| Feed + reactions + notifications | 2 | 1 | 2 | R9 | R11 |
| Comments + "want to go" | 2 | 1 | 1 | R11 | R12 |
| Circles core | 2 | 2 (visibility expansion) | 3 | R9 | R13 |
| Circle wishlists + circle map | 2 | 1 | 2 | R13, R3 | R14 |
| Public lists | 2 | 2 (public exposure) | 2 | R1 | R15 |
| Public launch hardening + demo | 3 (gate) | 2 | 2 | all | R16 |

**Milestones**

| Milestone | After release | Audience | Entry criteria |
|---|---|---|---|
| **M-A: Solo dogfood** | R7 | Owner only | You use it for every restaurant visit for 2 weeks; G2 logging-time target met in > 80% of visits |
| **M-B: Closed friends beta** | R10 | ~10–20 invited friends | Visibility test suite green; restore drill passed; Near me returns useful picks in your area |
| **M-C: Public launch** | R16 | Anyone | All MUST requirements met; perf/a11y budgets met; demo account live |

### 3.2 Release overview

| R | Name | Audience on release | Main flag(s) | Schema change |
|---|---|---|---|---|
| 0 | Walking skeleton | Owner | none | Profiles (minimal) |
| 1 | First visit on the map | Owner | none | Places (manual), visits (core) |
| 2 | Find real restaurants | Owner | FEATURE_OSM_SEARCH | osm_cache, rate_limits |
| 3 | My to-try list | Owner | none | wishlist (personal) |
| 4 | Richer ratings & history | Owner | none | Expand visits, tags |
| 5 | Dishes & photos | Owner | FEATURE_PHOTOS | dishes, photos, bucket |
| 6 | Capture from anywhere | Owner | FEATURE_LINK_IMPORT | Place source fields |
| 7 | Filtered map & list view | Owner | none | none (RPC change) |
| **M-A** | | | | |
| 8 | Beta readiness | Owner (+ restore drill) | SIGNUP_MODE | invite_codes, profile expand |
| 9 | Friends | Owner + 1–2 trusted testers | FEATURE_SOCIAL | friendships, visibility `friends`, helpers |
| 10 | Friend picks near me | **Closed beta opens** | FEATURE_NEAR_ME | none (RPCs) |
| **M-B** | | | | |
| 11 | Feed & reactions | Beta | FEATURE_FEED | reactions, notifications |
| 12 | Comments & "want to go" | Beta | (FEATURE_FEED) | comments |
| 13 | Circles | Beta | FEATURE_CIRCLES | circles, members, visibility `circles` |
| 14 | Circle wishlists & map | Beta | (FEATURE_CIRCLES) | Expand wishlist |
| 15 | Public lists | Beta | FEATURE_PUBLIC_LISTS | lists, list_items |
| 16 | Public launch | **Public** | SIGNUP_MODE=open, FEATURE_DEMO | Demo isolation |
| **M-C** | | | | |

### 3.3 Release details

Shared rollback steps for **every** release (not repeated below):
- App: Vercel instant rollback to the previous deployment. This is safe because of N/N-1 schema compatibility.
- Schema: expand-only migrations are left in place on rollback (harmless). Contract steps never ship in the same release as the code change that needs them.
- Data: a pre-release dump is taken if the migration's data-loss risk ≠ none.
- Verification: the release goes to staging first. Run the e2e flows for that release on the staging preview, then promote.

---

#### Release 0: Walking skeleton
- **Goal / outcome:** every layer works end to end: you sign in by magic link, choose a username, and see an empty map. CI, environments, telemetry and the migration pipeline are proven before any feature work.
- **Included scope:**
  - Repo structure per ADR-002; TypeScript strict; lint/format; unit + e2e test harness; CI (lint, type-check, unit, e2e smoke on every pull request).
  - Supabase staging + prod projects; migration pipeline local → staging → prod; generated types.
  - Profiles table (username, display name) with RLS; onboarding gate (FR-AUTH-2, minimal); `SIGNUP_MODE=owner_only`.
  - Magic-link sign-in/out (FR-AUTH-1 partial).
  - `/map` shell: MapLibre + OpenFreeMap with attribution and "locate me" (FR-MAP-1 AC4, AC5).
  - Sentry + Umami pageviews; health contract + keep-alive cron; daily backup job.
  - Env-flag framework (ADR-006) with no feature flags yet.
- **Deferred:** Google OAuth, full profile, settings, PWA manifest, everything else.
- **Design artifacts:** ADR-001, 002, 005, 006, 013; DD-01, DD-02 (v0), DD-06, DD-07 (v0), DD-08.
- **Rollback / safety:** nothing user-facing yet; prod limited to the owner by `SIGNUP_MODE`.
- **Exit / verification:**
  - A pull request deploys a preview against staging, and merging deploys to prod.
  - A migration applied in staging then prod shows identical schema.
  - A test error appears in Sentry tagged with env + release; Umami records pageviews.
  - A second email can't complete onboarding on prod.
  - Keep-alive and backup jobs have each run successfully at least once.

#### Release 1: First visit on the map
- **Goal / outcome:** you can add a restaurant by dropping a pin, log a visit with stars, and see a green pin for it. The smallest version that is actually useful.
- **Included scope:**
  - Places: manual add (name + pin), duplicate check within 150 m (FR-PLC-4).
  - Visits, core fields only: date, overall rating, short review; visibility fixed to `private` (no friends exist yet).
  - Place page v0: name, mini map, my visits, "Get directions" (FR-PLC-5 partial).
  - Map: "My visited" layer via the bbox RPC with clustering (FR-MAP-1 AC1–AC3 for own data).
  - Edit/delete visit (FR-VIS-6).
  - Date validation per A1.
- **Deferred:** search, aspect ratings, tags, photos, wishlist, filters.
- **Design artifacts:** ADR-004 (map); DD-03 v0 (private-only matrix); DD-04 v0 (bbox + duplicate RPC contracts); DD-05 flow "log visit"; DD-02 update.
- **Rollback / safety:** new tables only (expand). Rollback leaves them empty or unused.
- **Exit / verification:**
  - e2e: add place → log visit → pin visible → edit → delete.
  - RLS test: another user can't read your visit or place-linked private data.
  - Late-night IST date test passes (A1).
  - Map with 2,000 seeded pins pans smoothly on a mid-range Android phone (FR-MAP-1 AC1, measured on staging).
  - Basic flow takes ≤ 3 taps after choosing a place (FR-VIS-1 AC1).

#### Release 2: Find real restaurants
- **Goal / outcome:** type "Meghana" and pick the real restaurant from OSM instead of dropping pins. This release also tests the biggest data-quality unknown (OSM coverage in Bangalore).
- **Included scope:**
  - Search contract: our DB → Photon → Overpass fallback, merged and ranked by distance (FR-PLC-1).
  - Resolve/upsert OSM place, keyed by OSM type + id (FR-PLC-1 AC3).
  - osm_cache with 24 h TTL; descriptive User-Agent; throttling (NFR-EXT-1/2).
  - rate_limits table + limiter (ADR-011), applied to search.
  - Attribution on place page (FR-PLC-5 AC1).
  - Kill switch `FEATURE_OSM_SEARCH` (off = DB + manual add only).
- **Deferred:** viewport "All restaurants" layer (R7), link import (R6), Nominatim geocoding (R6).
- **Design artifacts:** ADR-003 (providers, caching, ODbL/A7), ADR-011 (rate limits); DD-04 update (search contracts, error codes `UPSTREAM_UNAVAILABLE`, `RATE_LIMITED`).
- **Rollback / safety:** turning the flag off stops all upstream traffic instantly. Cached rows are harmless.
- **Exit / verification:**
  - **Coverage probe:** search 50 restaurants you know across 5 Bangalore areas. Record the hit rate in DD-08. **If it's < 70%, trigger risk mitigation R-01** (periodic Overpass import, or prioritise link import).
  - Upstream outage simulated on staging → search still returns DB results + manual add, no error page.
  - Rate limit returns `RATE_LIMITED` at the configured threshold.
  - Selecting the same OSM place twice yields one row.

#### Release 3: My to-try list
- **Goal / outcome:** save places you want to try, see them as amber pins, and tick them off when you visit. The second half of the core solo loop.
- **Included scope:** personal wishlist add/remove/note/priority (FR-WSH-1), "My wishlist" map layer, quick add from place page and map sheet (FR-WSH-3, personal only), the "mark as done?" prompt after logging a visit (FR-VIS-1 AC2), and `/wishlist` sorting.
- **Deferred:** circle wishlists (R14), "via friend" attribution (R11/R12).
- **Design artifacts:** DD-05 flow "wishlist → visit → done"; DD-02 update.
- **Rollback / safety:** new table only.
- **Exit / verification:** a place can't be in the open wishlist twice (`CONFLICT` shown as "already saved"); logging a visit to a wishlisted place marks it done after confirmation; the amber layer toggles.

#### Release 4: Richer ratings & history
- **Goal / outcome:** detailed ratings, tags and price per visit, plus a history of repeat visits. This data feeds the filters later.
- **Included scope:** aspect ratings, would-recommend, price per person with auto price band (FR-VIS-1); tag catalogue seed + picker (FR-VIS-4); repeat-visit history with ↑/↓ deltas (FR-VIS-5); form draft autosave (FR-VIS-1 AC3).
- **Deferred:** dishes, photos.
- **Design artifacts:** DD-02 (expand columns, tags); DD-04 (`my_place_history`); DD-05 "detailed ratings" collapsed-section UX.
- **Rollback / safety:** all new visit columns are nullable (expand). Old visits remain valid.
- **Exit / verification:** R1 visits still render; price band derived correctly at boundaries (299/300/700/1500); history shows correct deltas across 3 visits; tag limit enforced at 10.

#### Release 5: Dishes & photos
- **Goal / outcome:** remember what to order, with pictures.
- **Included scope:** dishes with verdict + note (FR-VIS-2) and visibility-safe suggestions (A11); photo upload with client compression, private bucket, storage policies, signed URLs, deletion cleanup (FR-VIS-3); per-visit photo cap set by config (A8); kill switch `FEATURE_PHOTOS`.
- **Deferred:** dish photos linked to dishes, if it adds friction (optional within release).
- **Design artifacts:** ADR-008 (photo pipeline, quotas); DD-03 update (storage visibility); DD-07 (storage-usage check).
- **Rollback / safety:** the flag hides upload. Existing photos remain viewable. Storage cleanup is idempotent.
- **Exit / verification:**
  - A photo URL can't be fetched by another account (direct object path and expired signed URL both fail).
  - Deleting a visit removes its storage objects.
  - Uploads on a 4G mid-range phone come in under 500 KB per image.
  - A failed upload still saves the visit.

#### Release 6: Capture from anywhere
- **Goal / outcome:** in Google Maps or Zomato, tap Share → Platemates and the place is added. This removes the biggest friction in real-world use. First installable build.
- **Included scope:**
  - Link import contract: Google Maps formats + Zomato slug parsing, redirect follower with host allow-list, 150 m name-similarity matching (FR-PLC-2, FR-PLC-3); Nominatim one-off geocoding for Zomato locality (≤ 1 req/s).
  - PWA manifest, icons, service worker for the app shell, install prompt (FR-PWA-1, FR-PWA-2); share target opening the import flow (FR-PWA-3).
  - Manifest and icons use the name "Platemates" and description "Share your foodprint." (A14).
- **Deferred:** bulk Google Takeout import (out of scope).
- **Design artifacts:** ADR-007 (URL-only parsing, SSRF allow-list); DD-04 (import contract, status values); DD-05 "share to app" flow; fixture catalogue of real-shaped URLs for tests.
- **Rollback / safety:** `FEATURE_LINK_IMPORT` off hides paste/share entry (the share target then opens the regular search). Service worker uses a versioned cache with an immediate-update strategy, so a bad shell can be replaced. *Document how to unregister the service worker in DD-07.*
- **Exit / verification:**
  - Parser unit tests pass for every format in FR-PLC-2 and ≥ 5 Zomato slugs.
  - SSRF tests: non-allow-listed host, redirect to a private IP, redirect loop → all rejected.
  - Installable on Android Chrome (installability check passes); share from the Google Maps app lands on import with the place pre-matched.
  - iOS shows the one-time "Add to Home Screen" hint.

#### Release 7: Filtered map & list view → **Milestone A (solo dogfood)**
- **Goal / outcome:** answer "which cheap South Indian places did I love?" on the map or as a list.
- **Included scope:** filter sheet persisted in the URL (FR-MAP-2: status, cuisine, diet, price, vibe, would-recommend, recency); **friend-related filters hidden until R10**; list view toggle with sorting (FR-MAP-3); "All restaurants (OSM)" layer at zoom ≥ 15 via the viewport contract (FR-MAP-1 table).
- **Deferred:** people filters and min friend rating (R10).
- **Design artifacts:** DD-04 (filter parameter contract, shared by map, list and Near me); DD-05 filter UX.
- **Rollback / safety:** RPC changes are additive (new optional parameters). The old call shape keeps working.
- **Exit / verification:** the same filters produce identical results in map and list; a shared URL reproduces the filtered view; OSM layer requests are cached and throttled (check cache hit ratio after a day of use).
- **Milestone A gate:** 2 weeks of personal use; log your friction points in DD-08 and fix the top 3 before R8.

#### Release 8: Beta readiness
- **Goal / outcome:** the app is safe to hand to friends: proper sign-in, controls over your own data, an invite-only door, and proven recovery.
- **Included scope:**
  - Google OAuth (FR-AUTH-1 complete).
  - Full profile + settings, including default visibility (FR-AUTH-3 own view, FR-AUTH-4).
  - Account deletion with full cleanup, including storage and circle-ownership handling stubbed for R13 (A9).
  - Invite codes + `SIGNUP_MODE=invite_code` (A5, ADR-014).
  - **Restore drill:** restore the latest prod dump to staging and verify.
  - Privacy notice / terms page (simple, plain language).
- **Deferred:** friend-facing profile view (R9).
- **Design artifacts:** ADR-014; DD-07 update (restore procedure, invite operations); DD-03 (deletion cascade map).
- **Rollback / safety:** mode can be set back to `owner_only` instantly. Deletion runs in a transaction. Tested on staging against a full fixture user first.
- **Exit / verification:**
  - A sign-up without a code is blocked server-side (including via direct OAuth).
  - A deleted test account leaves zero rows and zero storage objects (checked by an audit query listed in DD-07).
  - Restore drill is completed and its timing recorded.
  - Google sign-in works on Android Chrome and installed PWA.

#### Release 9: Friends
- **Goal / outcome:** add friends and see where they've been on place pages and profiles. This is the **highest-risk release** (privacy), so it's deliberately kept away from map/feed surfaces.
- **Included scope:**
  - Friend search, request/accept/decline/cancel/unfriend, auto-accept on mutual request (FR-FRD-1, FR-FRD-2); invite link `/invite/[username]` (FR-FRD-3).
  - Visibility enum expands with `friends`; the default for new visits becomes the user's setting (default `friends`). **Existing visits stay `private`**, with a one-time prompt: "Share your past visits with friends?" (bulk opt-in).
  - Security helpers + rewritten RLS on visits, dishes, photos, tags (ADR-010).
  - **Visibility test suite** covering every §2.3 matrix row that exists so far (positive + negative), required in CI.
  - "Who's been here" on place page, friends only for now (FR-SOC-4); friend-facing profile (FR-AUTH-3).
- **Deferred:** friends on the map and Near me (R10), notifications (R11: until then, pending requests show as a badge on `/friends`).
- **Design artifacts:** ADR-010; DD-03 major revision; test case catalogue; DD-05 friend flows.
- **Rollback / safety:**
  - **Dark launch:** migrations + RLS ship first with `FEATURE_SOCIAL` off. Run the visibility suite against **prod** with two owner-controlled test accounts. Only then turn the flag on.
  - Kill switch: flag off hides all social UI. RLS remains correct either way.
  - Enum expansion is add-only. The bulk "share past visits" is opt-in and reversible per visit.
- **Exit / verification:**
  - Visibility suite green on staging and prod.
  - Manual adversarial check: with the API directly (not the UI), try to read a non-friend's visit, photo, dish, or a `private` visit → all denied.
  - Unfriend → immediate loss of access (FR-FRD-2 AC4).
  - Two trusted testers complete the friend flow with you.

#### Release 10: Friend picks near me → **Milestone B (closed beta opens)**
- **Goal / outcome:** the core promise: wherever you are, one tap shows what your friends recommend nearby.
- **Included scope:**
  - Near me screen: current location or searched location, radius chips, result cards, hide-visited toggle, empty state with expand/invite (FR-NEAR-1).
  - Ranking RPC with the A2 definition, friends only (P6), latest visit per friend (FR-NEAR-2, FR-VIS-5 AC1).
  - "Friends' picks" map layer + people filter + min-friend-rating filter (FR-MAP-1, FR-MAP-2 complete for non-circle parts).
  - Bottom-sheet friend summary on pins (FR-MAP-1 AC3).
- **Deferred:** circle members in Near me (excluded by P6).
- **Design artifacts:** ADR-015 (ranking formula, friend-pick definition, tuning knobs kept in config); DD-04 (Near me contract); ranking test scenario catalogue (≥ 4 scenarios from FR-NEAR-2 AC1).
- **Rollback / safety:** `FEATURE_NEAR_ME` off; ranking constants live in config, so you can tune them without a migration. The location is never stored (verified by reviewing request logging so coordinates aren't logged, and by Umami event design).
- **Exit / verification:**
  - Ranking scenario tests pass.
  - p95 < 300 ms on staging, seeded at NFR-PERF-2 scale (10k places / 50k visits).
  - No coordinates appear in logs, Sentry events or Umami.
  - **Beta opening checklist:** visibility suite green · restore drill done · invite codes minted · feedback channel set up (e.g. a WhatsApp group or form) · DD-07 incident steps reviewed.

#### Release 11: Feed & reactions
- **Goal / outcome:** see friends' new visits as they happen and react to them. Gives beta users a reason to come back daily.
- **Included scope:** feed computed on read, cursor pagination, pull-to-refresh, "new posts" pill by polling (FR-SOC-1, friends scope only); reactions 😋 🔥 ❤️ (FR-SOC-2 minus 📌); in-app notifications via DB triggers for friend requests/accepts and reactions (FR-NTF-1 partial), bell + unread badge, pruning job.
- **Deferred:** comments + 📌 (R12), circle feed chips (R13), Realtime (polling is enough).
- **Design artifacts:** ADR-009 (feed on read, and the threshold for revisiting, e.g. p95 > 300 ms); DD-04 (feed contract with scope, A13 fix); notification type catalogue.
- **Rollback / safety:** `FEATURE_FEED` off hides feed, reactions and bell; triggers still write notifications harmlessly (dark). Reaction writes are idempotent (composite key).
- **Exit / verification:** the feed never shows a visit the viewer can't open (property-style test over random fixture graphs); optimistic reaction rollback on failure; NFR-PERF-3 met.

#### Release 12: Comments & "want to go"
- **Goal / outcome:** conversations about places, and one-tap "I want to go there" that lands in your wishlist with credit to the friend.
- **Included scope:** flat comments with soft delete, author/visit-owner delete rights (FR-SOC-3); 📌 reaction → personal wishlist with "via <friend>" (FR-SOC-2, FR-WSH-1); notifications for comments on your visit and on visits you commented on; comment rate limit.
- **Deferred:** @mentions, threads.
- **Design artifacts:** DD-03 (comment visibility inherits from visit); DD-05 comment UX.
- **Rollback / safety:** covered by the `FEATURE_FEED` flag; new table only.
- **Exit / verification:** a comment is invisible to users who lose visit access (unfriend test); "via" attribution survives the original visit being deleted (link nulls, text fallback); rate limit enforced.

#### Release 13: Circles
- **Goal / outcome:** share with a group, e.g. "Office foodies", without everyone needing to be friends.
- **Included scope:**
  - Create/join via invite code/manage/leave/transfer ownership, limits (FR-CIR-1, 2, 4, 5).
  - Visibility enum expands with `circles`; circle multi-select on visits; helpers + RLS updated (rule 3 of spec §6, including "owner still a member").
  - Circle page tabs: Feed, Members (FR-CIR-3 partial); main feed circle chips; "who's been here" adds circle entries labelled by circle (A3).
  - Account deletion's ownership transfer activated (A9).
  - Visibility suite extended to every circle row of the matrix.
- **Deferred:** circle wishlist + circle map tab (R14).
- **Design artifacts:** ADR-016 (circle semantics incl. P6); DD-03 major update; DD-05 circle flows.
- **Rollback / safety:** dark launch with `FEATURE_CIRCLES` off → run the extended visibility suite on prod test accounts → flag on. **Explicit regression test:** circle-only visits never appear on the global Friends' picks layer or in Near me (P6).
- **Exit / verification:** a member who leaves loses access to circle-only visits; an owner who leaves the circle hides their previously shared visits from it; P6 regression passes; owner deletion transfers ownership correctly.

#### Release 14: Circle wishlists & circle map
- **Goal / outcome:** plan where the group eats next, together.
- **Included scope:** wishlist expands with circle ownership (personal-xor-circle rule) (FR-WSH-2); circle Wishlist + Map tabs (FR-CIR-3 complete); "Circle wishlists" global map layer (purple, off by default, own circles only); feed event `circle_wishlist_added`; done-by-visit linking; notification for circle wishlist additions; quick-add chooser for circles (FR-WSH-3 complete).
- **Deferred:** group voting (out of scope).
- **Design artifacts:** DD-02 (wishlist expand); DD-05.
- **Rollback / safety:** nullable `circle_id` (expand); personal wishlists unaffected; uses the circles flag.
- **Exit / verification:** non-members can't read or add to a circle wishlist; duplicates blocked per circle; existing personal wishlist e2e still green.

#### Release 15: Public lists
- **Goal / outcome:** share "My top 10 biryani spots" with anyone via a link. Also the app's best marketing surface before the public launch.
- **Included scope:** create/edit/reorder lists (FR-LST-1); lists on profile (FR-LST-3); publish → public server-rendered page with map, OG image, "save to wishlist" for signed-in viewers and a sign-up call to action otherwise (FR-LST-2); immediate 404 on unpublish (A6).
- **Deferred:** list collaboration, following lists.
- **Design artifacts:** ADR-012 (rendering/caching/exposure); DD-03 (public surface data inventory: exactly which fields are exposed); DD-04 (public read contract that exposes only allow-listed fields).
- **Rollback / safety:** `FEATURE_PUBLIC_LISTS` off → every public URL 404s (privacy kill switch). Public reads go through a dedicated, field-limited contract, never through general RLS-readable tables.
- **Exit / verification:**
  - Signed-out fetch of a published list shows only the allow-listed fields (no other users, no review text, no private data).
  - Unpublish → 404 within seconds, including through the CDN.
  - OG preview renders in WhatsApp link previews.
  - Sign-up from a list works under `invite_code` mode (the list page carries an invite, or a waitlist message — decide in ADR-012).

#### Release 16: Public launch → **Milestone C**
- **Goal / outcome:** open the doors and make the project presentable to recruiters.
- **Included scope:**
  - Demo account with isolated seeded Bangalore world, nightly reset, restricted actions (FR-AUTH-5, A12, ADR-017).
  - `SIGNUP_MODE=open`; abuse basics: rate limits reviewed for open sign-up, sign-up throttle, "report place" flag (FR-PLC-6 flagging).
  - User-added place editing by creator (FR-PLC-6).
  - Performance pass (NFR-PERF-1..4), accessibility pass (NFR-UX-2), empty states everywhere (NFR-UX-5), dark mode (NFR-UX-3).
  - Storage-quota review → photo cap decision (A8); photo backup decision (R-11).
  - Flag clean-up: remove flags for features that have been fully public for one release (contract step).
  - Landing page + README / architecture overview linking ADRs (portfolio value).
- **Deferred:** everything in spec §14.
- **Design artifacts:** ADR-017; DD-07 final (incident handling, quotas, abuse response); DD-01 refresh.
- **Rollback / safety:** `SIGNUP_MODE` can return to `invite_code` instantly if abuse or quota problems appear; `FEATURE_DEMO` off disables demo login.
- **Exit / verification:**
  - Lighthouse PWA/performance/accessibility ≥ 90 on `/map`, `/feed`, `/l/[slug]`.
  - All MUST requirements traced to a passing test or a recorded manual check in DD-08 (requirements traceability table).
  - Demo user is invisible to real users' search and can't send them requests.
  - Free-tier usage below 70% on DB size, storage, bandwidth and function invocations.

---

## 4. Dependency & Risk Matrix

### 4.1 Blocking dependencies & sequencing bottlenecks

| ID | Dependency | Blocks | Why it's a bottleneck | Mitigation |
|---|---|---|---|---|
| D-01 | Sign-off on A1–A14 | R1 (A1), R2 (A7, A10), R9/R13 (A3) | Visibility and date rules are expensive to change later | Default answers apply unless overridden; A3 must be signed off before R9 starts |
| D-02 | Staging project + migration pipeline (R0) | Every release | Without staging, every migration goes straight to prod | R0 can't exit until a migration has been round-tripped |
| D-03 | Places module (R1–R2) | Visits, wishlist, lists, import | Every feature references a place | Ship manual places in R1 so visits aren't blocked on OSM work |
| D-04 | Visibility helpers + test suite (R9) | R10–R16 (all social surfaces) | Single point of failure for privacy | Dark launch; suite required in CI; extended in R13 |
| D-05 | Shared filter contract (R7) | Near me filters (R10), circle map (R14) | Three surfaces must filter identically (FR-MAP-2 AC2) | One contract in DD-04, one RPC parameter shape, reused everywhere |
| D-06 | Beta readiness (R8) | Opening the beta at R10 | Real users need deletion, OAuth and backups | Treat R8 as a gate. No social work starts before it exits |
| D-07 | Domain/trademark check for "Platemates" (A14: name decided) | R6 manifest/icons, R15 OG images, R16 landing | Renaming after install leaves stale icons on users' phones | Name and tagline decided; complete the domain check before R6 |
| D-08 | Real-device testing (mid-range Android) | R1, R6, R10, R16 exits | Performance and PWA behaviour differ from desktop | Keep one test device; record results in DD-08 |

### 4.2 Technical & product risks

Likelihood/Impact: L = low, M = medium, H = high.

| ID | Risk | L | I | Mitigation | Watch from |
|---|---|---|---|---|---|
| R-01 | **OSM coverage for Bangalore restaurants is patchy** (missing or outdated POIs) | H | H | Coverage probe at R2 exit; good fallbacks (manual add, link import in R6); user-added places are first-class; contingency: periodic Overpass import per city into `places` | R2 |
| R-02 | **Privacy leak** through RLS mistakes, RPC helpers or storage | M | H | RLS in the same migration as each table; read-only helpers; matrix-driven test suite in CI; adversarial API check; dark launches for R9/R13/R15; kill-switch flags | R1 → R15 |
| R-03 | **Public OSM services throttle or block us** (Photon/Overpass/Nominatim fair use) | M | M | Server proxy, 24 h cache, throttling, User-Agent; kill switch; provider endpoints configurable (switch to a self-hosted or paid instance later) | R2 |
| R-04 | **OpenFreeMap tiles unavailable or policy change** | L | H | Tile URL in config; MapTiler free tier documented as fallback in ADR-004; tile-error banner | R0 |
| R-05 | **Supabase free project pauses** from inactivity → dead demo for recruiters | M | M | Keep-alive cron from R0; uptime check alerts | R0 |
| R-06 | **Free-tier quotas exceeded** (storage via photos, DB size, bandwidth) | M | M | Photo compression + cap (A8); `FEATURE_PHOTOS` kill switch; monthly usage review in DD-07; > 70% usage triggers reducing caps or a paid upgrade decision | R5 |
| R-07 | **Free plan doesn't allow a second project for staging** | L | M | Verify at R0; fallback is local-only staging + pre-prod checklist + mandatory pre-migration dump | R0 |
| R-08 | **No point-in-time restore**: a bad migration or deletion loses data since the last dump | M | H | Expand/contract only; pre-migration dumps; daily dumps; restore drill in R8; destructive contract steps batched and run after a fresh dump | R0 |
| R-09 | **Env-var flags are coarse** (global, redeploy needed) | H | L | Accepted (P5). Use staging for previews; keep flags few; delete them after launch | R0 |
| R-10 | **Vibe-coded drift**: the AI agent adds out-of-scope features, skips RLS or tests, or breaks earlier releases | H | M | One release per agent session; give the agent the release's section + relevant FRs + DD-03/DD-04; required CI checks (type-check, visibility suite, e2e); review against exit criteria before merge | R0 |
| R-11 | **Photo loss** (storage not covered by DB dumps) | L | M | Accept for beta; decide at R16 (periodic storage sync to a second bucket vs accept) | R5 |
| R-12 | **Link formats change** (Google short-link redirects or URL structure) | M | L | URL-only parsing with fixtures; `needs_pin` fallback; failures tracked in Umami (`link_import(result)`) | R6 |
| R-13 | **iOS PWA limitations** (no install prompt, no share target, storage eviction) | H | L | iOS gets "Add to Home Screen" hint; share target is Android-only by design; link paste works everywhere | R6 |
| R-14 | **Cold start for social features**: Near me is empty if the beta has few friends or few visits | H | M | Solo-useful first (P3) gives each user value alone; bulk "share past visits" prompt in R9; empty state with invite; beta invites go to friend *groups* (dense graph), not scattered individuals | R10 |
| R-15 | **Feed query performance degrades** as data grows (computed on read) | L | M | Measure p95 at R11 and R16; ADR-009 defines the threshold for switching to a fan-out table | R11 |
| R-16 | **Map performance with many pins** on mid-range phones | M | M | Clustering from R1; bbox loading + debounce; 2,000-pin test at R1 exit; lazy-load map library (NFR-PERF-4) | R1 |
| R-17 | **Abuse at public launch** (spam accounts, junk places) | M | M | Sign-up throttle, rate limits, report flag, instant return to `invite_code`; moderation tooling remains out of scope but is noted in spec §14 | R16 |
| R-18 | **Scope creep** from beta feedback | M | M | Feedback goes to a backlog, reviewed at each milestone; nothing enters a release mid-flight | M-B |
| R-19 | **Timezone/date bugs** beyond A1 (e.g. "visited within 6 months" filters) | M | L | All date logic in one module; fixture tests at IST day boundaries | R1, R7 |
| R-20 | **Licence/terms exposure** (ODbL, Google/Zomato URL parsing) | L | M | Attribution everywhere; no redistribution of the `places` table; no scraping or Google APIs (ADR-003, ADR-007) | R2, R6 |

### 4.3 Critical path

```
R0 ─► R1 ─► R2 ─► R6 ───────────────┐
        │     └─► (coverage probe)  │
        ├─► R3                      ├─► R7 ═► M-A ─► R8 ─► R9 ─► R10 ═► M-B ─► R11 ─► R12
        └─► R4 ─► R5 ───────────────┘                          │                 │
                                                               └─► R13 ─► R14 ───┤
        R1 ──────────────────────────────────────────► R15 (needs R8 for invite-mode sign-ups) ─► R16 ═► M-C
```
The **critical path** is R0 → R1 → R2 → R7 → R8 → R9 → R10. Anything that slips there delays the beta. R3, R4, R5 and R6 can be re-ordered among themselves based on dogfooding feedback without affecting the path, as long as R6 lands before Milestone A (link import is the main friction remover).

---

## 5. Using this plan with a coding agent (procedure, not code)

For each release, start a fresh agent session and give it:
1. This plan's §1.4 decisions, §1.5 signed-off defaults, §2.4.1 conventions and §2.5 cross-cutting rules.
2. The release's §3.3 section.
3. The FR/NFR text from the spec for the IDs listed in that release.
4. Current DD-02 (data model), DD-03 (visibility matrix) and DD-04 (contracts).

Ask the agent to do things in this order:
- Update the design docs/ADRs listed for the release.
- Then write migrations with RLS.
- Then tests derived from the exit criteria.
- Then the UI.

Merge only when every exit criterion has evidence recorded in DD-08.
