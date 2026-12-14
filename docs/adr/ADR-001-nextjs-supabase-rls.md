# ADR-001: Single Next.js app + Supabase, RLS as the authorisation boundary

- **Status:** accepted
- **Date:** 2026-12-14

## Context
Portfolio-grade full-stack app, free-tier budget, solo developer working with AI agents. Privacy between friends/circles is the highest-impact risk (R-02).

## Options considered
1. Separate API service + SPA: more moving parts, more hosting cost.
2. Next.js only, authorisation in route handlers: a handler bug leaks data.
3. **Next.js + Supabase, with Postgres RLS enforcing access.**

## Decision
One Next.js app (App Router, TypeScript strict) on Vercel talking to Supabase. Authorisation lives in Postgres (RLS + read-only `security definer` helpers with a pinned `search_path`). Route handlers and server actions use the caller's JWT. The service-role key is used only by cron/maintenance jobs, never in user-request paths. Simple CRUD goes straight to Supabase; route handlers exist only for third-party calls, secrets and URL parsing.

## Consequences
- A server bug cannot bypass access rules; the DB is the single source of truth.
- Every table ships with policies in the same migration; an RLS test suite is required (from R9 in CI).
- Complex reads are SQL RPCs, so SQL skills and tests matter.
