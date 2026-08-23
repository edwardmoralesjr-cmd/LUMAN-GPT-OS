import "server-only";
import { createClient } from "@/lib/supabase/server";

/**
 * Shared dashboard data loader. Uses the session-scoped Supabase client
 * throughout — every query here is subject to RLS, which is the actual
 * guarantee that one customer can never see another's data. Nothing in
 * the dashboard route tree should reach for the admin client.
 */
export async function getDashboardContext(userId: string) {
  const supabase = await createClient();

  const [{ data: business }, { data: subscription }, { data: purchases }] = await Promise.all([
    supabase.from("businesses").select("*").eq("owner_user_id", userId).maybeSingle(),
    supabase
      .from("subscriptions")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase.from("purchases").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
  ]);

  const { data: campaigns } = business
    ? await supabase
        .from("campaigns")
        .select("*")
        .eq("business_id", business.id)
        .order("created_at", { ascending: false })
    : { data: null };

  const latestCampaign = campaigns?.[0] ?? null;

  return {
    business,
    subscription,
    purchases: purchases ?? [],
    campaigns: campaigns ?? [],
    latestCampaign,
  };
}

export async function getCampaignWithContent(campaignId: string) {
  const supabase = await createClient();
  const [{ data: campaign }, { data: contentItems }, { data: assets }, { data: job }] = await Promise.all([
    supabase.from("campaigns").select("*").eq("id", campaignId).maybeSingle(),
    supabase.from("content_items").select("*").eq("campaign_id", campaignId).order("scheduled_date", { ascending: true }),
    supabase.from("generated_assets").select("*").eq("campaign_id", campaignId),
    supabase.from("generation_jobs").select("*").eq("campaign_id", campaignId).maybeSingle(),
  ]);

  return {
    campaign,
    contentItems: contentItems ?? [],
    assets: assets ?? [],
    job,
  };
}
