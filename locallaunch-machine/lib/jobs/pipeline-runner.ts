import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPlanById } from "@/config/plans";
import { buildBusinessContext } from "@/lib/ai/business-context";
import { generateBrief, generateStrategy, generateContentBatch } from "@/lib/ai/pipeline";
import { marketingBriefSchema, monthlyStrategySchema, type ContentBatch } from "@/lib/ai/schemas";
import { runContentQC, hasBlockingIssues } from "@/lib/ai/qc";
import { renderGraphic } from "@/lib/graphics/render";
import { GRAPHIC_DIMENSIONS, type GraphicKind } from "@/lib/graphics/dimensions";
import { buildMarketingPlanPdf } from "@/lib/pdf/marketing-plan";
import { buildContentCalendarCsv } from "@/lib/exports/csv";
import { buildZip } from "@/lib/exports/zip";
import { downloadBrandAsset, uploadGeneratedAsset } from "@/lib/storage/service";
import { getEmailProvider } from "@/lib/email/provider";
import { marketingPackReadyEmail, generationFailedEmail } from "@/lib/email/templates";
import { MAX_JOB_ATTEMPTS, STAGE_TO_CAMPAIGN_STATUS, STAGE_TO_PROGRESS, nextStage } from "@/lib/jobs/constants";
import type { Database } from "@/types/database";

type GenerationJob = Database["public"]["Tables"]["generation_jobs"]["Row"];
type Campaign = Database["public"]["Tables"]["campaigns"]["Row"];

function campaignMonthLabel(campaignMonth: string): string {
  const date = new Date(`${campaignMonth}T00:00:00Z`);
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
}

/**
 * Advances queued/running generation jobs by exactly ONE pipeline stage
 * each, then returns. This keeps every invocation short enough to fit a
 * serverless function's time budget regardless of how slow a given AI
 * call is, and makes the whole pipeline naturally resumable: whatever
 * `current_stage` is recorded is where the next invocation picks up.
 *
 * Call this repeatedly (from a cron/scheduler hitting
 * app/api/cron/process-jobs, see DEPLOYMENT.md) until jobs reach 'done'.
 */
export async function processQueuedJobs(limit = 5): Promise<{ processed: number }> {
  const admin = createAdminClient();
  const { data: jobs } = await admin
    .from("generation_jobs")
    .select("*")
    .eq("status", "queued")
    .order("created_at", { ascending: true })
    .limit(limit);

  let processed = 0;
  for (const job of jobs ?? []) {
    await processOneJobStage(job.id);
    processed++;
  }
  return { processed };
}

export async function processOneJobStage(jobId: string): Promise<void> {
  const admin = createAdminClient();

  // Atomically claim: only proceed if still queued. Prevents two
  // concurrent cron invocations from double-processing the same job.
  const { data: claimed } = await admin
    .from("generation_jobs")
    .update({ status: "running", started_at: new Date().toISOString() })
    .eq("id", jobId)
    .eq("status", "queued")
    .select("*")
    .maybeSingle();

  if (!claimed) return; // already claimed elsewhere, or not queued

  const job = claimed as GenerationJob;

  const { data: campaign } = await admin.from("campaigns").select("*").eq("id", job.campaign_id).single();
  if (!campaign) {
    await admin.from("generation_jobs").update({ status: "failed", last_error: "Campaign not found" }).eq("id", jobId);
    return;
  }

  try {
    await runStage(admin, job, campaign as Campaign);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const attempts = job.attempts + 1;
    const willRetry = attempts < MAX_JOB_ATTEMPTS;

    await admin
      .from("generation_jobs")
      .update({
        status: willRetry ? "queued" : "failed",
        attempts,
        last_error: message,
      })
      .eq("id", jobId);

    if (!willRetry) {
      await admin.from("campaigns").update({ status: "failed" }).eq("id", campaign.id);
      await admin.from("usage_events").insert({
        user_id: campaign.user_id,
        campaign_id: campaign.id,
        event_type: "generation_failed",
        metadata: { stage: job.current_stage, error: message },
      });

      const { data: profile } = await admin
        .from("profiles")
        .select("email")
        .eq("user_id", campaign.user_id)
        .maybeSingle();
      const { data: business } = await admin
        .from("businesses")
        .select("name")
        .eq("id", campaign.business_id)
        .maybeSingle();

      if (profile?.email) {
        const email = generationFailedEmail(business?.name ?? "your business");
        await getEmailProvider()
          .send({ to: profile.email, ...email })
          .catch((err) => console.error("[jobs] generation failed email failed", err));
      }
    }

    console.error(`[jobs] stage "${job.current_stage}" failed for campaign ${campaign.id}:`, message);
  }
}

