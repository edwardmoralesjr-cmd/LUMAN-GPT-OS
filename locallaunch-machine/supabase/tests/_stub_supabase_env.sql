-- ==============================================================================
-- Local Supabase environment stub — FOR TESTING ONLY, never run against a
-- real Supabase project (it already provides real auth/storage schemas).
--
-- Recreates just enough of Supabase's auth.* and storage.* surface for
-- supabase/migrations/0001_init.sql to apply cleanly against a plain
-- Postgres instance, and for auth.uid() to behave the way it does in
-- production: reading the caller's user id out of a per-request setting
-- (in real Supabase this is populated from the verified JWT; here the test
-- harness sets it directly via `set request.jwt.claim.sub = '...'`).
-- ==============================================================================

create schema if not exists auth;

create table if not exists auth.users (
  id uuid primary key default gen_random_uuid(),
  email text,
  raw_user_meta_data jsonb not null default '{}'::jsonb
);

create or replace function auth.uid() returns uuid
language sql stable
as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
$$;

create schema if not exists storage;

create table if not exists storage.buckets (
  id text primary key,
  name text not null,
  public boolean not null default false
);

create table if not exists storage.objects (
  id uuid primary key default gen_random_uuid(),
  bucket_id text references storage.buckets (id),
  name text,
  owner uuid
);

alter table storage.objects enable row level security;

-- Mirrors Supabase's real storage.foldername(): splits an object path on
-- '/' and returns every segment except the file name.
create or replace function storage.foldername(name text) returns text[]
language sql immutable
as $$
  select case
    when array_length(string_to_array(name, '/'), 1) > 1
    then (string_to_array(name, '/'))[1 : array_length(string_to_array(name, '/'), 1) - 1]
    else '{}'::text[]
  end;
$$;

-- Role the app queries as post-authentication, matching Supabase's
-- "authenticated" role. RLS only applies to non-owner, non-superuser
-- roles, so tests must SET ROLE to this before running assertions.
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin;
  end if;
end
$$;

grant usage on schema public to authenticated;
grant usage on schema auth to authenticated;
grant usage on schema storage to authenticated;
grant select, insert, update, delete on storage.objects to authenticated;
grant select on storage.buckets to authenticated;
grant execute on function auth.uid() to authenticated;
grant execute on function storage.foldername(text) to authenticated;

-- NOTE: table grants for public.* are deliberately NOT here — those
-- tables don't exist yet until 0001_init.sql runs. Run
-- _grant_authenticated.sql AFTER the migration instead.
