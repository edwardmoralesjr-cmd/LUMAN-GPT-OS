# LocalLaunch Machine

**Your next 30 days of marketing are done.**

LocalLaunch Machine is an automated marketing-generation platform for small, local, and
service businesses. A customer fills out a guided business profile once, and the platform
turns that into a complete monthly marketing pack: social posts, video/reel concepts,
advertisement concepts, email and SMS content, a review-response library, branded graphics,
and a full content calendar — bundled into downloadable PDF/CSV/ZIP files.

This is not a chatbot wrapper. The product is a completed marketing month, produced by a
structured, staged AI pipeline grounded strictly in the business's own information.

## Stack

- **App**: Next.js 16 (App Router), TypeScript, React 19, Tailwind CSS v4
- **Database / Auth / Storage**: Supabase (Postgres, Row Level Security, private Storage
  buckets, email/password auth)
- **Payments**: Stripe (Checkout, Billing, Customer Portal, webhooks)
- **AI**: Anthropic Claude via a replaceable provider abstraction (`lib/ai/provider.ts`)
- **Email**: Resend via a replaceable provider abstraction (`lib/email/provider.ts`)
- **Graphics**: `@napi-rs/canvas` (server-side PNG rendering, bundled webfonts)
- **PDF / CSV / ZIP**: `pdf-lib`, hand-rolled CSV writer, `archiver`
- **Tests**: Vitest (unit/logic), a real Postgres-backed RLS isolation test

## Documentation

| Doc | What it's for |
| --- | --- |
| [`ARCHITECTURE.md`](./ARCHITECTURE.md) | System design, data model, generation pipeline, key decisions |
| [`SETUP.md`](./SETUP.md) | Exact steps to configure Supabase, Stripe, Anthropic, Resend, and env vars |
| [`DEPLOYMENT.md`](./DEPLOYMENT.md) | Deploying to Vercel + Supabase, cron/webhook configuration |
| [`TESTING.md`](./TESTING.md) | How to run the test suite, including the RLS isolation test |
| [`BUILD_STATUS.md`](./BUILD_STATUS.md) | Live status: what's built, in progress, and blocked |
| [`LAUNCH_CHECKLIST.md`](./LAUNCH_CHECKLIST.md) | Pre-launch checklist for going to production |

## Local development

```bash
npm install
cp .env.example .env.local   # fill in real values — see SETUP.md
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
npm run typecheck   # tsc --noEmit
npm run lint         # eslint
npm run test         # vitest
npm run build         # production build
```

## Project structure

```
app/
  (marketing)/        Public site: homepage, pricing, legal, industries
  (auth)/              Login, register, reset password, email verification
  onboarding/           Multi-step business/brand profile wizard
  dashboard/            Customer app: calendar, content, graphics, billing, settings
  admin/                Admin metrics, user lookup, generation job monitor
  api/                  Route handlers (Stripe, onboarding, campaigns, content, cron)
config/
  plans.ts              Single source of truth for pricing + plan entitlements
lib/
  ai/                   Provider abstraction, prompts, schemas, QC, pipeline
  stripe/                Checkout/portal helpers, webhook handlers
  jobs/                  Resumable generation-job pipeline runner
  graphics/, pdf/, exports/   Branded PNGs, marketing-plan PDF, CSV, ZIP
  supabase/              Browser/server/admin Supabase clients
  campaigns/, dashboard/, admin/, onboarding/, email/, storage/, auth/
supabase/
  migrations/            Full schema + RLS policies
  tests/                  RLS isolation test (runs against real Postgres)
components/
  ui/                    shadcn-style primitives
  marketing/, auth/, onboarding/, dashboard/, admin/, emails/
```

## Product philosophy

LocalLaunch Machine is not selling AI credits — it's selling a completed month of
marketing. The interface hides AI/technical terminology ("Build Marketing Pack," not "Run
Generation"), grounds every generated claim strictly in what the business actually
provided (see the brand-safety rules in `lib/ai/prompts.ts`), and treats billing state,
row-level security, and idempotent webhook handling as first-class requirements, not
afterthoughts.
