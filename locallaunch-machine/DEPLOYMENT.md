# Deployment

Default target: **Vercel** (app) + **Supabase** (database/auth/storage) + **Stripe**
(billing) + **Anthropic** (AI) + **Resend** (email). Complete SETUP.md first — this
document assumes every service from it already exists.

## 1. Push to GitHub

Deploy from a GitHub repository (Vercel's Git integration handles preview deployments and
production deploys on push). If you haven't already:

```bash
git init && git add -A && git commit -m "Initial commit"
gh repo create locallaunch-machine --private --source=. --push
```

## 2. Create the Vercel project

1. [vercel.com/new](https://vercel.com/new) → import the GitHub repo.
2. Framework preset: Next.js (auto-detected). Leave build/output settings default.
3. **Environment Variables**: add every variable from `.env.example` with real
   production values (test-mode Stripe keys are fine until you're ready to go live —
   switch to live keys and re-point the webhook in a separate deploy). Set
   `NEXT_PUBLIC_APP_URL` to the production domain you'll use in step 5, even before DNS
   is live.
4. Deploy.

## 3. Point the Stripe webhook at production

Back in the Stripe Dashboard, either update the webhook endpoint from SETUP.md to the
Vercel URL, or add a second endpoint for production alongside a test-mode one. Copy its
signing secret into the Vercel project's `STRIPE_WEBHOOK_SECRET`.

## 4. Background job processing — set up the scheduler

`app/api/cron/process-jobs` needs to be called every 1-2 minutes to advance queued
marketing-pack generations. **Vercel Cron's free tier only supports daily schedules** —
fine for almost nothing here, since a customer waiting on their marketing pack shouldn't
wait a day. Two good options:

**Option A — Vercel Cron, if you're on a Pro plan** (supports per-minute schedules).
Add to `vercel.json` (create it at the repo root if it doesn't exist):
```json
{
  "crons": [
    { "path": "/api/cron/process-jobs", "schedule": "*/2 * * * *" }
  ]
}
```
Vercel Cron calls this without a custom Authorization header by default — either use
[Vercel's cron-secret verification](https://vercel.com/docs/cron-jobs/manage-cron-jobs#securing-cron-jobs)
(it sets a bearer token automatically you can check against `process.env.CRON_SECRET`) or
adjust `app/api/cron/process-jobs/route.ts` to accept Vercel's `x-vercel-cron-signature`
scheme instead of a hand-set header if you go this route.

**Option B — a free external scheduler (works on any Vercel plan).** Point
[cron-job.org](https://cron-job.org) or [Upstash QStash](https://upstash.com/qstash) at:
```
POST https://<your-domain>/api/cron/process-jobs
Authorization: Bearer <CRON_SECRET>
```
every 1-2 minutes. This is what the route handler is written to expect out of the box —
no code change needed.

Either way, the endpoint is idempotent and safe to call more often than necessary (see
ARCHITECTURE.md's idempotency section) — err toward a shorter interval if generation feels
slow.

## 5. Domain / DNS

1. **Vercel project → Settings → Domains** → add your domain.
2. Point DNS at Vercel: if your registrar/DNS is Cloudflare, add the CNAME/A records
   Vercel gives you, and set the proxy status to **DNS only** (grey cloud) for the apex/
   www records Vercel is validating — Cloudflare's proxy can interfere with Vercel's TLS
   issuance until the domain is verified.
3. Update `NEXT_PUBLIC_APP_URL` to the final `https://` domain and redeploy — it's read
   at request time for Stripe redirect URLs, email links, and OpenGraph metadata.
4. Update the Supabase **Site URL** / **Redirect URLs** (SETUP.md step 1.5) to match.
5. Update the Stripe webhook endpoint URL if it was still pointing at a `*.vercel.app`
   preview URL.

## 6. Alternative: Cloudflare-native deployment

Everything here also runs on **Cloudflare Pages/Workers via `@opennextjs/cloudflare`**
(Next.js App Router, Route Handlers, and Node-runtime `proxy.ts` are all supported), which
would put the app on the same network as a Cloudflare-DNS domain. This build does not
include that adapter — Vercel is the better default for a Next.js 16 project with
Turbopack and no existing Cloudflare dependency, and switching later is a deployment-layer
change, not an application one (nothing in `app/`, `lib/`, or the schema is Vercel-
specific). Revisit this only if Cloudflare-native infra becomes a hard requirement.

## 7. Post-deploy smoke test

Before calling it live, walk `LAUNCH_CHECKLIST.md` end to end in Stripe **test mode**
first, then again in **live mode** with a real low-dollar purchase.

## Database migrations going forward

New schema changes go in a new file: `supabase/migrations/0002_<description>.sql`, applied
the same way as `0001_init.sql` (SQL Editor or `supabase db push`). Never edit
`0001_init.sql` after it's been applied anywhere — Supabase (and anyone reading migration
history) assumes migrations are append-only.
