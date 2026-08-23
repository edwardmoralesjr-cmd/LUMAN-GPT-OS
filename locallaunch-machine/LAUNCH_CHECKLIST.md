# Launch Checklist

Work through this in order. The "Final System Test" section is a single connected
walkthrough — do it in Stripe **test mode** first; only repeat it in live mode once
everything else on this list is checked.

## Infrastructure

- [ ] Production domain connected to the Vercel project
- [ ] HTTPS active (automatic via Vercel once the domain is verified)
- [ ] Production Supabase project created (separate from any dev/staging project)
- [ ] `supabase/migrations/0001_init.sql` applied to the production project
- [ ] RLS verified — run `./supabase/tests/run_rls_test.sh` against a scratch DB (or
      re-derive the same checks manually in the Supabase SQL editor against production
      data with two real test accounts)
- [ ] Database backups configured (Supabase project settings — daily backups are on by
      default on paid plans; confirm the retention window meets your needs)

## Stripe

- [ ] Live-mode products created for all 4 plans
- [ ] Live Price IDs set in production env vars (`STRIPE_PRICE_*`)
- [ ] Live-mode webhook endpoint registered, pointed at
      `https://<domain>/api/stripe/webhook`, signing secret set
- [ ] Customer Portal configured and enabled in live mode
- [ ] Stripe Tax decision made and configured if applicable (see SETUP.md §2.6) — or
      explicitly deferred with that decision recorded somewhere your team will see it
- [ ] Live `STRIPE_SECRET_KEY` / `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` set

## AI / Email

- [ ] Production Anthropic API key set, with billing/usage alerts configured on the
      Anthropic account
- [ ] Production email domain verified in Resend
- [ ] A real test email sent and received from each template in `lib/email/templates.ts`

## Content / legal

- [ ] Privacy Policy reviewed by a qualified professional (currently a template — see the
      banner on `/legal/privacy`)
- [ ] Terms of Service reviewed
- [ ] Refund Policy reviewed
- [ ] AI Content Disclaimer reviewed
- [ ] Support email address decided and working (update footer/emails if it changes)

## Operational

- [ ] Background-job scheduler live and hitting `/api/cron/process-jobs` with the
      production `CRON_SECRET` every 1-2 minutes (see DEPLOYMENT.md §4)
- [ ] Error monitoring in place (at minimum: Vercel's built-in function logs reviewed for
      the first real traffic; consider Sentry or similar for anything beyond that)
- [ ] Analytics working — `usage_events` is populated automatically; confirm the admin
      dashboard's metrics reflect real activity

## Final System Test (run this whole sequence once, in Stripe test mode)

1. [ ] Create a new customer account
2. [ ] Choose the **Growth** plan from `/pricing`
3. [ ] Complete Stripe test Checkout (`4242 4242 4242 4242`, any future expiry/CVC)
4. [ ] Confirm the webhook fired and a `subscriptions` row exists with `status: active`
5. [ ] Complete the business onboarding questionnaire
6. [ ] Trigger marketing pack generation ("Create Marketing Pack")
7. [ ] Watch the dashboard progress through every stage to `complete`
8. [ ] Verify the marketing calendar shows scheduled content across the month
9. [ ] Verify social posts, video concepts, ads, emails, SMS, and review responses are
       all present and distinct (not repetitive)
10. [ ] Verify branded graphics rendered correctly (check all 3 sizes)
11. [ ] Download the Marketing Plan PDF and confirm it's complete and readable
12. [ ] Download the CSV calendar and the ZIP kit
13. [ ] Copy a piece of content and confirm a `content_copied` usage event was recorded
14. [ ] Edit a piece of content and confirm the edit persists (and the original is
       still recoverable in the database)
15. [ ] Regenerate a single item and confirm only that item changes
16. [ ] Open the Stripe Customer Portal from `/dashboard/billing`
17. [ ] In Stripe test mode, advance the test clock (or manually trigger
       `invoice.paid` via the Stripe CLI) to simulate a renewal
18. [ ] Confirm a second campaign was created for the new billing period — and only one
19. [ ] Simulate a payment failure (`4000 0000 0000 9995` on a new subscription, or via
       the Stripe CLI's `invoice.payment_failed` trigger)
20. [ ] Confirm the account shows a billing warning and that **no** new monthly
        entitlement was granted while `past_due`
21. [ ] Confirm the customer received a "payment failed" email with a working
        "Update Billing" link
22. [ ] As an admin account, confirm the new user, subscription, and campaigns are
        visible in `/admin`
23. [ ] Test the full flow on a real mobile device (not just a resized browser window)

Only once every box above is checked — and the same sequence has been spot-checked in
**live mode** with one real low-dollar transaction — is this ready to announce publicly.
