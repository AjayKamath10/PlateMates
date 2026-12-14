-- pgTAP: profiles RLS + sign-up gate (R0). Run: npx supabase test db
begin;
select plan(11);

-- fixtures (run as superuser)
insert into auth.users (id, email, aud, role, instance_id)
values
  ('00000000-0000-0000-0000-0000000000a1', 'owner@example.test',    'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000'),
  ('00000000-0000-0000-0000-0000000000b2', 'stranger@example.test', 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000');
insert into public.signup_allowlist (email) values ('owner@example.test');

-- ---- stranger (not allowlisted)
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000000b2","email":"stranger@example.test","role":"authenticated"}', true);

select throws_ok(
  $$ insert into public.profiles (id, username, display_name)
     values ('00000000-0000-0000-0000-0000000000b2', 'stranger', 'Stranger') $$,
  '42501', null, 'non-allowlisted user cannot create a profile');

select is(public.signup_allowed(), false, 'signup_allowed() false for stranger');
select throws_ok($$ select count(*) from public.signup_allowlist $$, '42501', null,
  'allowlist is not readable by authenticated users');

-- ---- owner (allowlisted)
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000000a1","email":"owner@example.test","role":"authenticated"}', true);

select lives_ok(
  $$ insert into public.profiles (id, username, display_name)
     values ('00000000-0000-0000-0000-0000000000a1', 'ajay_k', 'Ajay') $$,
  'allowlisted user can create own profile');

select throws_ok(
  $$ insert into public.profiles (id, username, display_name)
     values ('00000000-0000-0000-0000-0000000000b2', 'someone_else', 'X') $$,
  '42501', null, 'cannot create a profile for another user id');

select throws_ok(
  $$ update public.profiles set username = 'Bad Name!' where id = '00000000-0000-0000-0000-0000000000a1' $$,
  '23514', null, 'username format enforced by CHECK');

select is(public.is_username_available('AJAY_K'), false, 'availability is case-insensitive and sees taken name');
select is(public.is_username_available('free_name'), true, 'availability true for unused name');
select is((select count(*)::int from public.profiles), 1, 'owner sees own profile');

-- ---- stranger cannot read or modify owner's profile
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000000b2","email":"stranger@example.test","role":"authenticated"}', true);

select is((select count(*)::int from public.profiles), 0, 'stranger cannot read owner profile');

with u as (
  update public.profiles set display_name = 'hacked'
  where id = '00000000-0000-0000-0000-0000000000a1' returning 1
)
select is((select count(*)::int from u), 0, 'stranger cannot update owner profile');

select * from finish();
rollback;
