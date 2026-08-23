# Build Status

_Last updated: end of this build session. Update this file as work continues — it's meant
to stay live, not be a one-time snapshot._

## TL;DR

Every phase (1-13) has real, working code behind it — not stubs, not fake buttons. The
full codebase typechecks, lints, and production-builds clean, has an automated test suite
(33 unit tests + a real RLS isolation test run against actual Postgres), and every page
that was checked visually renders correctly and responsively.

**What has NOT been verified yet: any live external service call.** This session had no
Supabase project, Stripe account, Anthropic API key, or Resend account to test against —
per the build brief's own instruction ("when credentials are unavailable, create the
integration completely using environment variables and document exactly what variable
needs to be supplied"), every integration is complete and correctly wired, but the actual
network calls to Stripe/Anthropic/Supabase/Resend have not been exercised. See "Credentials
Required" below and `LAUNCH_CHECKLIST.md` for the walkthrough to run once they exist.

## Completed

- **Phase 1 — Foundation.** Next.js 16 App Router + TypeScript + Tailwind v4, shadcn-style
  UI primitives, ESLint/Prettier, Vitest.
- **Phase 2 — Database + Auth.** Full schema + RLS in
  `supabase/migrations/0001_init.sql`. Email/password auth (register, login, reset,
  email-confirmation callback). `proxy.ts` route protection + `lib/auth/guards.ts`
  server-side guards (defense in depth, per the doc's own warning that a matcher change
  can silently stop covering a route).
- **Phase 3 — Public website.** Homepage, pricing, FAQ, legal pages (flagged for legal
  review, not presented as finished advice), 4 curated industry pages, sitemap/robots,
  per-page metadata. Visually verified via Playwright screenshots at desktop and mobile
  widths; one mobile header overflow bug found and fixed this way.
- **Phase 4 — Onboarding.** 8-step wizard, debounced autosave to `onboarding_drafts`,
  logo/photo upload with MIME/size validation and server-generated filenames, Brand
  Profile created on completion, editable afterward without re-answering everything.
- **Phase 5 — Stripe.** Checkout (one-time + 3 subscription tiers), Customer Portal,
  webhook handler for all 6 required event types, idempotent via `stripe_events`. Price
  IDs are env-var-only and resolved server-side — a browser can never influence what a
  checkout actually charges or unlocks.
- **Phase 6 — AI engine.** Provider abstraction, Anthropic implementation (forced
  tool-use, one self-correcting retry on invalid output), 3-stage pipeline (brief →
  strategy → content), brand-safety system prompt, automated QC pass.
- **Phase 7 — Background jobs.** Resumable/retryable/idempotent one-stage-per-invocation
  pipeline, atomic job claiming, cron sweep endpoint.
- **Phase 8 — Dashboard.** Nav, home (live progress polling), calendar (month/week/list
  views), all 6 content-type sections sharing one card component (copy, edit, favorite,
  regenerate with server-enforced plan limits), graphics gallery, downloads, brand
  profile editor, billing (Stripe Portal), settings + account deletion (cancels any live
  subscription first).
- **Phase 9 — Graphics + downloads.** Two distinct branded templates × 3 sizes rendered
  server-side with bundled webfonts; visually verified (see screenshots taken this
  session). PDF marketing plan, CSV calendar, ZIP kit.
- **Phase 10 — Monthly closed loop.** `invoice.paid` → `ensureCampaignForBillingPeriod` →
  exactly one campaign per billing period, verified by the idempotency test. Payment
  failure marks the subscription `past_due` and emails the customer without touching past
  campaigns or granting a new one.
- **Phase 11 — Admin.** Metrics (MRR estimate, plan distribution, job counts, success
  rate), user search + detail (no payment method details exposed), generation monitor
  with a resumable retry action. Gated by `requireAdmin()`.
- **Phase 12 — QA.** `npm run typecheck && npm run lint && npm run test && npm run build`
  all pass clean. RLS isolation independently verified against real Postgres — see
  `TESTING.md`.
- **Phase 13 — Docs.** This file, plus README, ARCHITECTURE, SETUP, DEPLOYMENT, TESTING,
  LAUNCH_CHECKLIST, `.env.example` (every variable documented inline).

## Explicitly out of scope for this build (documented, not silently dropped)

- Automated posting to social platforms, or sending the generated SMS/emails — the brief
  asks for content only, with the schema already shaped (`platform_preferences`, per-item
  `platform`) so a sending integration is an additive change later.
- A second AI provider implementation — the abstraction exists and is documented in
  `ARCHITECTURE.md`; only Anthropic ships, matching the brief's stated default.
- Google OAuth login — the brief marks this "optional after core functionality works";
  email/password is complete and this is a contained addition to `lib/supabase/*` and the
  login/register forms whenever it's prioritized.

## What genuinely still needs live-credential verification

This is the honest gap. Nothing below is a code defect known at time of writing — it's
work that requires services this sandbox could not provision:

1. **A real Stripe test-mode purchase** for each of the 4 plans, a real webhook delivery
   (via `stripe listen` or a live endpoint), a real subscription renewal, a real payment
   failure, and the Customer Portal actually opening.
2. **A real Anthropic API call** generating an actual brief/strategy/content batch —
   schema validation and the retry path are unit-tested against a mocked SDK, but real
   model output has its own failure modes (rate limits, unexpected refusals, latency)
   that only a live call surfaces.
3. **A real Supabase project**: email confirmation and password-reset emails actually
   arriving, file uploads actually landing in Storage, signed URLs actually resolving.
4. **A real Resend send** — every email template exists and is called at the right
   points, but no email has actually been delivered.
5. **The full click-through browser flow** end to end (signup → pay → onboard → generate
   → view dashboard → download) — individual pages were screenshot-verified in isolation
   during this session; the connected flow through real backends has not been run.

`LAUNCH_CHECKLIST.md` is written as the exact walkthrough to close this gap once
credentials exist — work through it in Stripe test mode before ever flipping to live keys.

## Credentials required from you

See `.env.example` for the full list with inline instructions, and `SETUP.md` for the
step-by-step for each service. Summary of what only you can provide:

- Supabase project URL + anon key + service role key
- Stripe secret/publishable keys, 4 Price IDs, and a webhook signing secret
- An Anthropic API key
- A Resend API key + a verified sending domain
- A `CRON_SECRET` you generate yourself (`openssl rand -hex 32`) for the background-job
  scheduler
- DNS access for your production domain (Cloudflare, or your registrar) — see
  DEPLOYMENT.md §5

No irreversible action (creating Stripe products, registering a domain, going to Stripe
live mode) was taken on your behalf — all of it is deliberately left as documented manual
steps for you to execute with real credentials.

## Known limitations / good next hardening steps

- Regeneration usage is counted from `usage_events` per campaign — correct, but a very
  high-volume account could make that count query non-trivial; an indexed materialized
  counter would be a fine later optimization, not a correctness issue today.
- The one-stage-per-cron-tick pipeline means a full marketing pack takes several minutes
  end to end at a 1-2 minute polling interval, not seconds — this is called out on the
  dashboard via real progress, not a fake spinner, but a tighter interval or a
  `waitUntil`-driven fast path would shorten it further.
- Admin metrics compute on every page load rather than being cached/pre-aggregated — fine
  at current scale, worth revisiting if the admin dashboard is used heavily at high user
  counts.
