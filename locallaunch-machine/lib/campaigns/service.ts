import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPlanById } from "@/config/plans";

interface EnsureCampaignArgs {
  businessId: string;
  userId: string;
  planId: string;
  /**
   * Stable per-billing-period key: a Stripe invoice id for subscription
   * renewals, or a Stripe checkout session id for one-time purchases.
   * Combined with the DB unique constraint on
   * (business_id, billing_period_reference), this is what makes campaign
   * creation idempotent no matter how many times a webhook is retried or
   * this function is called.
   */
  billingPeriodReference: string;
  campaignMonth: Date;
}

/**
 * Idempotently creates a campaign + its generation job for a billing
 * period. Safe to call multiple times with the same
 * (businessId, billingPeriodReference) pair — only the first call creates
 * anything; subsequent calls return the existing campaign untouched.
 */
export async function ensureCampaignForBillingPeriod({
  businessId,
  userId,
  planId,
  billingPeriodReference,
  campaignMonth,
}: EnsureCampaignArgs) {
  const admin = createAdminClient();
  const plan = getPlanById(planId);
  if (!plan) {
    throw new Error(`ensureCampaignForBillingPeriod: unknown plan id "${planId}"`);
  }

  const { data: existing } = await admin
    .from("campaigns")
    .select("*")
    .eq("business_id", businessId)
    .eq("billing_period_reference", billingPeriodReference)
    .maybeSingle();

  if (existing) {
    return { campaign: existing, created: false };
  }

  const { data: campaign, error: insertError } = await admin
    .from("campaigns")
    .insert({
      business_id: businessId,
      user_id: userId,
      plan_id: planId,
      billing_period_reference: billingPeriodReference,
      campaign_month: campaignMonth.toISOString().slice(0, 10),
      status: "queued",
      generation_progress: 0,
    })
    .select("*")
    .single();

  if (insertError) {
    // Unique violation (23505) means a concurrent call already created it
    // (e.g. two webhook deliveries racing) — treat as success, not error.
    if (insertError.code === "23505") {
      const { data: raceWinner } = await admin
        .from("campaigns")
        .select("*")
        .eq("business_id", businessId)
        .eq("billing_period_reference", billingPeriodReference)
        .single();
      if (raceWinner) return { campaign: raceWinner, created: false };
    }
    throw insertError;
  }

  const { error: jobError } = await admin.from("generation_jobs").insert({
    campaign_id: campaign.id,
    status: "queued",
    current_stage: "brief",
    attempts: 0,
  });

  // Same race-safety: unique(campaign_id) means a duplicate insert here is
  // harmless, not a real failure.
  if (jobError && jobError.code !== "23505") {
    throw jobError;
  }

  await admin.from("usage_events").insert({
    user_id: userId,
    campaign_id: campaign.id,
    event_type: "campaign_generated",
    metadata: { stage: "queued", billing_period_reference: billingPeriodReference },
  });

  return { campaign, created: true };
}

/** Resolves the single business owned by a user (MVP: one business/user). */
export async function getPrimaryBusinessForUser(userId: string) {
  const admin = createAdminClient();
  const { data } = await admin
    .from("businesses")
    .select("*")
    .eq("owner_user_id", userId)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  return data;
}
