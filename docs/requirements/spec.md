# Platemates — Software Requirements Specification

**Version:** 1.0 (draft for build)
**Date:** 14 Dec 2026
**Owner:** Ajay V Kamath
**Product name:** Platemates
**Tagline:** *Platemates: Share your foodprint.*

---

## 0. How to use this document (for AI coding agents)

This spec is written to be fed to an AI coding agent phase by phase (see §13).

- Requirement IDs (`FR-PLC-3`, `NFR-SEC-1`, …) are stable. Reference them in commits, PRs and prompts.
- **Priority:** `MUST` = v1 is incomplete without it · `SHOULD` = include in v1 if possible · `COULD` = nice to have.
- Each functional requirement has **acceptance criteria (AC)**. A requirement is done only when every AC passes.
- If anything here conflicts with a later instruction from the owner, the owner wins. Update this file when that happens.
- Do **not** add features listed in §14 (Out of scope) unless asked.

---

## 1. Product overview

### 1.1 Problem
Restaurant recommendations from friends are scattered across WhatsApp chats, Instagram stories and memory. Public review apps are full of strangers' opinions and paid placements. When you're in an unfamiliar part of town, there's no quick way to ask "where have *my* friends eaten around here, and did they like it?"

### 1.2 Solution
A mobile-first Progressive Web App (PWA) where friends:
1. **Log** restaurants they've visited, with detailed ratings, dishes, photos and tags.
2. **Keep a to-do list** (wishlist) of places to try, personal or shared with a circle.
3. **See everything on a map**: their own places, their wishlist, and their friends' picks.
4. **Find friend-recommended places near them**, wherever they are.

### 1.3 Goals
- G1: A portfolio-quality, production-grade full-stack app (clean architecture, security via RLS, good UX).
- G2: Logging a visit takes under 60 seconds for the basic path.
- G3: "What do my friends recommend near me?" is answered in one tap.
- G4: The data model is ready for other place types (cafés, bars, travel spots) without a schema rewrite.

### 1.4 Non-goals (v1)
- No public, stranger-facing review platform. Content is friends/circles-only, except lists the user explicitly publishes.
- No native iOS/Android apps.
- No paid map/place APIs (no Google Places API, no Google Maps JS).
- No monetisation.

---

## 2. Decisions log (from discovery Q&A)

| # | Topic | Decision |
|---|---|---|
| D1 | Purpose | Portfolio / resume piece: polished, a small real user base is fine |
| D2 | Platform | Web app first, installable PWA, mobile-first layout |
| D3 | Social model | Mutual friends (request/accept) **plus** optional circles (groups) |
| D4 | Stack | TypeScript end to end: Next.js (Node) + Supabase (Postgres/PostGIS, Auth, Storage) |
| D5 | Place data | OpenStreetMap, plus user-added places by name, Google Maps link or Zomato link |
| D6 | Maps | MapLibre GL JS + free vector tiles (OpenFreeMap; MapTiler free tier as fallback) |
| D7 | Development style | Vibe-coded with AI agents, so the spec must be explicit and phased |
| D8 | Approved features | Multi-aspect ratings, dish notes & photos, tags, repeat visits, activity feed, reactions & comments, shared circle wishlists, "who's been here", map filters, Google Maps/Zomato link import, shareable public lists |
| D9 | Rejected for v1 | New-area push alerts, taste-match score, group voting, private-notes feature, offline mode |

---

## 3. Users and roles

| Role | Description |
|---|---|
| **Visitor** | Not signed in. Can view only published public lists (`/l/[slug]`) and the landing page. |
| **Member** | Signed-in user. Everything else. |
| **Friend** | A member with an accepted friendship with the viewer. |
| **Circle member** | A member of a circle the viewer also belongs to (they need not be friends). |
| **Circle owner / admin** | Can rename the circle, remove members and regenerate invite links. |

**Primary persona:** a 22–35 year-old urban professional who eats out often, travels across the city for work, and trusts friends' taste more than aggregate star ratings.

---

## 4. Glossary

- **Place:** A physical location. v1 supports only `category = 'restaurant'` (restaurants, cafés, fast food, food courts, bakeries, dessert shops). Source is OSM or user-added.
- **Visit:** One user's log of going to a place on a date, with ratings, review, dishes, photos and tags. A user can have many visits to the same place.
- **Wishlist item:** A place someone wants to try. *Personal* (owned by a user) or *circle* (owned by a circle, editable by all members).
- **Circle:** A named group of members, e.g. "Office foodies".
- **List:** A curated, ordered, titled collection of places, e.g. "Top 10 biryani spots". Can be published via a public link.
- **Friend pick:** A place a friend or circle member visited and rated highly (overall ≥ 4.0) or marked "would recommend".
- **Visibility:** Who can see a visit: `friends`, `circles` (selected circles) or `private` (only me).

---

## 5. Functional requirements

### 5.1 Authentication & profile (AUTH)

**FR-AUTH-1 (MUST): Sign up / sign in**
Supabase Auth with Google OAuth and email magic link.
- AC1: A new user can sign in with Google or magic link and lands on onboarding.
- AC2: A session persists across reloads and across PWA launches.
- AC3: Sign out clears the session and redirects to `/login`.

**FR-AUTH-2 (MUST): Onboarding**
First sign-in requires a unique `username` (3–20 chars, `[a-z0-9_]`, case-insensitive unique) and a `display_name`. Optional: avatar, home city.
- AC1: A taken username shows an inline error before submit (debounced availability check).
- AC2: The user cannot reach other app routes until onboarding is complete.

**FR-AUTH-3 (MUST): Profile page `/u/[username]`**
Shows avatar, name, bio, counts (places visited, wishlist size, friends) and the user's visits that are visible to the viewer.
- AC1: A non-friend sees only name, avatar and an "Add friend" button, plus visits shared via a common circle.
- AC2: Own profile shows an "Edit profile" action.

**FR-AUTH-4 (MUST): Settings**
Edit profile, set default visit visibility (default `friends`), sign out, delete account.
- AC1: Deleting the account (after typed confirmation) removes the profile, visits, photos (storage objects included), comments, reactions, wishlist items, lists, friendships and circle memberships. Owned circles transfer to the oldest admin/member, or are deleted if empty.