async function runStage(
  admin: ReturnType<typeof createAdminClient>,
  job: GenerationJob,
  campaign: Campaign
): Promise<void> {
  const stage = job.current_stage;

  await admin
    .from("campaigns")
    .update({
      status: STAGE_TO_CAMPAIGN_STATUS[stage],
      generation_progress: STAGE_TO_PROGRESS[stage],
    })
    .eq("id", campaign.id);

  const { data: business } = await admin.from("businesses").select("*").eq("id", campaign.business_id).single();
  const { data: brandProfile } = await admin
    .from("brand_profiles")
    .select("*")
    .eq("business_id", campaign.business_id)
    .maybeSingle();

  if (!business) throw new Error("Business not found for campaign");

  const businessContext = buildBusinessContext(business, brandProfile ?? null);
  const monthLabel = campaignMonthLabel(campaign.campaign_month);
  const strategyData = (campaign.strategy ?? {}) as { brief?: unknown; strategy?: unknown };

  switch (stage) {
    case "brief": {
      const { brief } = await generateBrief(businessContext);
      await admin.from("campaigns").update({ strategy: { brief } }).eq("id", campaign.id);
      await advance(admin, job, campaign);
      return;
    }

    case "strategy": {
      const brief = marketingBriefSchema.parse(strategyData.brief);
      const { strategy } = await generateStrategy(businessContext, brief);
      await admin.from("campaigns").update({ strategy: { brief, strategy }, title: strategy.campaignTheme }).eq("id", campaign.id);
      await advance(admin, job, campaign);
      return;
    }

    case "content": {
      const brief = marketingBriefSchema.parse(strategyData.brief);
      const strategy = monthlyStrategySchema.parse(strategyData.strategy);
      const plan = getPlanById(campaign.plan_id);
      if (!plan) throw new Error(`Unknown plan_id "${campaign.plan_id}" on campaign`);

      const { batch } = await generateContentBatch(businessContext, brief, strategy, plan.entitlements, monthLabel);

      const issues = runContentQC(batch);
      if (hasBlockingIssues(issues)) {
        throw new Error(`Content QC failed: ${issues.map((i) => i.message).join("; ")}`);
      }

      await persistContentItems(admin, campaign.id, batch);
      await admin
        .from("campaigns")
        .update({ strategy: { brief, strategy, contentBatch: batch } })
        .eq("id", campaign.id);
      await advance(admin, job, campaign);
      return;
    }

    case "graphics": {
      const plan = getPlanById(campaign.plan_id);
      if (!plan) throw new Error(`Unknown plan_id "${campaign.plan_id}" on campaign`);
      await generateGraphicsForCampaign(admin, campaign, business, brandProfile ?? null, plan.entitlements.graphicAllowance);
      await advance(admin, job, campaign);
      return;
    }

    case "files": {
      const brief = marketingBriefSchema.parse(strategyData.brief);
      const strategy = monthlyStrategySchema.parse(strategyData.strategy);
      const contentBatch = strategyData as unknown as { contentBatch: ContentBatch };
      await generateFilesForCampaign(admin, campaign, business.name, monthLabel, brief, strategy, contentBatch.contentBatch);
      await completeCampaign(admin, job, campaign);
      return;
    }

    case "done":
      return;
  }
}

