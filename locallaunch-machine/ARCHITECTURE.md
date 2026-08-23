# Architecture

## System overview

```
Visitor → Pricing → Sign up/in → Stripe Checkout → Business Onboarding
   → AI Generation (background pipeline) → Marketing Dashboard
   → Copy / Edit / Download → Monthly Renewal → New Marketing Pack
```

```
                         ┌──────────────┐
                         │   Next.js    │  App Router, Server Components,
                         │  (Vercel)    │  Route Handlers
                         └──────┬───────┘
                 ┌──────────────┼──────────────┬───────────────┐
                 ▼              ▼              ▼               ▼
          ┌───────────┐  ┌───────────┐  ┌───────────┐   ┌────────────┐
          │  Supabase │  │  Stripe   │  │ Anthropic │   │   Resend   │
          │ Postgres/ │  │ Checkout/ │  │  (Claude) │   │  (email)   │
          │ Auth/RLS/ │  │ Billing/  │  │           │   │            │
          │ Storage   │  │ Webhooks  │  │           │   │            │
          └───────────┘  └───────────┘  └───────────┘   └────────────┘
```

## Ownership chain / data model

```
auth.users (Supabase Auth)
  └─ profiles                 (1:1 — role, display name)
  └─ businesses                (1:many — architected for multiple businesses per
       │                        user later; MVP UI supports one)
       ├─ brand_profiles        (1:1 per business)
       └─ campaigns              ("marketing packs", 1:many)
            ├─ content_items      (social posts, video concepts, ads, emails,
            │                      SMS, review responses)
            ├─ generated_assets    (graphics, PDF, CSV, ZIP — private Storage)
            └─ generation_jobs      (1:1 — pipeline state for that campaign)

subscriptions, purchases, usage_events, stripe_events — keyed off auth.users,
independent of the business tree (billing survives even if a business record
is ever deleted).
```

Full schema, indexes, constraints, and RLS policies: `supabase/migrations/0001_init.sql`.

Every table exposed to a customer has Row Level Security enabled, with policies that
resolve ownership back to `auth.uid()` — directly for `businesses`, `subscriptions`,
`purchases`, `usage_events`, and `campaigns`; through `businesses.owner_user_id` for
`brand_profiles`; and through `campaigns.user_id` for `content_items`, `generated_assets`,
and `generation_jobs`. This is verified against a real Postgres instance with RLS enforced
in `supabase/tests/rls_test.sql` — see TESTING.md.

## Why sign-up happens right before Checkout, not after

The brief's stated funnel is `Visitor → Pricing → Stripe Checkout → Account → Onboarding`.
Every billing/campaign row in the schema is owned by `auth.users.id` (that's what makes RLS
possible), so a payment fundamentally needs an account to attach to. Two ways to reconcile
that:

1. **Guest checkout, claim the account after payment** by matching Stripe's checkout email
   to a newly created account. Fragile: email mismatches, existing accounts, and abandoned
   claims all need handling, and it briefly leaves paid-but-unclaimed state to reconcile.
2. **Create the account immediately before Checkout** (this build): clicking a plan on
   `/pricing` goes to `/checkout/start?plan=X`, which sends an unauthenticated visitor to
   `/register?next=/checkout/start?plan=X` first. Sign-up is one extra, fast step, and the
   moment it completes the visitor is bounced straight back into Checkout — no separate
   claim flow, no orphaned Stripe customers.

This is a deliberate deviation from the literal funnel order in service of the same
outcome (visitor → paying, onboarded customer) with far less fragility. It's called out
here rather than silently diverging from the brief.

## The generation pipeline

`generation_jobs` drives one `campaigns` row through five stages:

```
brief → strategy → content → graphics → files → done
```

Each stage is implemented in `lib/jobs/pipeline-runner.ts::runStage()`. Critically,
**one HTTP invocation advances a job by exactly one stage**, then returns — it does not
try to run the whole pipeline in one request. That's what makes it safe on serverless:
- A `brief` call might take 5-10s, a `content` call with a large output budget might take
  30-60s. Chaining all five in one request risks a platform timeout on a slow AI response
  and would restart the whole pipeline on retry.
- Because `current_stage` is persisted after every successful stage, a failed or
  interrupted job resumes exactly where it left off — it is genuinely resumable, not just
  retryable from scratch.

`app/api/cron/process-jobs` is the sweep endpoint: it claims up to 5 queued jobs
(`status: queued → running`, guarded by a `WHERE status = 'queued'` compare-and-set so two
overlapping invocations never double-process the same job) and advances each by one stage.
An external scheduler is expected to hit this endpoint every 1-2 minutes — see
DEPLOYMENT.md for why this isn't a Vercel Cron job by default.