**FR-AUTH-5 (SHOULD): Demo account**
A "Try the demo" button on the landing page signs into a seeded read-mostly demo account with realistic Bangalore data (§12).
- AC1: Demo data resets nightly (cron/Edge Function) or via a script.
- AC2: The demo user cannot change the username/email or delete the account.

### 5.2 Friends (FRD)

**FR-FRD-1 (MUST): Find people**
Search members by username or display name (prefix/trigram match).
- AC1: Results show avatar, name, username and relationship state (none / request sent / request received / friends).

**FR-FRD-2 (MUST): Friend requests**
Send, cancel, accept, decline. Unfriend.
- AC1: Only one friendship row can exist per pair, regardless of direction.
- AC2: If A requests B while B already has a pending request to A, the friendship is auto-accepted.
- AC3: The recipient gets an in-app notification (FR-NTF-1).
- AC4: After unfriending, neither user can see the other's `friends`-visibility visits.

**FR-FRD-3 (SHOULD): Invite link**
Each user has a shareable link `/invite/[username]`. Opening it while signed in shows the profile with "Add friend". Signed out, it goes to sign-up first and then back.

**FR-FRD-4 (COULD): Block user**
Blocks friend requests and hides each user's content from the other.

### 5.3 Circles (CIR)

**FR-CIR-1 (MUST): Create circle**
Name (required, ≤ 50 chars), description, emoji. The creator becomes `owner`.

**FR-CIR-2 (MUST): Join via invite link**
Each circle has an invite code. `/c/join/[code]` shows the circle name and member count with a "Join" button.
- AC1: Owners/admins can regenerate the code, which invalidates the old one.
- AC2: Circle members need not be friends with each other.