async function advance(
  admin: ReturnType<typeof createAdminClient>,
  job: GenerationJob,
  campaign: Campaign
): Promise<void> {
  const next = nextStage(job.current_stage);
  await admin
    .from("generation_jobs")
    .update({ status: "queued", current_stage: next, attempts: 0, last_error: null })
    .eq("id", job.id);
  void campaign;
}

async function completeCampaign(
  admin: ReturnType<typeof createAdminClient>,
  job: GenerationJob,
  campaign: Campaign
): Promise<void> {
  await admin
    .from("generation_jobs")
    .update({ status: "complete", current_stage: "done", completed_at: new Date().toISOString() })
    .eq("id", job.id);

  await admin
    .from("campaigns")
    .update({ status: "complete", generation_progress: 100, completed_at: new Date().toISOString() })
    .eq("id", campaign.id);

  await admin.from("usage_events").insert({
    user_id: campaign.user_id,
    campaign_id: campaign.id,
    event_type: "campaign_generated",
    metadata: { stage: "complete" },
  });

  const { data: profile } = await admin.from("profiles").select("email").eq("user_id", campaign.user_id).maybeSingle();
  const { data: business } = await admin.from("businesses").select("name").eq("id", campaign.business_id).maybeSingle();

  if (profile?.email && business?.name) {
    const email = marketingPackReadyEmail(business.name, campaignMonthLabel(campaign.campaign_month));
    await getEmailProvider()
      .send({ to: profile.email, ...email })
      .catch((err) => console.error("[jobs] pack ready email failed", err));
  }
}

async function persistContentItems(
  admin: ReturnType<typeof createAdminClient>,
  campaignId: string,
  batch: ContentBatch
): Promise<void> {
  // Idempotent against a retry landing here twice: replace, don't append.
  await admin.from("content_items").delete().eq("campaign_id", campaignId);

  const rows = [
    ...batch.socialPosts.map((item) => ({
      campaign_id: campaignId,
      type: "social_post" as const,
      platform: item.platform,
      scheduled_date: item.recommendedDate,
      title: item.label,
      original_content: item,
    })),
    ...batch.videoConcepts.map((item) => ({
      campaign_id: campaignId,
      type: "video_concept" as const,
      platform: null,
      scheduled_date: null,
      title: item.label,
      original_content: item,
    })),
    ...batch.advertisements.map((item) => ({
      campaign_id: campaignId,
      type: "advertisement" as const,
      platform: item.platform,
      scheduled_date: null,
      title: item.label,
      original_content: item,
    })),
    ...batch.emails.map((item) => ({
      campaign_id: campaignId,
      type: "email" as const,
      platform: "email",
      scheduled_date: null,
      title: item.label,
      original_content: item,
    })),
    ...batch.smsMessages.map((item) => ({
      campaign_id: campaignId,
      type: "sms" as const,
      platform: "sms",
      scheduled_date: null,
      title: item.label,
      original_content: item,
    })),
    ...batch.reviewResponses.map((item) => ({
      campaign_id: campaignId,
      type: "review_response" as const,
      platform: null,
      scheduled_date: null,
      title: item.label,
      original_content: item,
    })),
  ];

  if (rows.length > 0) {
    const { error } = await admin.from("content_items").insert(rows);
    if (error) throw error;
  }
}

