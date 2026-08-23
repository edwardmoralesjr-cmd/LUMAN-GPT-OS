# Testing

## Unit / logic tests (Vitest)

```bash
npm run test         # run once
npm run test:watch   # watch mode
```

33 tests across 7 files, no external services required:

| File | Covers |
| --- | --- |
| `__tests__/plans.test.ts` | Plan/entitlement correctness, id resolution never trusts a client-submitted price id |
| `__tests__/ai-qc.test.ts` | Content QC: empty batch, missing CTA, near-duplicate hooks, platform format limits |
| `__tests__/ai-schemas.test.ts` | Structured-output schema validation accepts/rejects correctly |
| `__tests__/ai-provider.test.ts` | Anthropic provider (mocked SDK): valid response, retry-and-recover on invalid output, hard failure after 2 invalid responses, missing tool_use handling |
| `__tests__/campaign-idempotency.test.ts` | `ensureCampaignForBillingPeriod` creates exactly one campaign per billing period under duplicate/concurrent calls — the mechanism duplicate Stripe webhook delivery relies on |
| `__tests__/stripe-webhook-signature.test.ts` | Signature verification accepts a validly-signed payload and rejects a bad signature, a tampered payload, and a wrong-secret signature |
| `__tests__/graphics.smoke.test.ts` | Graphic rendering produces valid PNGs for both templates, with and without a photo |

## RLS isolation test (real Postgres, not a mock)

This is the one explicitly called out as critical in the build brief: **can User A ever
read or write User B's data?** Testing this against a mock would prove nothing — the
guarantee lives entirely in Postgres's row-level security engine. `supabase/tests/` spins
up a throwaway local Postgres database, applies the real migration, and asserts isolation
against actual RLS-enforced queries.

**Requires a local Postgres server** (this repo does not require Docker for it — a native
`postgres` install works):

```bash
# Debian/Ubuntu
sudo apt install postgresql
sudo service postgresql start

# macOS
brew install postgresql@16
brew services start postgresql@16
```

Then, as a Postgres superuser (commonly `postgres`):

```bash
./supabase/tests/run_rls_test.sh
```

This creates a scratch database, applies `supabase/tests/_stub_supabase_env.sql` (a
minimal stand-in for Supabase's `auth.*`/`storage.*` schemas — just enough for the real
migration to apply unmodified), applies the actual `supabase/migrations/0001_init.sql`,
grants the stand-in `authenticated` role table access (mirroring what Supabase grants),
runs `supabase/tests/rls_test.sql`, and drops the database whether the test passes or
fails.

`rls_test.sql` creates two users (A and B), has User A create a business/brand
profile/campaign/content item/storage object, then — switched to User B via
`SET ROLE authenticated` + a session-local `request.jwt.claim.sub` (the same GUC Supabase
populates from a verified JWT) — asserts every one of those reads returns **zero rows**,
not an error and not a masked row, including unscoped `SELECT *` queries and a direct
`UPDATE` attempt. It also asserts User B cannot insert a business row claiming User A as
owner. A clean run prints `PASS: all RLS isolation checks succeeded` and exits 0; any
failure raises an exception naming exactly which check failed and exits non-zero.

Re-run this any time `supabase/migrations/*.sql` changes RLS policies.

## What's not covered by an automated test here

- **End-to-end browser flows** (signup → checkout → onboarding → generation → dashboard)
  are documented as a manual walkthrough in `LAUNCH_CHECKLIST.md`, run against Stripe test
  mode. They require live Supabase/Stripe/Anthropic credentials this environment doesn't
  have — see `BUILD_STATUS.md` for exactly what's been verified with real credentials
  versus what's verified by code review + the tests above.
- **Load/cost testing** for AI generation at scale — see `BUILD_STATUS.md`'s cost-control
  notes for what's tracked (`usage_events`, token counts) versus what still needs
  real-traffic validation.
