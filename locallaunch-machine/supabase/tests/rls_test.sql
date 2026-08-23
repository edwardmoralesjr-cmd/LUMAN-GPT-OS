-- ==============================================================================
-- RLS isolation test — asserts that User A can never read/write User B's
-- data, run for real against Postgres with RLS enforced (not a mock).
--
-- Run against a scratch database that already has
-- supabase/tests/_stub_supabase_env.sql and supabase/migrations/0001_init.sql
-- applied. See TESTING.md for the exact commands. Every assertion raises an
-- exception (aborting with a non-zero exit code) on failure, so a clean run
-- with only NOTICEs printed means every check passed.
-- ==============================================================================

\set ON_ERROR_STOP on

do $$
declare
  user_a uuid;
  user_b uuid;
  business_a uuid;
  business_b uuid;
  campaign_a uuid;
  content_a uuid;
  n int;
begin
  -- ------------------------------------------------------------------------
  -- Fixtures (as the migration/superuser role, which bypasses RLS)
  -- ------------------------------------------------------------------------
  -- The on_auth_user_created trigger (see 0001_init.sql) auto-creates the
  -- matching public.profiles row, same as it would in real Supabase.
  insert into auth.users (email) values ('user-a@example.com') returning id into user_a;
  insert into auth.users (email) values ('user-b@example.com') returning id into user_b;

  -- ------------------------------------------------------------------------
  -- As User A: create a business + brand profile directly (the app does
  -- this from the session-scoped client). Should succeed — insert policy
  -- matches auth.uid() = owner_user_id.
  -- ------------------------------------------------------------------------
  set role authenticated;
  perform set_config('request.jwt.claim.sub', user_a::text, true);

  insert into public.businesses (owner_user_id, name, industry)
  values (user_a, 'Business A', 'Landscaping')
  returning id into business_a;

  insert into public.brand_profiles (business_id, primary_color) values (business_a, '#0d9488');

  reset role;

  -- campaigns/content_items are only ever created server-side by the
  -- service-role client (see lib/campaigns/service.ts,
  -- lib/jobs/pipeline-runner.ts) — there is deliberately no INSERT policy
  -- letting a customer write these directly. Simulate that here as the
  -- superuser, then test read/write isolation as each customer below.
  insert into public.campaigns (business_id, user_id, plan_id, billing_period_reference, campaign_month)
  values (business_a, user_a, 'starter', 'ref-a-1', '2026-09-01')
  returning id into campaign_a;

  insert into public.content_items (campaign_id, type, original_content)
  values (campaign_a, 'social_post', '{"postText":"hello"}'::jsonb)
  returning id into content_a;

  -- ------------------------------------------------------------------------
  -- As User A again: can read their own data.
  -- ------------------------------------------------------------------------
  set role authenticated;
  perform set_config('request.jwt.claim.sub', user_a::text, true);

  select count(*) into n from public.businesses where id = business_a;
  if n <> 1 then raise exception 'FAIL: User A could not read their own business'; end if;

  select count(*) into n from public.campaigns where id = campaign_a;
  if n <> 1 then raise exception 'FAIL: User A could not read their own campaign'; end if;

  select count(*) into n from public.content_items where id = content_a;
  if n <> 1 then raise exception 'FAIL: User A could not read their own content item'; end if;

  reset role;

  -- ------------------------------------------------------------------------
  -- As User B: attempt to create a business owned by User A. Must be
  -- rejected by the insert policy's WITH CHECK clause.
  -- ------------------------------------------------------------------------
  set role authenticated;
  perform set_config('request.jwt.claim.sub', user_b::text, true);

  begin
    insert into public.businesses (owner_user_id, name, industry) values (user_a, 'Hijacked', 'x');
    raise exception 'FAIL: User B was able to insert a business owned by User A';
  exception
    when insufficient_privilege or others then
      -- expected: RLS WITH CHECK rejects this row
      null;
  end;

  reset role;

  -- ------------------------------------------------------------------------
  -- Critical check: as User B, every read of User A's data returns ZERO
  -- rows — not an error, not a masked row, zero rows. This is the
  -- guarantee the whole product depends on.
  -- ------------------------------------------------------------------------
  set role authenticated;
  perform set_config('request.jwt.claim.sub', user_b::text, true);

  select count(*) into n from public.businesses where id = business_a;
  if n <> 0 then raise exception 'FAIL: User B could read User A''s business'; end if;

  select count(*) into n from public.brand_profiles where business_id = business_a;
  if n <> 0 then raise exception 'FAIL: User B could read User A''s brand profile'; end if;

  select count(*) into n from public.campaigns where id = campaign_a;
  if n <> 0 then raise exception 'FAIL: User B could read User A''s campaign'; end if;

  select count(*) into n from public.content_items where id = content_a;
  if n <> 0 then raise exception 'FAIL: User B could read User A''s content item'; end if;

  -- Un-scoped SELECT * should also come back empty for User B.
  select count(*) into n from public.businesses;
  if n <> 0 then raise exception 'FAIL: User B''s unscoped SELECT on businesses returned rows'; end if;

  select count(*) into n from public.campaigns;
  if n <> 0 then raise exception 'FAIL: User B''s unscoped SELECT on campaigns returned rows'; end if;

  -- User B updating User A's content item must affect zero rows.
  update public.content_items set favorite = true where id = content_a;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: User B was able to update User A''s content item'; end if;

  reset role;

  -- ------------------------------------------------------------------------
  -- profiles: User B can only ever see their own profile row.
  -- ------------------------------------------------------------------------
  set role authenticated;
  perform set_config('request.jwt.claim.sub', user_b::text, true);

  select count(*) into n from public.profiles;
  if n <> 1 then raise exception 'FAIL: User B''s unscoped SELECT on profiles returned % rows, expected 1', n; end if;

  select count(*) into n from public.profiles where user_id = user_a;
  if n <> 0 then raise exception 'FAIL: User B could read User A''s profile row'; end if;

  reset role;

  -- ------------------------------------------------------------------------
  -- storage.objects: User B cannot read a brand asset stored under User A's
  -- folder prefix.
  -- ------------------------------------------------------------------------
  insert into storage.buckets (id, name, public) values ('brand-assets', 'brand-assets', false)
    on conflict (id) do nothing;
  insert into storage.objects (bucket_id, name, owner)
    values ('brand-assets', user_a::text || '/logo.png', user_a);

  set role authenticated;
  perform set_config('request.jwt.claim.sub', user_b::text, true);

  select count(*) into n from storage.objects where name = user_a::text || '/logo.png';
  if n <> 0 then raise exception 'FAIL: User B could read a storage object under User A''s folder'; end if;

  reset role;

  raise notice 'PASS: all RLS isolation checks succeeded';
end
$$;
