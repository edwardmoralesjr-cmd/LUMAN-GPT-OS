-- ==============================================================================
-- LocalLaunch Machine — Initial schema
-- ==============================================================================
-- Applies to a Supabase Postgres project. Run via `supabase db push` or the
-- Supabase SQL editor. See SETUP.md for the full walkthrough.
--
-- Ownership chain: auth.users -> profiles -> businesses -> brand_profiles
--                                          -> campaigns -> content_items
--                                                        -> generated_assets
-- RLS policies below always resolve ownership back to auth.uid() through
-- this chain. Service-role (server-only) access bypasses RLS entirely and
-- is used only for webhooks, background jobs, and admin routes that have
-- already verified the caller's role.

create extension if not exists "pgcrypto";

-- ------------------------------------------------------------------------------
-- profiles
-- ------------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  name text,
  email text not null,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'One row per auth.users row. Created automatically on signup via trigger.';

-- ------------------------------------------------------------------------------
-- businesses
-- ------------------------------------------------------------------------------
create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  business_type text,
  industry text,
  website text,
  phone text,
  email text,
  city text,
  state text,
  service_area text,
  description text,
  years_in_business text,
  primary_service text,
  additional_services text,
  highest_value_service text,
  ideal_customer text,
  customer_age_range text,
  geographic_focus text,
  customer_type text check (customer_type in ('b2b', 'b2c', 'both')),
  common_customer_problem text,
  reason_customers_choose_us text,
  onboarding_completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists businesses_owner_user_id_idx on public.businesses (owner_user_id);

-- ------------------------------------------------------------------------------
-- brand_profiles (one-to-one with businesses for MVP; architected 1:1 but
-- keyed so a future 1:many is a non-breaking change)
-- ------------------------------------------------------------------------------
create table if not exists public.brand_profiles (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null unique references public.businesses (id) on delete cascade,
  personality text[] not null default '{}',
  tone text,
  phrases_to_use text,
  phrases_to_avoid text,
  competitor_differentiation text,
  current_offers text,
  seasonal_promotions text,
  upcoming_events text,
  priority_offering text,
  desired_cta text,
  primary_goals text[] not null default '{}',
  platform_preferences text[] not null default '{}',
  primary_color text,
  secondary_color text,
  accent_color text,
  logo_path text,
  secondary_logo_path text,
  business_photo_path text,
  messaging_preferences jsonb not null default '{}'::jsonb,
  generated_marketing_summary jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- onboarding_drafts — autosave for the wizard before a business/brand profile
-- formally exists. One draft per user.
-- ------------------------------------------------------------------------------
create table if not exists public.onboarding_drafts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  current_step integer not null default 0,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- subscriptions
-- ------------------------------------------------------------------------------
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  stripe_customer_id text not null,
  stripe_subscription_id text unique,
  stripe_price_id text,
  plan_id text not null,
  status text not null default 'incomplete' check (
    status in ('incomplete', 'incomplete_expired', 'trialing', 'active', 'past_due', 'canceled', 'unpaid', 'paused')
  ),
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  -- The Stripe invoice id of the most recent paid invoice for this
  -- subscription. Used as campaigns.billing_period_reference so exactly
  -- one campaign is created per billing cycle, and as the anchor a
  -- customer-triggered "Build This Month" action attaches its campaign to
  -- when onboarding finishes after the webhook already fired.
  latest_invoice_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists subscriptions_user_id_idx on public.subscriptions (user_id);
create index if not exists subscriptions_stripe_customer_id_idx on public.subscriptions (stripe_customer_id);

-- ------------------------------------------------------------------------------
-- purchases (one-time payments)
-- ------------------------------------------------------------------------------
create table if not exists public.purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  stripe_customer_id text,
  stripe_checkout_session_id text unique,
  stripe_payment_intent_id text,
  plan_id text not null,
  amount_cents integer not null,
  currency text not null default 'usd',
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'refunded')),
  created_at timestamptz not null default now()
);

create index if not exists purchases_user_id_idx on public.purchases (user_id);

-- ------------------------------------------------------------------------------
-- campaigns ("marketing packs")
-- ------------------------------------------------------------------------------
create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  plan_id text not null,
  -- Stable key for "one campaign per billing period": the Stripe invoice id
  -- for subscriptions, or the checkout session id for one-time purchases.
  -- The unique constraint below is what makes generation idempotent against
  -- duplicate webhook delivery.
  billing_period_reference text not null,
  campaign_month date not null,
  title text,
  strategy jsonb,
  status text not null default 'queued' check (
    status in ('queued', 'analyzing', 'building_strategy', 'generating_content', 'generating_graphics', 'creating_files', 'complete', 'failed')
  ),
  generation_progress integer not null default 0 check (generation_progress between 0 and 100),
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (business_id, billing_period_reference)
);

