-- Release: R0        Requirement: FR-AUTH-2 (minimal), plan 2.5.1 / 2.5.7 (sign-up gating)
-- Purpose: minimal profiles table + DB-level sign-up gate (defence in depth behind SIGNUP_MODE).
-- Step: expand (new tables/functions only)
-- Reversal: drop policy/functions/tables in reverse order (profiles, signup_allowlist). Tables are empty/unused by older app versions.
-- Data-loss risk: none

create extension if not exists citext with schema extensions;

-- ---------------------------------------------------------------- allowlist
-- Emails permitted to create a profile while signup is restricted (R0-R7: owner only).
-- Populated manually by the owner (see DD-07). Never exposed through the API.
create table public.signup_allowlist (
  email      extensions.citext primary key,
  created_at timestamptz not null default now()
);
alter table public.signup_allowlist enable row level security;
-- Intentionally NO policies: deny-all for anon/authenticated. Only the security-definer
-- function below (and the service role / SQL editor) can read it.
revoke all on public.signup_allowlist from anon, authenticated;

-- ---------------------------------------------------------------- profiles
create table public.profiles (
  id           uuid primary key references auth.users on delete cascade,
  username     extensions.citext unique not null check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name text not null check (char_length(display_name) between 1 and 50),
  created_at   timestamptz not null default now()
);
alter table public.profiles enable row level security;

-- ---------------------------------------------------------------- helpers
-- Read-only, pinned search_path. True if the caller's JWT email is allowlisted.
create function public.signup_allowed()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.signup_allowlist a
    where a.email = (select auth.jwt() ->> 'email')::extensions.citext
  );
$$;
revoke all on function public.signup_allowed() from public;
grant execute on function public.signup_allowed() to authenticated;

-- Username availability check for onboarding (FR-AUTH-2 AC1). Returns only a boolean,
-- so it leaks nothing beyond "taken or not".
create function public.is_username_available(candidate text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (
    select 1 from public.profiles p where p.username = lower(candidate)::extensions.citext
  );
$$;
revoke all on function public.is_username_available(text) from public;
grant execute on function public.is_username_available(text) to authenticated;

-- ---------------------------------------------------------------- policies
-- Own row only until friends exist (R9).
create policy profiles_select_own on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

-- Insert only for yourself, and only if the sign-up gate allows it.
create policy profiles_insert_own_if_allowed on public.profiles
  for insert to authenticated
  with check (id = (select auth.uid()) and public.signup_allowed());

create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- No delete policy: account deletion arrives in R8 (cascades from auth.users).

grant select, insert, update on public.profiles to authenticated;

-- ---------------------------------------------------------------- health
-- Used by the keep-alive/health route (anon). Returns no data.
create function public.ping()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$ select true; $$;
revoke all on function public.ping() from public;
grant execute on function public.ping() to anon, authenticated;
