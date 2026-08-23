import { NextResponse, after } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ensureCampaignForBillingPeriod } from "@/lib/campaigns/service";
import { processOneJobStage } from "@/lib/jobs/pipeline-runner";

/**
 * "Build This Month" / "Create Marketing Pack" — the customer-triggered
 * counterpart to the Stripe-webhook-triggered auto-renewal path in
 * lib/stripe/webhook-handlers.ts. Both funnel through the same
 * ensureCampaignForBillingPeriod(), so a campaign is created exactly once
 * per billing period regardless of which path gets there first.
 */
export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "You must be signed in." }, { status: 401 });
  }

  const admin = createAdminClient();

  const { data: business } = await admin
    .from("businesses")
    .select("*")
    .eq("owner_user_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!business) {
    return NextResponse.json({ error: "Complete your business profile first." }, { status: 400 });
  }
  if (!business.onboarding_completed_at) {
    return NextResponse.json({ error: "Finish onboarding before building a marketing pack." }, { status: 400 });
  }

  // Resolve the current billing period's reference: an active
  // subscription's most recent paid invoice, or the most recent unfulfilled
  // one-time purchase.
  const { data: subscription } = await admin
    .from("subscriptions")
    .select("*")
    .eq("user_id", user.id)
    .in("status", ["active", "trialing", "past_due"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  let billingPeriodReference: string | null = null;
  let planId: string | null = null;

  if (subscription?.latest_invoice_id) {
    billingPeriodReference = subscription.latest_invoice_id;
    planId = subscription.plan_id;
  } else {
    const { data: purchase } = await admin
      .from("purchases")
      .select("*")
      .eq("user_id", user.id)
      .eq("status", "paid")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (purchase) {
      billingPeriodReference = purchase.stripe_checkout_session_id;
      planId = purchase.plan_id;
    }
  }

  if (!billingPeriodReference || !planId) {
    return NextResponse.json(
      { error: "No paid plan found for your account yet. Complete checkout first." },
      { status: 400 }
    );
  }

  const { campaign, created } = await ensureCampaignForBillingPeriod({
    businessId: business.id,
    userId: user.id,
    planId,
    billingPeriodReference,
    campaignMonth: new Date(),
  });

  if (created) {
    // Best-effort: advance the first pipeline stage immediately so the
    // dashboard shows progress right away instead of waiting for the next
    // cron tick. If this doesn't run to completion (function frozen after
    // response), the cron sweep still picks it up — nothing depends on
    // this succeeding.
    after(async () => {
      try {
        const { data: job } = await admin
          .from("generation_jobs")
          .select("id")
          .eq("campaign_id", campaign.id)
          .maybeSingle();
        if (job) await processOneJobStage(job.id);
      } catch (err) {
        console.error("[campaigns/generate] best-effort kick failed", err);
      }
    });
  }

  return NextResponse.json({ campaignId: campaign.id, created });
}