create index if not exists campaigns_business_id_idx on public.campaigns (business_id);
create index if not exists campaigns_user_id_idx on public.campaigns (user_id);

-- ------------------------------------------------------------------------------
-- content_items
-- ------------------------------------------------------------------------------
create table if not exists public.content_items (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  type text not null check (
    type in ('social_post', 'video_concept', 'advertisement', 'email', 'sms', 'review_response')
  ),
  platform text,
  scheduled_date date,
  title text,
  original_content jsonb not null,
  edited_content jsonb,
  metadata jsonb not null default '{}'::jsonb,
  favorite boolean not null default false,
  generation_version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists content_items_campaign_id_idx on public.content_items (campaign_id);
create index if not exists content_items_type_idx on public.content_items (type);
create index if not exists content_items_scheduled_date_idx on public.content_items (scheduled_date);

-- ------------------------------------------------------------------------------
-- generated_assets (graphics, PDFs, exports — stored in private Supabase
-- Storage buckets; storage_path is the object key, not a public URL)
-- ------------------------------------------------------------------------------
create table if not exists public.generated_assets (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  content_item_id uuid references public.content_items (id) on delete set null,
  asset_type text not null check (asset_type in ('graphic_square', 'graphic_portrait', 'graphic_story', 'pdf_plan', 'csv_calendar', 'zip_kit')),
  storage_path text not null,
  dimensions text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists generated_assets_campaign_id_idx on public.generated_assets (campaign_id);

-- ------------------------------------------------------------------------------
-- generation_jobs — background job tracking, one row drives one campaign's
-- pipeline. Resumable/retryable: current_stage records the last completed
-- stage so a retry picks up rather than restarting from scratch.
-- ------------------------------------------------------------------------------
create table if not exists public.generation_jobs (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  status text not null default 'queued' check (
    status in ('queued', 'running', 'complete', 'failed')
  ),
  current_stage text not null default 'brief' check (
    current_stage in ('brief', 'strategy', 'content', 'graphics', 'files', 'done')
  ),
  attempts integer not null default 0,
  last_error text,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (campaign_id)
);

-- ------------------------------------------------------------------------------
-- usage_events — internal analytics + plan-limit accounting
-- ------------------------------------------------------------------------------
create table if not exists public.usage_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  campaign_id uuid references public.campaigns (id) on delete set null,
  event_type text not null check (event_type in (
    'signup', 'checkout_started', 'purchase_completed', 'subscription_started',
    'campaign_generated', 'generation_failed', 'content_copied', 'asset_downloaded',
    'content_regenerated', 'subscription_canceled'
  )),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists usage_events_user_id_idx on public.usage_events (user_id);
create index if not exists usage_events_event_type_idx on public.usage_events (event_type);
create index if not exists usage_events_campaign_id_idx on public.usage_events (campaign_id);

-- ------------------------------------------------------------------------------
-- stripe_events — processed webhook event ids, for idempotent handling
-- ------------------------------------------------------------------------------
create table if not exists public.stripe_events (
  stripe_event_id text primary key,
  type text not null,
  processed_at timestamptz not null default now()
);

-- ==============================================================================
-- updated_at triggers
-- ==============================================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.businesses
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.brand_profiles
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.subscriptions
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.content_items
  for each row execute function public.set_updated_at();

-- ==============================================================================
-- profiles auto-creation on signup
-- ==============================================================================
-- New accounts always start as 'customer'. Promote an operator to admin
-- manually after they sign up (see SETUP.md):
--   update public.profiles set role = 'admin' where email = 'you@example.com';
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (user_id, email, name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'name', null),
    'customer'
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ==============================================================================
-- Row Level Security
-- ==============================================================================
alter table public.profiles enable row level security;
alter table public.businesses enable row level security;
alter table public.brand_profiles enable row level security;
alter table public.onboarding_drafts enable row level security;
alter table public.subscriptions enable row level security;
alter table public.purchases enable row level security;
alter table public.campaigns enable row level security;
alter table public.content_items enable row level security;
alter table public.generated_assets enable row level security;
alter table public.generation_jobs enable row level security;
alter table public.usage_events enable row level security;
alter table public.stripe_events enable row level security;

-- profiles: a user can read/update only their own row.
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = user_id);
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- businesses: full CRUD limited to the owner.
create policy "businesses_select_own" on public.businesses
  for select using (auth.uid() = owner_user_id);
create policy "businesses_insert_own" on public.businesses
  for insert with check (auth.uid() = owner_user_id);
create policy "businesses_update_own" on public.businesses
  for update using (auth.uid() = owner_user_id) with check (auth.uid() = owner_user_id);
create policy "businesses_delete_own" on public.businesses
  for delete using (auth.uid() = owner_user_id);

-- brand_profiles: scoped through businesses.owner_user_id.
create policy "brand_profiles_select_own" on public.brand_profiles
  for select using (
    exists (select 1 from public.businesses b where b.id = business_id and b.owner_user_id = auth.uid())
  );
create policy "brand_profiles_insert_own" on public.brand_profiles
  for insert with check (
    exists (select 1 from public.businesses b where b.id = business_id and b.owner_user_id = auth.uid())
  );
create policy "brand_profiles_update_own" on public.brand_profiles
  for update using (
    exists (select 1 from public.businesses b where b.id = business_id and b.owner_user_id = auth.uid())
  ) with check (
    exists (select 1 from public.businesses b where b.id = business_id and b.owner_user_id = auth.uid())
  );
create policy "brand_profiles_delete_own" on public.brand_profiles
  for delete using (
    exists (select 1 from public.businesses b where b.id = business_id and b.owner_user_id = auth.uid())
  );

-- onboarding_drafts: strictly the owning user.
create policy "onboarding_drafts_all_own" on public.onboarding_drafts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- subscriptions: read-only to the owning user. Writes happen only via the
-- service-role client from the Stripe webhook handler.
create policy "subscriptions_select_own" on public.subscriptions
  for select using (auth.uid() = user_id);

-- purchases: read-only to the owning user.
create policy "purchases_select_own" on public.purchases
  for select using (auth.uid() = user_id);

-- campaigns: read-only to the owning user (created by server-side job logic).
create policy "campaigns_select_own" on public.campaigns
  for select using (auth.uid() = user_id);

-- content_items: scoped through campaigns.user_id. Users MAY update
-- edited_content/favorite on their own content (but not other columns from
-- the client — application code only ever updates those two fields from
-- authenticated user routes).
create policy "content_items_select_own" on public.content_items
  for select using (
    exists (select 1 from public.campaigns c where c.id = campaign_id and c.user_id = auth.uid())
  );
create policy "content_items_update_own" on public.content_items
  for update using (
    exists (select 1 from public.campaigns c where c.id = campaign_id and c.user_id = auth.uid())
  ) with check (
    exists (select 1 from public.campaigns c where c.id = campaign_id and c.user_id = auth.uid())
  );

-- generated_assets: read-only to the owning user, scoped through campaigns.
create policy "generated_assets_select_own" on public.generated_assets
  for select using (
    exists (select 1 from public.campaigns c where c.id = campaign_id and c.user_id = auth.uid())
  );

-- generation_jobs: read-only to the owning user, scoped through campaigns.
create policy "generation_jobs_select_own" on public.generation_jobs
  for select using (
    exists (select 1 from public.campaigns c where c.id = campaign_id and c.user_id = auth.uid())
  );

-- usage_events: read-only to the owning user (insert happens server-side).
create policy "usage_events_select_own" on public.usage_events
  for select using (auth.uid() = user_id);

-- stripe_events: no client access at all; service role only.

-- ==============================================================================
-- Storage buckets (private) — run once. Supabase Storage RLS uses the same
-- auth.uid() model via storage.objects policies. Path convention:
--   {user_id}/{business_id}/logos/...
--   {user_id}/{business_id}/campaigns/{campaign_id}/...
-- ==============================================================================
insert into storage.buckets (id, name, public)
values ('brand-assets', 'brand-assets', false)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('generated-assets', 'generated-assets', false)
on conflict (id) do nothing;

create policy "brand_assets_owner_rw" on storage.objects
  for all using (
    bucket_id = 'brand-assets' and (storage.foldername(name))[1] = auth.uid()::text
  ) with check (
    bucket_id = 'brand-assets' and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "generated_assets_owner_read" on storage.objects
  for select using (
    bucket_id = 'generated-assets' and (storage.foldername(name))[1] = auth.uid()::text
  );
