import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPlanById, PLAN_LIST } from "@/config/plans";

export async function getAdminMetrics() {
  const admin = createAdminClient();

  const [
    { count: userCount },
    { count: businessCount },
    { data: activeSubs },
    { count: oneTimePurchaseCount },
    { count: campaignCount },
    { count: completeCampaignCount },
    { count: failedCampaignCount },
    { data: jobs },
  ] = await Promise.all([
    admin.from("profiles").select("id", { count: "exact", head: true }),
    admin.from("businesses").select("id", { count: "exact", head: true }),
    admin.from("subscriptions").select("plan_id").in("status", ["active", "trialing"]),
    admin.from("purchases").select("id", { count: "exact", head: true }).eq("status", "paid"),
    admin.from("campaigns").select("id", { count: "exact", head: true }),
    admin.from("campaigns").select("id", { count: "exact", head: true }).eq("status", "complete"),
    admin.from("campaigns").select("id", { count: "exact", head: true }).eq("status", "failed"),
    admin.from("generation_jobs").select("status"),
  ]);

  const mrrCents = (activeSubs ?? []).reduce((sum, s) => {
    const plan = getPlanById(s.plan_id);
    return sum + (plan ? plan.priceUsd * 100 : 0);
  }, 0);

  const planDistribution = PLAN_LIST.map((plan) => ({
    plan: plan.name,
    count: (activeSubs ?? []).filter((s) => s.plan_id === plan.id).length,
  }));

  const jobCounts = {
    queued: (jobs ?? []).filter((j) => j.status === "queued").length,
    running: (jobs ?? []).filter((j) => j.status === "running").length,
    complete: (jobs ?? []).filter((j) => j.status === "complete").length,
    failed: (jobs ?? []).filter((j) => j.status === "failed").length,
  };

  const generatedTotal = (completeCampaignCount ?? 0) + (failedCampaignCount ?? 0);
  const successRate = generatedTotal > 0 ? Math.round(((completeCampaignCount ?? 0) / generatedTotal) * 100) : null;

  return {
    userCount: userCount ?? 0,
    businessCount: businessCount ?? 0,
    activeSubscriptionCount: activeSubs?.length ?? 0,
    mrrCents,
    oneTimePurchaseCount: oneTimePurchaseCount ?? 0,
    campaignCount: campaignCount ?? 0,
    completeCampaignCount: completeCampaignCount ?? 0,
    failedCampaignCount: failedCampaignCount ?? 0,
    successRate,
    planDistribution,
    jobCounts,
  };
}

export async function searchUsers(query: string) {
  const admin = createAdminClient();
  let builder = admin.from("profiles").select("*").order("created_at", { ascending: false }).limit(25);

  if (query.trim()) {
    builder = builder.or(`email.ilike.%${query}%,name.ilike.%${query}%`);
  }

  const { data } = await builder;
  return data ?? [];
}

export async function getUserDetail(userId: string) {
  const admin = createAdminClient();

  const [{ data: profile }, { data: businesses }, { data: subscription }, { data: campaigns }] = await Promise.all([
    admin.from("profiles").select("*").eq("user_id", userId).maybeSingle(),
    admin.from("businesses").select("*").eq("owner_user_id", userId),
    admin
      .from("subscriptions")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    admin.from("campaigns").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
  ]);

  const campaignIds = (campaigns ?? []).map((c) => c.id);
  const { data: jobs } =
    campaignIds.length > 0
      ? await admin.from("generation_jobs").select("*").in("campaign_id", campaignIds)
      : { data: [] };

  return { profile, businesses: businesses ?? [], subscription, campaigns: campaigns ?? [], jobs: jobs ?? [] };
}

const JOB_STATUSES = ["queued", "running", "complete", "failed"] as const;
type JobStatus = (typeof JOB_STATUSES)[number];

export async function getGenerationJobs(statusFilter?: string) {
  const admin = createAdminClient();
  let builder = admin.from("generation_jobs").select("*").order("created_at", { ascending: false }).limit(50);

  if (statusFilter && (JOB_STATUSES as readonly string[]).includes(statusFilter)) {
    builder = builder.eq("status", statusFilter as JobStatus);
  }

  const { data: jobs } = await builder;
  if (!jobs || jobs.length === 0) return [];

  const campaignIds = jobs.map((j) => j.campaign_id);
  const { data: campaigns } = await admin
    .from("campaigns")
    .select("id, title, campaign_month, business_id, user_id")
    .in("id", campaignIds);

  const campaignById = new Map((campaigns ?? []).map((c) => [c.id, c]));

  return jobs.map((job) => ({ ...job, campaign: campaignById.get(job.campaign_id) ?? null }));
}
