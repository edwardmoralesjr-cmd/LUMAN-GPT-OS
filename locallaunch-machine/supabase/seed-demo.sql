-- ==============================================================================
-- Demo data seed — Greenway Lawn & Landscape
-- ==============================================================================
-- Populates a complete, realistic example marketing pack for visual QA and
-- demos, WITHOUT calling the AI provider or touching Storage (no generated
-- graphics/PDF/CSV/ZIP files — those need a real generation run; this seed
-- only covers the database-backed content you can browse in the dashboard).
--
-- Prerequisite: sign up a real account through the app first (e.g.
-- demo@locallaunchmachine.com) — this script looks that user up by email
-- rather than inserting into auth.users directly, since Supabase's real
-- auth.users table has many internal columns beyond what's safe to
-- hand-construct outside the Auth API.
--
-- Usage (Supabase SQL Editor or psql), after signing up the demo account:
--   \set demo_email 'demo@locallaunchmachine.com'
--   \i supabase/seed-demo.sql
-- Or edit the email literal below directly and run it as-is.
--
-- Demo data is real rows owned by a real account — it is not visually or
-- structurally distinguishable from production data other than by which
-- account it's under. Use a dedicated demo account; never seed this against
-- a real customer's account.
-- ==============================================================================

do $$
declare
  demo_user_id uuid;
  demo_business_id uuid;
  demo_campaign_id uuid;