async function generateGraphicsForCampaign(
  admin: ReturnType<typeof createAdminClient>,
  campaign: Campaign,
  business: Database["public"]["Tables"]["businesses"]["Row"],
  brandProfile: Database["public"]["Tables"]["brand_profiles"]["Row"] | null,
  graphicAllowance: number
): Promise<void> {
  // Idempotent against retries.
  await admin.from("generated_assets").delete().eq("campaign_id", campaign.id).in("asset_type", [
    "graphic_square",
    "graphic_portrait",
    "graphic_story",
  ]);

  const { data: promoPosts } = await admin
    .from("content_items")
    .select("*")
    .eq("campaign_id", campaign.id)
    .eq("type", "social_post")
    .order("created_at", { ascending: true })
    .limit(Math.max(graphicAllowance, 1));

  if (!promoPosts || promoPosts.length === 0) return;

  const logoBuffer = brandProfile?.logo_path ? await downloadBrandAsset(brandProfile.logo_path) : null;
  const photoBuffer = brandProfile?.business_photo_path
    ? await downloadBrandAsset(brandProfile.business_photo_path)
    : null;

  const kinds: GraphicKind[] = ["graphic_square", "graphic_portrait", "graphic_story"];
  const count = Math.min(graphicAllowance, promoPosts.length);

  for (let i = 0; i < count; i++) {
    const post = promoPosts[i];
    const content = post.original_content as { hook?: string; cta?: string; postText?: string };
    const kind = kinds[i % kinds.length];

    const png = await renderGraphic(
      kind,
      i % 2 === 0 ? "color_block" : "photo_overlay",
      {
        businessName: business.name,
        primaryColor: brandProfile?.primary_color || "#0d9488",
        secondaryColor: brandProfile?.secondary_color || "#134e4a",
        accentColor: brandProfile?.accent_color || "#f59e0b",
        logoBuffer,
        photoBuffer,
      },
      {
        headline: content.hook || post.title || "",
        cta: content.cta || "Learn more",
      }
    );

    const { width, height } = GRAPHIC_DIMENSIONS[kind];
    const path = await uploadGeneratedAsset(
      campaign.user_id,
      campaign.id,
      `graphics/${kind}-${i + 1}.png`,
      png,
      "image/png"
    );

    await admin.from("generated_assets").insert({
      campaign_id: campaign.id,
      content_item_id: post.id,
      asset_type: kind,
      storage_path: path,
      dimensions: `${width}x${height}`,
    });
  }
}

async function generateFilesForCampaign(
  admin: ReturnType<typeof createAdminClient>,
  campaign: Campaign,
  businessName: string,
  monthLabel: string,
  brief: import("@/lib/ai/schemas").MarketingBrief,
  strategy: import("@/lib/ai/schemas").MonthlyStrategy,
  content: ContentBatch
): Promise<void> {
  await admin.from("generated_assets").delete().eq("campaign_id", campaign.id).in("asset_type", [
    "pdf_plan",
    "csv_calendar",
    "zip_kit",
  ]);

  const pdfBuffer = await buildMarketingPlanPdf({
    businessName,
    campaignMonthLabel: monthLabel,
    brief,
    strategy,
    content,
  });
  const csvContent = buildContentCalendarCsv(content);

  const [pdfPath, csvPath] = await Promise.all([
    uploadGeneratedAsset(campaign.user_id, campaign.id, "marketing-plan.pdf", pdfBuffer, "application/pdf"),
    uploadGeneratedAsset(campaign.user_id, campaign.id, "content-calendar.csv", csvContent, "text/csv"),
  ]);

  await admin.from("generated_assets").insert([
    { campaign_id: campaign.id, asset_type: "pdf_plan", storage_path: pdfPath },
    { campaign_id: campaign.id, asset_type: "csv_calendar", storage_path: csvPath },
  ]);

  const { data: graphics } = await admin
    .from("generated_assets")
    .select("*")
    .eq("campaign_id", campaign.id)
    .in("asset_type", ["graphic_square", "graphic_portrait", "graphic_story"]);

  const zipEntries = [
    { name: "marketing-plan.pdf", content: pdfBuffer },
    { name: "content-calendar.csv", content: csvContent },
  ];

  if (graphics) {
    const admin2 = admin;
    for (const asset of graphics) {
      const { data } = await admin2.storage.from("generated-assets").download(asset.storage_path);
      if (data) {
        const buf = Buffer.from(await data.arrayBuffer());
        zipEntries.push({ name: `graphics/${asset.storage_path.split("/").pop()}`, content: buf });
      }
    }
  }

  const zipBuffer = await buildZip(zipEntries);
  const zipPath = await uploadGeneratedAsset(campaign.user_id, campaign.id, "marketing-kit.zip", zipBuffer, "application/zip");
  await admin.from("generated_assets").insert({ campaign_id: campaign.id, asset_type: "zip_kit", storage_path: zipPath });
}
