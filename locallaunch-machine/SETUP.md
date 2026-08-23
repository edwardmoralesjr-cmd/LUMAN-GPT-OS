# Setup Guide

Exact steps to get every external service configured. Do these in order — later steps
(Stripe webhook, admin promotion) depend on earlier ones existing.

## 1. Supabase

1. Create a project at [supabase.com](https://supabase.com) (or use an existing org).
2. **Project Settings → API**: copy the **Project URL** and the **anon / publishable**
   key into `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
3. Same page, reveal the **service_role** key → `SUPABASE_SERVICE_ROLE_KEY`. This key
   bypasses Row Level Security — never expose it to the browser, never commit it.
4. **Run the migration.** Either:
   - **SQL Editor** (fastest): paste the full contents of
     `supabase/migrations/0001_init.sql` and run it, or
   - **Supabase CLI**: `supabase link --project-ref <ref>` then `supabase db push`.
5. **Auth settings** (Authentication → Providers → Email):
   - Decide whether to require email confirmation before sign-in. If you disable it for
     faster local testing, `components/auth/register-form.tsx` already handles the
     "session returned immediately" case.
   - **Authentication → URL Configuration**: set **Site URL** to your app's URL
     (`http://localhost:3000` for local dev, your production domain later) and add
     `<site-url>/auth/callback` to **Redirect URLs**. Email confirmation and password
     reset links both route through `/auth/callback`.
6. **Storage** — the migration already creates both buckets (`brand-assets`,
   `generated-assets`) as private with RLS policies. Nothing else to do here.
7. **Promote yourself to admin** once you've signed up through the app:
   ```sql
   update public.profiles set role = 'admin' where email = 'you@example.com';
   ```
   Then visit `/admin`.

## 2. Stripe

1. Create products and recurring/one-time prices — either in the Dashboard
   (**Products → Add product**) or via the CLI:
   ```bash
   stripe products create --name "One-Time Marketing Kit"
   stripe prices create --product <id> --unit-amount 3900 --currency usd

   stripe products create --name "Starter"
   stripe prices create --product <id> --unit-amount 2900 --currency usd --recurring[interval]=month

   stripe products create --name "Growth"
   stripe prices create --product <id> --unit-amount 5900 --currency usd --recurring[interval]=month

   stripe products create --name "Pro"
   stripe prices create --product <id> --unit-amount 9900 --currency usd --recurring[interval]=month
   ```
2. Copy each resulting `price_...` id into `STRIPE_PRICE_ONE_TIME`, `STRIPE_PRICE_STARTER`,
   `STRIPE_PRICE_GROWTH`, `STRIPE_PRICE_PRO`. **The app trusts nothing else about
   pricing** — `config/plans.ts` is the only place these ids are read, and the server
   resolves every checkout through it.
3. **Developers → API keys**: copy the secret key into `STRIPE_SECRET_KEY` and the
   publishable key into `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`. Use `sk_test_...`/
   `pk_test_...` until you're ready to go live.
4. **Customer Portal** (Settings → Billing → Customer portal): enable it, and turn on
   "Customers can cancel subscriptions" and "Customers can update payment methods" at
   minimum.
5. **Webhook endpoint** (Developers → Webhooks → Add endpoint):
   - URL: `https://<your-domain>/api/stripe/webhook`
   - Events to send: `checkout.session.completed`, `customer.subscription.created`,
     `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid`,
     `invoice.payment_failed`
   - Copy the **Signing secret** into `STRIPE_WEBHOOK_SECRET`.
   - **Local testing**: run `stripe listen --forward-to localhost:3000/api/stripe/webhook`
     and use the secret it prints instead.
6. **Stripe Tax** (optional, Settings → Tax): if you enable it, set
   `STRIPE_TAX_ENABLED=true` — `lib/stripe/checkout.ts` passes `automatic_tax.enabled`
   straight through. The app does not calculate or file tax itself; configuring
   registrations and thresholds correctly is the account owner's responsibility.

## 3. Anthropic (AI provider)

1. Create a key at [console.anthropic.com](https://console.anthropic.com) → API Keys.
2. Set `ANTHROPIC_API_KEY`. Leave `AI_PROVIDER=anthropic` and `AI_MODEL` as-is unless you
   want a different Claude model — see `lib/ai/providers/anthropic.ts` for where it's read.

## 4. Resend (email)

1. Create an account at [resend.com](https://resend.com), verify a sending domain
   (**Domains → Add Domain**, then add the DNS records it gives you).
2. **API Keys → Create API Key** → `RESEND_API_KEY`.
3. Set `EMAIL_FROM` to an address on the verified domain, e.g.
   `"LocalLaunch Machine <hello@yourdomain.com>"`.
4. Without this configured, `lib/email/provider.ts` logs and skips sends instead of
   throwing — useful for early development, but obviously required before launch.

## 5. Cron secret (background job processing)

Generate one: `openssl rand -hex 32` → `CRON_SECRET`. See DEPLOYMENT.md for wiring up the
scheduler that calls `/api/cron/process-jobs` with it.

## 6. Vercel (or your chosen host)

See DEPLOYMENT.md for the full deployment walkthrough — env vars, cron/scheduler setup,
and domain configuration.

## 7. Demo data (optional)

For visual QA or a demo without spending on AI generation: sign up a dedicated account
(e.g. `demo@locallaunchmachine.com`), then run `supabase/seed-demo.sql` against your
project (SQL Editor or `psql`). It seeds a complete example business — "Greenway Lawn &
Landscape" — with a full realistic campaign (social posts, a video concept, an ad, an
email, an SMS, review responses) so the dashboard has something to show immediately.
It does not generate real graphic/PDF/CSV/ZIP files (those need an actual generation run
through the AI pipeline) — the Downloads/Graphics pages will show their empty state for
the demo campaign. Never run this against a real customer's account.

## Environment variable reference

Every variable is documented inline in `.env.example` — copy it to `.env.local` for local
development and fill in the real values from the steps above.
