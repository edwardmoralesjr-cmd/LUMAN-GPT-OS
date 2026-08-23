import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPlanById } from "@/config/plans";
import { buildBusinessContext } from "@/lib/ai/business-context";
import { regenerateContentItem } from "@/lib/ai/pipeline";
import { marketingBriefSchema } from "@/lib/ai/schemas";
import type { Json } from "@/types/database";

const bodySchema = z.object({ feedback: z.string().max(500).optional() });

/**
 * Regenerates ONE content item — never the whole campaign. Usage is
 * tracked and capped against the plan's regenerationAllowance per
 * campaign (see config/plans.ts), counted from usage_events so the limit
 * survives independent of any single content item's state.
 */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  const json = await request.json().catch(() => ({}));
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  // RLS-scoped fetch confirms ownership.
  const { data: item, error: itemError } = await supabase
    .from("content_items")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (itemError || !item) {
    return NextResponse.json({ error: "Content item not found." }, { status: 404 });
  }

  const admin = createAdminClient();
  const { data: campaign } = await admin.from("campaigns").select("*").eq("id", item.campaign_id).single();
  if (!campaign) return NextResponse.json({ error: "Campaign not found." }, { status: 404 });

  const plan = getPlanById(campaign.plan_id);
  if (!plan) return NextResponse.json({ error: "Unknown plan." }, { status: 500 });

  const { count } = await admin
    .from("usage_events")
    .select("id", { count: "exact", head: true })
    .eq("campaign_id", campaign.id)
    .eq("event_type", "content_regenerated");

  if ((count ?? 0) >= plan.entitlements.regenerationAllowance) {
    return NextResponse.json(
      { error: `You've used all ${plan.entitlements.regenerationAllowance} regenerations for this marketing pack.` },
      { status: 403 }
    );
  }

  const { data: business } = await admin.from("businesses").select("*").eq("id", campaign.business_id).single();
  const { data: brandProfile } = await admin
    .from("brand_profiles")
    .select("*")
    .eq("business_id", campaign.business_id)
    .maybeSingle();
  if (!business) return NextResponse.json({ error: "Business not found." }, { status: 404 });

  const strategyData = (campaign.strategy ?? {}) as { brief?: unknown };
  const briefParsed = marketingBriefSchema.safeParse(strategyData.brief);
  if (!briefParsed.success) {
    return NextResponse.json({ error: "This campaign's brief isn't available for regeneration yet." }, { status: 409 });
  }

  const businessContext = buildBusinessContext(business, brandProfile ?? null);
  const originalContent = item.edited_content ?? item.original_content;

  try {
    const { content } = await regenerateContentItem(
      businessContext,
      briefParsed.data,
      originalContent,
      item.type,
      parsed.data.feedback ?? null
    );

    await admin
      .from("content_items")
      .update({ edited_content: content as Json, generation_version: item.generation_version + 1 })
      .eq("id", id);

    await admin.from("usage_events").insert({
      user_id: user.id,
      campaign_id: campaign.id,
      event_type: "content_regenerated",
      metadata: { content_item_id: id, type: item.type },
    });

    return NextResponse.json({ content });
  } catch (error) {
    console.error("[content/regenerate] failed", error);
    return NextResponse.json(
      { error: "We're temporarily unable to regenerate this item. Please try again shortly." },
      { status: 500 }
    );
  }
}