begin
  select user_id into demo_user_id from public.profiles where email = 'demo@locallaunchmachine.com';

  if demo_user_id is null then
    raise exception 'No account found for demo@locallaunchmachine.com — sign up that account through the app first.';
  end if;

  insert into public.businesses (
    owner_user_id, name, business_type, industry, website, phone, email,
    city, state, service_area, years_in_business,
    primary_service, additional_services, highest_value_service,
    ideal_customer, customer_age_range, geographic_focus, customer_type,
    common_customer_problem, reason_customers_choose_us, onboarding_completed_at
  ) values (
    demo_user_id, 'Greenway Lawn & Landscape', 'LLC', 'Landscaping', 'https://greenwaylandscape.example.com',
    '555-201-4477', 'hello@greenwaylandscape.example.com', 'Round Rock', 'TX', 'Within 25 miles of Round Rock, TX',
    '9 years',
    'Weekly lawn mowing and maintenance', 'Seasonal cleanups, mulching, irrigation repair', 'Full-property maintenance plans',
    'Homeowners in established neighborhoods who want a reliable, no-surprises lawn crew', '35-65', 'Round Rock and northern Austin suburbs', 'b2c',
    'Their previous lawn company was inconsistent or stopped showing up', 'On-time service, flat predictable pricing, and a crew that communicates',
    now()
  )
  returning id into demo_business_id;

  insert into public.brand_profiles (
    business_id, personality, tone, phrases_to_use, phrases_to_avoid, competitor_differentiation,
    current_offers, seasonal_promotions, upcoming_events, priority_offering, desired_cta,
    primary_goals, platform_preferences, primary_color, secondary_color, accent_color
  ) values (
    demo_business_id,
    array['friendly', 'trustworthy', 'professional'], 'Warm and straightforward — like a neighbor who happens to be a lawn care expert',
    'Reliable crew. Flat pricing. No surprises.', 'cheap, discount-only messaging', 'We show up on the same day every week and text you before we arrive',
    '10% off first month for new maintenance plan customers', 'Fall cleanup packages available through November', null,
    'Fall cleanup packages', 'Call or request a free quote online',
    array['generate_leads', 'increase_repeat_customers', 'increase_reviews'], array['facebook', 'instagram', 'google_business', 'email'],
    '#0d9488', '#134e4a', '#f59e0b'
  );

  insert into public.campaigns (
    business_id, user_id, plan_id, billing_period_reference, campaign_month, title, strategy, status, generation_progress, completed_at
  ) values (
    demo_business_id, demo_user_id, 'growth', 'demo-seed-2026-09', '2026-09-01',
    'Fall Cleanup Season',
    jsonb_build_object(
      'brief', jsonb_build_object(
        'audience', 'Homeowners in established Round Rock-area neighborhoods',
        'positioning', 'The reliable, flat-rate lawn crew that actually shows up',
        'valueProposition', 'Predictable weekly service with a crew that communicates',
        'tone', 'Warm and straightforward',
        'campaignObjective', 'Fill fall cleanup bookings and grow maintenance plan signups',
        'offers', array['10% off first month for new maintenance plan customers', 'Fall cleanup packages through November'],
        'messagingPillars', array['Reliability', 'Flat predictable pricing', 'Local, communicative crew'],
        'differentiators', array['Same-day-every-week scheduling', 'Text alerts before arrival'],
        'callsToAction', array['Call for a free quote', 'Book your fall cleanup'],
        'seasonalOpportunities', array['Fall leaf cleanup', 'Pre-winter mulching'],
        'prohibitedMessaging', array['No specific customer count was given — do not state one', 'No awards or certifications were provided']
      ),
      'strategy', jsonb_build_object(
        'campaignTheme', 'Fall Cleanup Season',
        'campaignNarrative', 'Position Greenway as the crew homeowners call before winter — consistent, fast, and easy to book.',
        'weeklyThemes', jsonb_build_array(
          jsonb_build_object('weekNumber', 1, 'theme', 'Fall cleanup awareness', 'focus', 'Educate on why fall cleanup matters'),
          jsonb_build_object('weekNumber', 2, 'theme', 'Maintenance plan value', 'focus', 'Promote the flat-rate plan'),
          jsonb_build_object('weekNumber', 3, 'theme', 'Social proof', 'focus', 'Reviews and crew spotlight'),
          jsonb_build_object('weekNumber', 4, 'theme', 'Booking urgency', 'focus', 'Limited fall slots remaining')
        ),
        'contentPillars', array['Reliability', 'Seasonal expertise', 'Community trust'],
        'promotionalRhythm', 'One promotional post per week, remainder educational/community',
        'ctaStrategy', 'Drive to phone calls and the free-quote form, alternating weekly'
      )
    ),
    'complete', 100, now()
  )
  returning id into demo_campaign_id;

  insert into public.content_items (campaign_id, type, platform, scheduled_date, title, original_content, favorite) values
  (demo_campaign_id, 'social_post', 'instagram', '2026-09-03', 'Fall Cleanup Awareness',
    jsonb_build_object('label','Fall Cleanup Awareness','platform','instagram','recommendedDate','2026-09-03',
      'hook','Leaves pile up faster than you think.','postText','Fall cleanup isn''t just about looks — matted leaves smother your lawn before winter. Book your cleanup before the rush.',
      'cta','Call for a free quote','hashtags', array['#lawncare','#fallcleanup','#roundrocktx'],'objective','leads','category','educational'),
    true),
  (demo_campaign_id, 'social_post', 'facebook', '2026-09-10', 'Maintenance Plan Value',
    jsonb_build_object('label','Maintenance Plan Value','platform','facebook','recommendedDate','2026-09-10',
      'hook','Same crew. Same day. Every week.','postText','No more guessing when your lawn crew shows up. Our maintenance plans mean flat pricing and a schedule you can count on.',
      'cta','Ask about our maintenance plans','hashtags', array['#lawncare'],'objective','conversion','category','promotional'),
    false),
  (demo_campaign_id, 'social_post', 'google_business', '2026-09-17', 'Crew Spotlight',
    jsonb_build_object('label','Crew Spotlight','platform','google_business','recommendedDate','2026-09-17',
      'hook','Meet the crew behind every job.','postText','Same faces, every visit. Our crew knows your property and treats it like their own.',
      'cta','Read our reviews','hashtags', array[]::text[],'objective','trust','category','social_proof'),
    false);

  insert into public.content_items (campaign_id, type, scheduled_date, title, original_content) values
  (demo_campaign_id, 'video_concept', null, 'Before/After Fall Cleanup',
    jsonb_build_object('label','Before/After Fall Cleanup','hook','Watch this yard transform in 90 seconds.',
      'concept','Time-lapse style before/after of a fall cleanup job, ending on the finished property.',
      'shotSequence', array['Wide shot of leaf-covered yard','Crew working (sped up)','Close-up of cleared flower beds','Final wide shot of finished yard'],
      'onScreenText', array['BEFORE','AFTER'], 'spokenScript', null, 'cta','Book your cleanup today','approximateDurationSeconds', 30,
      'caption','From buried to beautiful. Fall cleanup season is here.'));

  insert into public.content_items (campaign_id, type, platform, title, original_content) values
  (demo_campaign_id, 'advertisement', 'facebook', 'Fall Cleanup Ad',
    jsonb_build_object('label','Fall Cleanup Ad','platform','facebook','objective','leads',
      'headline','Fall Cleanup, Done Right','primaryCopy','Don''t let leaves bury your lawn this fall. Greenway''s cleanup crews are booking now — flat pricing, no surprises.',
      'description','Serving Round Rock and northern Austin suburbs.','cta','Get a Free Quote',
      'audienceConcept','Homeowners aged 35-65 within 25 miles of Round Rock, TX','creativeConcept','Before/after yard photo with bold headline overlay'));

  insert into public.content_items (campaign_id, type, platform, title, original_content) values
  (demo_campaign_id, 'email', 'email', 'Fall Cleanup Email',
    jsonb_build_object('label','Fall Cleanup Email','purpose','seasonal_offer','subject','Your fall cleanup slot is waiting',
      'previewText','Book before the fall rush fills up.',
      'body','Hi there — fall cleanup season is here, and slots are filling fast. Book now to get your property cleared before winter.',
      'cta','Book My Fall Cleanup'));

  insert into public.content_items (campaign_id, type, platform, title, original_content) values
  (demo_campaign_id, 'sms', 'sms', 'Fall Cleanup SMS',
    jsonb_build_object('label','Fall Cleanup SMS','message','Fall cleanup slots are filling up! Reply YES for a free quote from Greenway Lawn & Landscape.',
      'cta','Reply YES','objective','leads'));

  insert into public.content_items (campaign_id, type, title, original_content) values
  (demo_campaign_id, 'review_response', 'Five-Star Response',
    jsonb_build_object('label','Five-Star Response','reviewType','five_star',
      'responseTemplate','Thank you so much for the kind words! We''re glad the crew could keep your yard looking great — see you next visit.')),
  (demo_campaign_id, 'review_response', 'Negative Review Response',
    jsonb_build_object('label','Negative Review Response','reviewType','negative',
      'responseTemplate','We''re sorry to hear this — this isn''t the experience we aim for. Please reach out to us directly so we can make it right. [Personalize with specifics before posting.]'));

  insert into public.generation_jobs (campaign_id, status, current_stage, attempts, completed_at)
  values (demo_campaign_id, 'complete', 'done', 1, now());

  raise notice 'Demo data seeded for business_id=%, campaign_id=%', demo_business_id, demo_campaign_id;
end
$$;