`app/api/campaigns/generate` (the customer-facing "Build This Month" button) creates the
job the same way the webhook path does, then makes a best-effort, non-blocking attempt to
advance the first stage immediately via Next's `after()` so the dashboard shows progress
without waiting for the next cron tick — but nothing depends on that succeeding; the cron
sweep is what actually guarantees completion.

### Idempotency, end to end

- **Campaign creation**: `campaigns` has `UNIQUE (business_id, billing_period_reference)`.
  `billing_period_reference` is the Stripe invoice id for a subscription renewal, or the
  Stripe checkout session id for a one-time purchase — a value that is itself unique per
  real-world billing event. `lib/campaigns/service.ts::ensureCampaignForBillingPeriod()` is
  the single chokepoint both the Stripe webhook and the manual "Build This Month" action
  call; a duplicate call (webhook retry, double click) either no-ops against the existing
  row or loses a race to the unique constraint (`23505`) and returns the winner instead of
  erroring. Verified in `__tests__/campaign-idempotency.test.ts`.
- **Webhook events**: `stripe_events.stripe_event_id` is a primary key inserted *before*
  any handler runs; a redelivered event hits the same unique-violation short-circuit.
- **Job claiming**: `generation_jobs` update uses
  `.eq('id', jobId).eq('status', 'queued')` — only the first concurrent caller flips it to
  `running`; the loser's update affects zero rows and it returns immediately.
- **Content/graphics/file writes within a stage**: each stage deletes-then-inserts its own
  rows for the campaign before writing (`content_items`, then the three graphic asset
  types, then the three file asset types), so a retried stage replaces rather than
  duplicates.

## AI provider abstraction

`lib/ai/provider.ts` defines the `AIProvider` interface (`generateStructured<T>`); nothing
outside `lib/ai/` should import an AI SDK directly. `lib/ai/providers/anthropic.ts` is the
default implementation: it forces tool-use (via `tool_choice`) against a JSON-schema
version of the Zod schema (`z.toJSONSchema`) so the model can only respond with structured
data matching the contract, validates the result, and — if validation fails — retries once
with the Zod error fed back to the model so it can self-correct before giving up.

Adding a second provider means adding `lib/ai/providers/<name>.ts` implementing the same
interface and registering it in the `switch` in `lib/ai/provider.ts`; `AI_PROVIDER` picks
which one loads.

### Brand safety

`lib/ai/prompts.ts::BRAND_SAFETY_RULES` is prepended to every generation prompt and
explicitly forbids inventing awards, certifications, guarantees, statistics, years in
business, prices, locations, licenses, or medical/legal claims unless the business
actually provided them. `lib/ai/qc.ts::runContentQC()` runs after every content-batch
generation and blocks completion on empty output, missing CTAs, and platform-format
violations (e.g. an X post over 280 characters), while flagging near-duplicate hooks as a
non-blocking warning.

## Background jobs vs. a queue service

The brief calls for "an appropriate current production-supported solution compatible with
the deployment platform." A dedicated queue (SQS, Upstash QStash-as-broker, etc.) is one
valid answer; this build instead uses the pattern above — a state column on the row it's
processing, advanced by an idempotent HTTP endpoint on a schedule — because it needs zero
additional infrastructure beyond Postgres (already there) and an HTTP scheduler (see
DEPLOYMENT.md for the recommended one). If throughput ever requires it, swapping the cron
sweep for a real queue consumer is a contained change: the stage-processing logic in
`runStage()` doesn't know or care how it was invoked.

## Graphics rendering

`lib/graphics/render.ts` uses `@napi-rs/canvas` (native, no headless browser) with two
distinct templates (`color_block`, `photo_overlay`) across three centrally-defined
dimensions (`lib/graphics/dimensions.ts`: 1080×1080, 1080×1350, 1080×1920). Fonts are
bundled (`assets/fonts/*.woff2`, Inter) and registered explicitly at render time rather
than relying on whatever fonts happen to be on the host OS — necessary for consistent
rendering on a serverless target. Logos and photos are drawn preserving aspect ratio
(`drawLogo`'s `Math.min(...)` scale, `photo_overlay`'s cover-fit `Math.max(...)` scale) —
never stretched.

## What's intentionally NOT built

- **Automated posting to social platforms.** Per the brief, content is generated for the
  customer to copy/download/schedule themselves; `platform_preferences` and per-post
  `platform` fields exist specifically so a posting integration could be added later
  without a schema change.
- **SMS/email sending integrations.** Same reasoning — content only, by design.
- **A second AI provider implementation.** The abstraction is in place and documented
  above; only the Anthropic implementation ships, since that's the default per the brief.