**FR-CIR-3 (MUST): Circle page `/circles/[id]`**
Tabs: **Feed** (circle-visible activity), **Wishlist** (shared), **Map** (all members' circle-visible visits + circle wishlist), **Members**.

**FR-CIR-4 (MUST): Manage**
Owner/admin can rename, edit, remove members and promote to admin. Any member can leave. The owner must transfer ownership before leaving, or delete the circle.

**FR-CIR-5 (MUST): Limits**
Max 50 members per circle; max 20 circles per user (soft limits, configurable).

### 5.4 Places (PLC)

**FR-PLC-1 (MUST): Search places**
A single search box on `/add` (and in the map header) searches in this order and merges results:
1. Places already in our DB (trigram on name, sorted by distance from the user/map centre).
2. OSM POIs via **Photon** (komoot) typeahead, filtered to food amenities, biased to the user's location.
3. Fallback: Overpass name search within a bounding box around the map centre.
- AC1: Results show name, locality/area, distance and an "already on Platemates" badge where applicable.
- AC2: Typeahead is debounced (≥ 300 ms) and goes through our server proxy (never directly from the client to public OSM services) so we can cache and rate-limit.
- AC3: Selecting an OSM result upserts it into `places` by `(osm_type, osm_id)`, so no duplicates are created.

**FR-PLC-2 (MUST): Import from Google Maps link**
The user pastes a Google Maps URL. The server parses it **without calling any Google API or scraping page HTML**.
Supported formats:
- `https://maps.app.goo.gl/<id>` and `https://goo.gl/maps/<id>`: follow redirects server-side (max 5, 5 s timeout) to get the long URL.
- `https://www.google.com/maps/place/<Name>/@<lat>,<lng>,<zoom>z/data=...!3d<lat>!4d<lng>...`
- `https://maps.google.com/?q=<lat>,<lng>` or `?q=<name>`
Parsing rules:
- Name = URL-decoded `/place/<Name>/` segment (`+` → space).
- Coordinates: prefer `!3d<lat>!4d<lng>` (the place pin) over `@lat,lng` (the viewport centre).
- Then look for an existing place (ours or OSM) within **150 m** with name similarity ≥ 0.4 (pg_trgm). If found, offer it. Otherwise create a user-added place (`source = 'gmaps_link'`, `source_url` stored).
- AC1: Each format above has unit tests using fixture URLs.
- AC2: If coordinates can't be extracted, the user gets a pin-drop step (FR-PLC-4) with the name pre-filled.
- AC3: **SSRF guard:** redirects are followed only for these hosts: `maps.app.goo.gl`, `goo.gl`, `google.com`, `www.google.com`, `maps.google.com`, `maps.google.co.in`. Any other host is rejected.

**FR-PLC-3 (MUST): Import from Zomato link**
Parse the URL slug only (no page fetch). Example: `zomato.com/bangalore/toit-indiranagar-bangalore` → name guess "Toit", locality "Indiranagar", city "Bangalore". Then run FR-PLC-1 search with that text near the city's centre. The user picks a match or drops a pin.
- AC1: Unit tests cover at least 5 real-shaped slugs, including multi-word names.

**FR-PLC-4 (MUST): Add place manually**
Name (required), pin on the map (required; defaults to the user's location or map centre), optional address, cuisine tags, phone and website.
- AC1: Before creating, show possible duplicates within 150 m with similar names, and let the user pick one instead.
- AC2: User-added places are visible to everyone who can see a visit/wishlist item that references them.

**FR-PLC-5 (MUST): Place page `/place/[id]`**
Shows: name, address, mini map, OSM details (cuisine, opening hours if present), a "Get directions" link (opens `geo:` URI on Android; Google/Apple Maps URL otherwise), **Who's been here** (FR-SOC-4), aggregated friend ratings, my visits, and actions: *Log a visit*, *Add to wishlist* (personal or a circle), *Add to list*.
- AC1: OSM attribution appears on the page.

**FR-PLC-6 (SHOULD): Suggest an edit**
Any member can edit name/location of a **user-added** place they created. Others can flag "wrong location / closed". OSM places are read-only in-app (link to openstreetmap.org to fix upstream).

**FR-PLC-7 (MUST): Extensibility**
`places.category` is an enum with only `restaurant` in v1. No code path may hard-code the assumption beyond that enum and the OSM tag filter config (`config/place-categories.ts`).

### 5.5 Visits & ratings (VIS)

**FR-VIS-1 (MUST): Log a visit**
Fields:

| Field | Type | Required | Notes |
|---|---|---|---|
| Place | ref | ✔ | |
| Date visited | date | ✔ | Defaults to today; cannot be in the future |
| Overall rating | 0.5–5.0, step 0.5 | ✔ | Star control with half stars |
| Food / Ambience / Service / Value | 1–5 each | ✘ | Collapsed "Detailed ratings" section |
| Would recommend | boolean | ✘ | 👍 toggle; defaults to on if overall ≥ 4 |
| Price per person (₹) | integer | ✘ | Also derives the price-band tag |
| Review | text ≤ 2000 chars | ✘ | |
| Dishes | list | ✘ | FR-VIS-2 |
| Photos | ≤ 8 | ✘ | FR-VIS-3 |
| Tags | multi-select | ✘ | FR-VIS-4 |
| Visibility | friends / circles / private | ✔ | Defaults to the user setting; "circles" shows a circle multi-select |

- AC1: The happy path (place → stars → save) takes 3 taps after the place is selected.
- AC2: Saving a visit for a place in the user's personal wishlist prompts "Mark as done on your wishlist?" (default yes). The same prompt appears for each circle wishlist containing it.
- AC3: Drafts autosave to local storage while the form is open.

**FR-VIS-2 (MUST): Dish notes**
Per dish: name (required), verdict (`must_try` / `good` / `skip`), short note (≤ 280), optional photo.
- AC1: Dish names autocomplete from dishes previously logged at the same place (by anyone whose visits the user can see).

**FR-VIS-3 (MUST): Photos**
Upload from camera or gallery. Compress client-side to WebP, longest edge ≤ 1600 px, ≤ 500 KB target. Store in Supabase Storage bucket `visit-photos` at path `{user_id}/{visit_id}/{photo_id}.webp`.
- AC1: Photos inherit the visit's visibility through storage RLS (signed URLs; bucket not public).
- AC2: Deleting a visit deletes its storage objects.

**FR-VIS-4 (MUST): Tags**
A seeded, admin-managed tag catalogue grouped by kind (users can't create tags in v1):
- **Cuisine:** North Indian, South Indian, Chinese, Indo-Chinese, Biryani, Mughlai, Coastal/Seafood, Street food, Italian, Continental, Japanese, Korean, Thai, Mexican, Burgers, Pizza, Cafe, Bakery, Desserts, Bar food
- **Diet:** Pure veg, Veg-friendly, Non-veg, Vegan options, Jain options, Eggless options
- **Price band (auto from price_per_person, overridable):** ₹ (< 300), ₹₹ (300–700), ₹₹₹ (700–1500), ₹₹₹₹ (> 1500)
- **Vibe / occasion:** Date night, Work-friendly, Family, Big groups, Rooftop, Outdoor seating, Live music, Quiet, Late night, Quick bite, Pet-friendly
- AC1: Max 10 tags per visit.

**FR-VIS-5 (MUST): Repeat visits & history**
A user can log unlimited visits to the same place. The place page shows "My history": a timeline of my visits with their overall ratings and the change versus the previous visit (↑ / ↓ / =).
- AC1: For aggregates (map, Near me, friend summary), a user's **latest** visit to a place represents them, so repeat visits don't inflate counts.

**FR-VIS-6 (MUST): Edit / delete visit**
The owner can edit all fields or delete the visit (with confirmation). Edits update `updated_at`. The feed shows "edited".

### 5.6 Wishlist / to-do (WSH)

**FR-WSH-1 (MUST): Personal wishlist**
Add any place with an optional note ("try the ghee roast") and priority (`high` / `normal`). If added from a friend's visit, store `recommended_by_visit_id` and show "via Rahul".
- AC1: A place appears at most once in a user's open personal wishlist.
- AC2: `/wishlist` lists items sortable by priority, date added and distance, with a toggle to show done items.

**FR-WSH-2 (MUST): Circle (shared) wishlists**
Each circle has one shared wishlist. Any member can add, edit notes, mark done or remove. Each item shows who added it.
- AC1: Marking done can link to a visit ("Done — Priya visited on 12 Dec").
- AC2: Adding an item creates a circle feed event.

**FR-WSH-3 (MUST): Quick add**
"Add to wishlist" is available from place pages, feed cards, map bottom sheets, Near me results and public lists. One tap adds to personal. A long-press or chevron lets the user choose a circle.

### 5.7 Map (MAP)

**FR-MAP-1 (MUST): Map home `/map`**
MapLibre GL JS with OpenFreeMap vector tiles. Starts at the user's location (if permitted), otherwise their home city, otherwise India's centre.
Layers (each toggleable, each with a distinct pin style + legend):

| Layer | Default | Pin |
|---|---|---|
| My visited | on | Green, filled |
| My wishlist | on | Amber, outline |
| Friends' picks | on | Blue; badge shows friend count |
| Circle wishlists | off | Purple |
| All restaurants (OSM) | off; zoom ≥ 15 only | Small grey dot, tap to add |

- AC1: Pins cluster at low zoom. 2,000 pins pan at ≥ 50 fps on a mid-range Android phone.
- AC2: Data loads per viewport (bbox) with debounce and caching (TanStack Query, key = rounded bbox + filters).
- AC3: Tapping a pin opens a bottom sheet: name, my status (visited / wishlist), friends' avg rating, friends who visited (avatars), top "must try" dishes, and buttons *Open*, *Wishlist*, *Directions*.
- AC4: A "Locate me" button re-centres the map.
- AC5: "© OpenStreetMap contributors" and tile attribution are always visible.

**FR-MAP-2 (MUST): Filters**
A filter sheet (persisted in the URL query string so filtered maps can be shared/bookmarked):
- Status: visited / wishlist / not visited
- Cuisine tags (multi), Diet tags (multi), Price band (multi), Vibe tags (multi)
- Min friend rating (slider 3.0–5.0)
- People: specific friends and/or circles
- Would-recommend only
- Visited within: any / 1 yr / 6 mo
- AC1: The active filter count shows on the filter button. "Clear all" resets.
- AC2: Filters apply consistently to the map, list view and Near me.

**FR-MAP-3 (MUST): List view toggle**
The same results as the current map viewport, shown as a sortable list (distance, friend rating, number of friends).

### 5.8 Near me: friend picks around you (NEAR)

This is the core "I'm in a new area" feature, on demand (push alerts are out of scope).

**FR-NEAR-1 (MUST): Near me screen `/near`**
Uses the device's current location (or a location the user searches/picks, e.g. "Koramangala", for planning ahead). Shows ranked friend picks within a radius (default 3 km; chips: 1 / 3 / 5 / 10 km).
- AC1: Each result card shows: name, distance, friends' avg rating, friend avatars (max 3 + "+n"), the best snippet (highest-rated friend review, ≤ 120 chars), top must-try dish, tags, and whether it's on my wishlist.
- AC2: A toggle hides places I've already visited (default: show, with a "Visited" badge).
- AC3: Map/list toggle.
- AC4: Empty state: "No friend picks within 3 km" with actions *Expand to 10 km* and *Invite friends*.
- AC5: The user's precise location is sent only as query parameters and **never stored**.

**FR-NEAR-2 (MUST): Ranking algorithm** (implemented in SQL function `friend_picks_near`)
For each place within the radius, consider each visible friend's/circle member's **latest** visit to it. A visit qualifies if `overall_rating >= 3.5 OR would_recommend = true`.

```
visit_score  = ((overall_rating - 3) / 2)          -- range -1..1
             + (would_recommend ? 0.5 : 0)
             * recency_weight                      -- exp(-age_days / 540)
place_score  = SUM(visit_score) + 0.3 * LN(1 + qualifying_friend_count)
final_score  = place_score / (1 + distance_km / radius_km)
```
Order by `final_score DESC`, limit 50. Apply all active MAP filters.
- AC1: SQL tests with fixture data confirm the order for at least 4 scenarios: closer vs better-rated, one 5★ friend vs three 4★ friends, old vs recent visit, and the would-recommend tie-breaker.

### 5.9 Social: feed, reactions, comments, who's been here (SOC)

**FR-SOC-1 (MUST): Activity feed `/feed`**
Reverse-chronological, cursor-paginated (20 per page, infinite scroll). Event types:
- `visit_logged`: a friend's or circle member's visit visible to me (card: avatar, "Rahul rated **Toit** ★4.5", photos carousel, tags, review excerpt, dishes, reactions, comment count)
- `circle_wishlist_added`: "Priya added **Meghana Foods** to *Office foodies* wishlist"
- `list_published`: a friend published a public list
- AC1: The feed is computed by an SQL function (`get_feed(before, limit)`) using the same visibility rules as everywhere else. No separate fan-out table in v1.
- AC2: Pull-to-refresh. A "New posts" pill appears when newer items exist (polling every 60 s or Supabase Realtime).
- AC3: Feed filter chips: All · Friends · each circle.

**FR-SOC-2 (MUST): Reactions**
On a visit: 😋 Yum · 🔥 Fire · ❤️ Love · 📌 Want to go. Max one per type per user. 📌 also adds the place to my personal wishlist (with `recommended_by_visit_id`).
- AC1: Counts update optimistically. Tapping the count shows who reacted.

**FR-SOC-3 (MUST): Comments**
Flat comments on visits (≤ 1000 chars). The author can delete their own comment; the visit owner can delete any comment on their visit. Soft-delete shows "comment removed".
- AC1: Only users who can see the visit can see or post comments.
- AC2: @mentions are out of scope for v1.

**FR-SOC-4 (MUST): Who's been here**
On the place page and map bottom sheet: friends and circle members who visited (latest visit each, visible to me), with avatar, rating, date and a review snippet, sorted by recency. Also shows "X friends have this on their wishlist".
- AC1: Private visits never appear. Circle-visibility visits appear only to members of the selected circles.

### 5.10 Public lists (LST)

**FR-LST-1 (MUST): Create & edit lists**
Title (≤ 80), description (≤ 500), cover emoji. Items: place + optional note (≤ 280). Drag to reorder. Max 100 items.

**FR-LST-2 (MUST): Publish**
Toggle **Public**. This generates the URL `/l/[slug]-[shortid]`, viewable without login.
- AC1: The public page is server-rendered and shows title, author display name and avatar, item cards (name, area, note, author's own overall rating if they have a visit, *not* their full review), a map of all items, and Open Graph meta tags with a generated preview image.
- AC2: Unpublishing makes the URL return 404 immediately.
- AC3: Signed-in viewers get "Add to my wishlist" per item and "Save all to wishlist". Signed-out viewers get a sign-up CTA.
- AC4: The page never exposes other users' data or private visits.

**FR-LST-3 (SHOULD): Lists on profile**
The profile shows the user's lists (public ones to everyone with access to the profile, private ones only to the owner).

### 5.11 Notifications (NTF)

**FR-NTF-1 (MUST): In-app notifications**
Bell icon with unread badge, page `/notifications`. Types: friend request received / accepted, joined your circle, reaction on your visit, comment on your visit, comment on a visit you commented on, someone added to your circle's wishlist.
- AC1: Notifications are created by DB triggers (not client code).
- AC2: "Mark all read". Items older than 90 days are pruned.
- Web push notifications are **out of scope** for v1.

### 5.12 PWA (PWA)

**FR-PWA-1 (MUST):** Web app manifest (name "Platemates", description "Share your foodprint.", icons 192/512/maskable, theme colour, `display: standalone`, start_url `/map`), plus a service worker that caches the app shell and static assets so the app passes the browser's installability checks.
**FR-PWA-2 (MUST):** An "Install app" prompt after the user's 2nd session (Android/desktop via `beforeinstallprompt`; iOS gets a one-time "Add to Home Screen" hint).
**FR-PWA-3 (MUST):** Share target: sharing a Google Maps/Zomato link *to* the installed PWA (Android) opens `/add?url=…` and runs import (Web Share Target API).
- Offline data access is **out of scope** (shell only; show an "You're offline" banner).

---

## 6. Visibility & privacy rules (authoritative)

A viewer **V** can see visit **X** (owned by **O**) if any of:
1. V = O
2. `X.visibility = 'friends'` and V and O are accepted friends
3. `X.visibility = 'circles'` and V is a member of at least one circle in `visit_circles(X)`, *and* O is still a member of that circle

Also:
- Photos, dishes, tags, reactions and comments inherit the visit's visibility.
- Personal wishlists are visible to the owner only. Friends see only an aggregate count of friends who have the place on their wishlist.
- Circle wishlists are visible to circle members only.
- Public lists show places and list notes only, never visits beyond the author's own overall star rating.
- Places themselves (name and location) are not secret: any member can see any place row.
- The user's live location is never persisted.

All of this **must be enforced by Postgres Row Level Security** (`NFR-SEC-1`). The UI only reflects it.

---

## 7. Non-functional requirements

### Security (SEC)
- **NFR-SEC-1 (MUST):** RLS is enabled on every table in `public` with explicit policies. No table without policies. The `service_role` key exists only in server env vars, never in client bundles.
- **NFR-SEC-2 (MUST):** Visibility logic lives in `SECURITY DEFINER` SQL helpers (`can_view_visit(visit_id, viewer)`, `are_friends(a,b)`, `is_circle_member(circle, user)`) with a pinned `search_path`. Policies call these helpers.
- **NFR-SEC-3 (MUST):** All server inputs are validated with Zod. Text is length-limited at both DB (CHECK) and API level.
- **NFR-SEC-4 (MUST):** Rate limits: link import 10/min/user, place search 60/min/user, comments 30/min/user, friend requests 30/hour/user.
- **NFR-SEC-5 (MUST):** The link-import redirect follower has the SSRF guard (FR-PLC-2 AC3).
- **NFR-SEC-6 (SHOULD):** Automated RLS tests (pgTAP or SQL test scripts via Supabase CLI) cover each rule in §6 with positive and negative cases.

### Performance (PERF)
- **NFR-PERF-1:** LCP < 2.5 s on a mid-range Android phone over 4G for `/map` and `/feed`.
- **NFR-PERF-2:** `friend_picks_near` and bbox queries return in < 300 ms p95 with 10k places / 50k visits (GiST index on `places.location`).
- **NFR-PERF-3:** Feed page query < 300 ms p95.
- **NFR-PERF-4:** Initial JS for `/map` < 250 KB gzipped, excluding MapLibre (lazy-loaded).

### External-service etiquette (EXT)
- **NFR-EXT-1 (MUST):** All OSM-ecosystem calls (Photon, Nominatim, Overpass) go through our server, with a descriptive `User-Agent`/`Referer`, response caching (≥ 24 h for POI/bbox queries), and request throttling. **Nominatim's policy forbids autocomplete**: use Photon for typeahead and Nominatim only for one-off geocoding (≤ 1 req/s).
- **NFR-EXT-2 (MUST):** Keep the public endpoints/limits in a single config module so we can swap to self-hosted or paid instances later.
- **NFR-EXT-3 (MUST):** Show OSM attribution (ODbL) wherever OSM-derived data or tiles are displayed.
- **NFR-EXT-4:** Before launch, re-check the current usage policies of OpenFreeMap, Photon, Nominatim and Overpass.

### Usability & accessibility (UX)
- **NFR-UX-1:** Mobile-first, works from a 360 px width. Desktop uses a two-pane layout (list + map).
- **NFR-UX-2:** WCAG 2.1 AA: colour contrast, focus states, labelled controls, and star ratings operable by keyboard and screen reader.
- **NFR-UX-3:** Light and dark themes (system default).
- **NFR-UX-4:** Units: km, ₹ (INR), dates as `14 Dec 2026`, timezone from the device.
- **NFR-UX-5:** Every list has a designed empty state with a next action.
- **NFR-UX-6:** Skeleton loaders and optimistic updates for reactions, wishlist and comments.

### Reliability & ops (OPS)
- **NFR-OPS-1:** All schema changes go through Supabase migrations in `supabase/migrations`. Seed in `supabase/seed.sql`.
- **NFR-OPS-2:** Environments: local (Supabase CLI + Docker), production. Preview deploys per PR on Vercel.
- **NFR-OPS-3:** Error tracking (Sentry free tier) and basic product analytics (privacy-friendly, e.g. PostHog or Umami; no location data).
- **NFR-OPS-4:** Note: Supabase free-tier projects may pause after inactivity. For an always-on portfolio demo, add a scheduled keep-alive ping or upgrade.

### Code quality (CQ)
- **NFR-CQ-1:** TypeScript `strict`. No `any` without a comment explaining why.
- **NFR-CQ-2:** DB types generated via `supabase gen types typescript`, never handwritten.
- **NFR-CQ-3:** ESLint + Prettier. Unit tests (Vitest) for parsers, scoring and utilities. Playwright e2e for the 5 critical flows: sign up → onboard; add place via link; log visit; friend request → see friend's visit in feed; Near me returns a friend pick.

---

## 8. Architecture

```
┌──────────────────────────── Next.js (App Router, TS) on Vercel ─────────────────────────────┐
│  React Server Components + Client Components                                                │
│  UI: Tailwind CSS + shadcn/ui · State/data: TanStack Query · Forms: React Hook Form + Zod   │
│  Map: MapLibre GL JS (react-map-gl/maplibre) + OpenFreeMap tiles · PWA: Serwist             │
│                                                                                             │
│  Route handlers (/api/*, Node runtime):                                                     │
│   • /api/places/search      → DB, then Photon, then Overpass (cached, rate-limited)         │
│   • /api/places/import-link → GMaps/Zomato URL parser + safe redirect follower              │
│   • /api/osm/bbox           → Overpass restaurants in viewport (zoom ≥ 15, cached)          │
│   • /api/og/list/[slug]     → OG image for public lists                                     │
└───────────────────────────────┬─────────────────────────────────────────────────────────────┘
                                │ supabase-js (user JWT) — RLS enforced
┌───────────────────────────────▼─────────────────────────────────────────────────────────────┐
│ Supabase                                                                                    │
│  Postgres 15+ with PostGIS, pg_trgm, citext · RLS on all tables                             │
│  SQL functions (RPC): friend_picks_near, places_in_bbox, get_feed, place_friend_summary,    │
│                       search_places_local, can_view_visit, are_friends, is_circle_member    │
│  Triggers: notifications, wishlist auto-dedupe, updated_at, price-band tag                  │
│  Auth (Google OAuth, magic link) · Storage (visit-photos, avatars) · Realtime (optional)    │
│  Cron/Edge Function: demo reset, notification pruning, OSM cache cleanup                    │
└─────────────────────────────────────────────────────────────────────────────────────────────┘
External (via server only): Photon · Nominatim · Overpass · OpenFreeMap tiles (client direct)
```

**Key choices and reasons:**
- **Supabase RPC for reads with complex visibility** (feed, near-me, bbox): one round trip, and RLS-consistent because the helpers run inside Postgres.
- **Next.js route handlers only for things that need the server**: third-party calls, secrets, caching, URL parsing. Simple CRUD goes directly from client to Supabase under RLS.
- **Cache table `osm_cache(key, payload jsonb, fetched_at)`** for Overpass/Photon responses (TTL 24 h), so public instances aren't hammered.

**Suggested repo layout**
```
/app                 # routes (see §10)
/components          # ui/, map/, visit/, place/, feed/ ...
/lib
  /supabase          # client.ts, server.ts, types.ts (generated)
  /osm               # photon.ts, overpass.ts, nominatim.ts, cache.ts
  /import            # gmaps.ts, zomato.ts, safe-fetch.ts (+ __tests__)
  /validation        # zod schemas
/config              # place-categories.ts, tags.ts, limits.ts, external-services.ts
/supabase
  /migrations        # numbered SQL
  /tests             # RLS + function tests
  seed.sql
/e2e                 # Playwright
```

---

## 9. Data model (Postgres)

```sql
-- Extensions
create extension if not exists postgis;
create extension if not exists pg_trgm;
create extension if not exists citext;

-- Enums
create type place_category    as enum ('restaurant');           -- extend later: 'cafe_bar','attraction',...
create type place_source      as enum ('osm','user','gmaps_link','zomato_link');
create type visit_visibility  as enum ('friends','circles','private');
create type friendship_status as enum ('pending','accepted','blocked');
create type circle_role       as enum ('owner','admin','member');
create type dish_verdict      as enum ('must_try','good','skip');
create type tag_kind          as enum ('cuisine','diet','price','vibe');
create type wishlist_status   as enum ('open','done','removed');
create type wishlist_priority as enum ('high','normal');
create type reaction_kind     as enum ('yum','fire','love','want');

-- Profiles
create table profiles (
  id                 uuid primary key references auth.users on delete cascade,
  username           citext unique not null check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name       text not null check (char_length(display_name) between 1 and 50),
  avatar_path        text,
  bio                text check (char_length(bio) <= 160),
  home_city          text,
  home_location      geography(Point,4326),
  default_visibility visit_visibility not null default 'friends',
  is_demo            boolean not null default false,
  created_at         timestamptz not null default now()
);

-- Friendships (one row per pair)
create table friendships (
  id           uuid primary key default gen_random_uuid(),
  requester_id uuid not null references profiles on delete cascade,
  addressee_id uuid not null references profiles on delete cascade,
  status       friendship_status not null default 'pending',
  created_at   timestamptz not null default now(),
  responded_at timestamptz,
  check (requester_id <> addressee_id)
);
create unique index friendships_pair_uq
  on friendships (least(requester_id, addressee_id), greatest(requester_id, addressee_id));

-- Circles
create table circles (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 50),
  description text check (char_length(description) <= 200),
  emoji       text,
  owner_id    uuid not null references profiles,
  invite_code text unique not null default encode(gen_random_bytes(6),'hex'),
  created_at  timestamptz not null default now()
);
create table circle_members (
  circle_id uuid references circles on delete cascade,
  user_id   uuid references profiles on delete cascade,
  role      circle_role not null default 'member',
  joined_at timestamptz not null default now(),
  primary key (circle_id, user_id)
);

-- Places
create table places (
  id            uuid primary key default gen_random_uuid(),
  category      place_category not null default 'restaurant',
  name          text not null check (char_length(name) between 1 and 120),
  location      geography(Point,4326) not null,
  address       text,
  locality      text,
  city          text,
  country_code  char(2),
  osm_type      text check (osm_type in ('node','way','relation')),
  osm_id        bigint,
  osm_tags      jsonb,                     -- cuisine, opening_hours, phone, website...
  source        place_source not null,
  source_url    text,
  created_by    uuid references profiles on delete set null,
  is_flagged    boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (osm_type, osm_id)
);
create index places_location_gix on places using gist (location);
create index places_name_trgm    on places using gin (name gin_trgm_ops);

-- Visits
create table visits (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references profiles on delete cascade,
  place_id         uuid not null references places on delete cascade,
  visited_on       date not null check (visited_on <= current_date),
  overall_rating   numeric(2,1) not null check (overall_rating between 0.5 and 5 and (overall_rating*2) = floor(overall_rating*2)),
  rating_food      smallint check (rating_food between 1 and 5),
  rating_ambience  smallint check (rating_ambience between 1 and 5),
  rating_service   smallint check (rating_service between 1 and 5),
  rating_value     smallint check (rating_value between 1 and 5),
  would_recommend  boolean,
  price_per_person integer check (price_per_person between 0 and 100000),
  review           text check (char_length(review) <= 2000),
  visibility       visit_visibility not null default 'friends',
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index visits_place_user_idx on visits (place_id, user_id, visited_on desc);
create index visits_user_created_idx on visits (user_id, created_at desc);

create table visit_circles (
  visit_id  uuid references visits on delete cascade,
  circle_id uuid references circles on delete cascade,
  primary key (visit_id, circle_id)
);

create table dishes (
  id       uuid primary key default gen_random_uuid(),
  visit_id uuid not null references visits on delete cascade,
  name     text not null check (char_length(name) between 1 and 80),
  verdict  dish_verdict not null default 'good',
  note     text check (char_length(note) <= 280),
  position smallint not null default 0
);

create table photos (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null references profiles on delete cascade,
  visit_id     uuid not null references visits on delete cascade,
  dish_id      uuid references dishes on delete set null,
  storage_path text not null unique,
  width        int, height int,
  position     smallint not null default 0,
  created_at   timestamptz not null default now()
);

create table tags (
  id    smallserial primary key,
  slug  text unique not null,
  label text not null,
  kind  tag_kind not null,
  sort  smallint not null default 0
);
create table visit_tags (
  visit_id uuid references visits on delete cascade,
  tag_id   smallint references tags,
  primary key (visit_id, tag_id)
);

-- Wishlists (personal XOR circle)
create table wishlist_items (
  id                      uuid primary key default gen_random_uuid(),
  place_id                uuid not null references places on delete cascade,
  owner_user_id           uuid references profiles on delete cascade,
  circle_id               uuid references circles on delete cascade,
  added_by                uuid not null references profiles on delete cascade,
  note                    text check (char_length(note) <= 280),
  priority                wishlist_priority not null default 'normal',
  recommended_by_visit_id uuid references visits on delete set null,
  status                  wishlist_status not null default 'open',
  done_visit_id           uuid references visits on delete set null,
  created_at              timestamptz not null default now(),
  check ((owner_user_id is null) <> (circle_id is null))
);
create unique index wishlist_personal_open_uq on wishlist_items (owner_user_id, place_id) where status = 'open' and owner_user_id is not null;
create unique index wishlist_circle_open_uq   on wishlist_items (circle_id, place_id)     where status = 'open' and circle_id is not null;

-- Social
create table reactions (
  visit_id   uuid references visits on delete cascade,
  user_id    uuid references profiles on delete cascade,
  kind       reaction_kind not null,
  created_at timestamptz not null default now(),
  primary key (visit_id, user_id, kind)
);
create table comments (
  id         uuid primary key default gen_random_uuid(),
  visit_id   uuid not null references visits on delete cascade,
  author_id  uuid not null references profiles on delete cascade,
  body       text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- Lists
create table lists (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references profiles on delete cascade,
  title       text not null check (char_length(title) between 1 and 80),
  description text check (char_length(description) <= 500),
  emoji       text,
  is_public   boolean not null default false,
  slug        text unique,                      -- set on first publish: kebab(title)-shortid
  published_at timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create table list_items (
  list_id  uuid references lists on delete cascade,
  place_id uuid references places on delete cascade,
  position int not null,
  note     text check (char_length(note) <= 280),
  primary key (list_id, place_id)
);

-- Notifications
create table notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references profiles on delete cascade,
  type       text not null,
  actor_id   uuid references profiles on delete cascade,
  payload    jsonb not null default '{}',
  read_at    timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on notifications (user_id, created_at desc);

-- External cache
create table osm_cache (
  key        text primary key,
  payload    jsonb not null,
  fetched_at timestamptz not null default now()
);
```

**Required SQL functions (RPC)**

| Function | Purpose |
|---|---|
| `are_friends(a uuid, b uuid) → bool` | Accepted friendship check |
| `is_circle_member(c uuid, u uuid) → bool` | Membership check |
| `can_view_visit(v uuid, viewer uuid) → bool` | Implements §6; used by RLS on visits, dishes, photos, visit_tags, reactions, comments |
| `latest_visible_visits(viewer uuid)` | View/CTE: latest visible visit per (user, place) for friends + circle members, excluding the viewer |
| `places_in_bbox(min_lng, min_lat, max_lng, max_lat, layers text[], filters jsonb)` | Map pins with per-layer flags and aggregates (friend_count, friend_avg, my_status) |
| `friend_picks_near(lat, lng, radius_m, filters jsonb, hide_visited bool)` | Ranked results per FR-NEAR-2 |
| `place_friend_summary(place uuid)` | Who's been here, aggregate rating, top dishes, wishlist count |
| `get_feed(before timestamptz, lim int, scope jsonb)` | Unified feed per FR-SOC-1 |
| `search_places_local(q text, lat, lng, lim int)` | Trigram + distance search |
| `find_duplicate_places(name text, lat, lng, within_m int default 150)` | Duplicate detection |

**Required triggers**
- `updated_at` maintenance on places, visits, lists.
- On friendship/circle_members/reactions/comments/wishlist insert → insert `notifications`.
- On visit insert/update with `price_per_person` → sync price-band tag unless manually overridden.
- On `profiles` delete → storage cleanup via Edge Function (queue table or webhook).

**Storage buckets**
- `avatars`: public read, owner write.
- `visit-photos`: private. Read policy calls `can_view_visit` on the visit id parsed from the path. Owner-only write/delete.

---

## 10. Screens & routes

Bottom nav (mobile): **Map · Near me · ➕ Add · Feed · Profile**. Bell icon in the top bar.

| Route | Screen | Key FRs |
|---|---|---|
| `/` | Landing (signed out) / redirect to `/map` | AUTH-5 |
| `/login`, `/onboarding` | Auth | AUTH-1, 2 |
| `/map` | Map home with layers, filters, list toggle | MAP-1..3 |
| `/near` | Friend picks near me | NEAR-1, 2 |
| `/add` | Search / paste link / add manually | PLC-1..4 |
| `/place/[id]` | Place detail | PLC-5, SOC-4, VIS-5 |
| `/visit/new?place=…`, `/visit/[id]`, `/visit/[id]/edit` | Log, view, edit visit | VIS-1..6, SOC-2, 3 |
| `/feed` | Activity feed | SOC-1 |
| `/wishlist` | Tabs: Mine · each circle | WSH-1..3 |
| `/friends` | Friends, requests, search, invite link | FRD-1..3 |
| `/circles`, `/circles/[id]`, `/c/join/[code]` | Circles | CIR-1..5 |
| `/lists`, `/lists/[id]/edit` | My lists | LST-1, 3 |
| `/l/[slug]` | Public list (SSR, no auth) | LST-2 |
| `/u/[username]`, `/invite/[username]` | Profile, invite | AUTH-3, FRD-3 |
| `/notifications`, `/settings` | | NTF-1, AUTH-4 |

---

## 11. Server API (Next.js route handlers)

| Method & path | Request | Response | Notes |
|---|---|---|---|
| `GET /api/places/search?q&lat&lng&limit` | q ≥ 2 chars | `{ results: PlaceCandidate[] }` with `source: 'db'\|'osm'`, `placeId?`, `osm?` | Merges DB + Photon (+ Overpass fallback); 24 h cache per (q, rounded lat/lng) |
| `POST /api/places/resolve-osm` | `{ osm_type, osm_id }` | `{ placeId }` | Upserts OSM POI into `places` |
| `POST /api/places/import-link` | `{ url }` | `{ status: 'matched'\|'new'\|'needs_pin', candidates[], parsed: { name?, lat?, lng?, locality?, city? } }` | FR-PLC-2/3; SSRF guard; 10/min |
| `GET /api/osm/bbox?bbox&zoom` | zoom ≥ 15 | GeoJSON FeatureCollection | Overpass, tile-keyed 24 h cache |
| `GET /api/og/list/[slug]` | | PNG | OG image |

Everything else uses supabase-js directly (CRUD under RLS) or `supabase.rpc(...)`.

**Overpass query template (restaurants in bbox)**
```
[out:json][timeout:15];
(
  nwr["amenity"~"^(restaurant|cafe|fast_food|food_court|ice_cream)$"]({{s}},{{w}},{{n}},{{e}});
  nwr["shop"~"^(bakery|confectionery)$"]({{s}},{{w}},{{n}},{{e}});
);
out center tags 500;
```
Keep the tag filter in `config/place-categories.ts`.

---

## 12. Seed & demo data

- **Tags:** the full catalogue from FR-VIS-4.
- **Demo world (Bangalore):** 1 demo user + 6 fake friends with avatars, 2 circles ("Office foodies", "College gang"), ~60 real OSM restaurants across Indiranagar, Koramangala, HSR, Jayanagar, Malleshwaram and Whitefield, ~150 visits with varied ratings, dishes and tags (photos optional: use placeholder food illustrations, not scraped images), wishlists, a few comments and reactions, and 2 public lists.
- The seed script must be idempotent (`supabase/seed.sql` + `scripts/seed-demo.ts`).

---

## 13. Build order (for vibe coding)

Each phase ends with a working, deployable app. Give the agent one phase at a time, along with §6, §9 and the FRs listed.

| Phase | Scope | Done when |
|---|---|---|
| **0. Setup** | Next.js + TS strict, Tailwind, shadcn/ui, Supabase CLI local, migrations folder, Vercel deploy, env handling, ESLint/Prettier, Vitest, Playwright | Hello-world deployed; CI runs lint + tests |
| **1. Auth & profile** | AUTH-1..4, profiles table + RLS | Can sign up, onboard, edit profile, delete account |
| **2. Places & map** | PLC-1..5, 7; MAP-1 (my layers only); OSM proxy + cache; import-link parsers with unit tests | Can find/import/add a place and see it on the map |
| **3. Visits** | VIS-1..6, tags seed, photos, storage RLS | Can log, edit and view rich visits; history works |
| **4. Wishlist** | WSH-1, WSH-3 (personal), map wishlist layer | To-do list on map; auto-done on visit |
| **5. Friends & circles** | FRD-1..3, CIR-1..5, visibility helpers + RLS tests (§6) | Friend's and circle's visits visible exactly per §6 |
| **6. Social** | SOC-1..4, NTF-1, WSH-2 (circle wishlists) | Feed, reactions, comments, who's been here, notifications |
| **7. Discovery** | MAP-1 friend/circle layers, MAP-2, MAP-3, NEAR-1..2 with SQL ranking tests | Near me returns correctly ranked friend picks with filters |
| **8. Public lists** | LST-1..3, OG images | Public list link works signed out |
| **9. PWA & polish** | PWA-1..3, empty states, a11y pass, perf budget, demo seed (AUTH-5), README | Installable; Lighthouse PWA/perf/a11y ≥ 90; demo works |

**Standing instructions for the coding agent**
1. Write the migration and RLS policy **before** the UI for any new table.
2. Never use the service-role key in client code. Never disable RLS to "make it work".
3. Never call Google Maps/Places APIs or scrape Google/Zomato pages.
4. Regenerate Supabase types after every migration.
5. Add/adjust tests for every FR acceptance criterion you implement.
6. Keep external endpoints, limits, tag catalogue and place categories in `/config`.

---

## 14. Out of scope for v1 (future backlog)

| Item | Note |
|---|---|
| Other place types (cafés/bars as separate type, attractions, stays) | Schema ready via `place_category` |
| New-area push alerts | Needs web push + background location; PWA limits on iOS |
| Taste-match score | Similarity between users' ratings to weight recommendations |
| "Where should we eat?" group voting | Circle poll among shortlisted places |
| Private notes feature | `private` visit visibility partly covers this |
| Offline data / sync | Shell-only caching in v1 |
| Native apps (Capacitor/React Native) | Reuse the Supabase backend |
| @mentions, threaded replies, DMs | |
| Contacts import, Instagram/WhatsApp sharing cards | |
| Importing Google Maps "Saved places" (Takeout) in bulk | Takeout JSON/CSV import |
| Moderation tooling / reporting abuse | Needed before any public scale |

---

## 15. Open questions

1. **Name & domain:** ~~Name~~ *Resolved: "Platemates", tagline "Platemates: Share your foodprint."* Still to do: check domain/trademark availability.
2. **Should circle members who aren't your friends appear in Near me?** Current spec: yes, via circle-visibility visits only.
3. **OSM coverage gaps:** if Photon misses many Bangalore restaurants in testing, consider a periodic Overpass import for target cities into `places`.
4. **Hosting a public demo long term:** free-tier pausing (NFR-OPS-4) may require a paid tier or keep-alive.
5. **Analytics tool choice:** PostHog vs Umami.
