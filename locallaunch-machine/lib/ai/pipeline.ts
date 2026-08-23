import "server-only";
import { getAIProvider } from "@/lib/ai/provider";
import { marketingBriefSchema, monthlyStrategySchema, contentBatchSchema, regeneratedItemSchema } from "@/lib/ai/schemas";
import type { MarketingBrief, MonthlyStrategy, ContentBatch } from "@/lib/ai/schemas";
import { buildBriefPrompt, buildStrategyPrompt, buildContentPrompt, buildRegenerationPrompt } from "@/lib/ai/prompts";
import type { PlanEntitlements } from "@/config/plans";

const SYSTEM_PROMPT =
  "You are the marketing strategist inside LocalLaunch Machine, a platform that turns a small business's own information into a complete month of marketing content. You write practical, concrete, non-generic marketing copy grounded strictly in the facts you're given. You always respond by calling the requested tool with structured data — never plain text.";

export interface GenerationUsageTotals {
  inputTokens: number;
  outputTokens: number;
}

export async function generateBrief(businessContext: string): Promise<{ brief: MarketingBrief; usage: GenerationUsageTotals }> {
  const provider = getAIProvider();
  const { data, usage } = await provider.generateStructured({
    system: SYSTEM_PROMPT,
    prompt: buildBriefPrompt(businessContext),
    schema: marketingBriefSchema,
    schemaName: "marketing_brief",
    maxTokens: 2048,
  });
  return { brief: data, usage };
}

export async function generateStrategy(
  businessContext: string,
  brief: MarketingBrief
): Promise<{ strategy: MonthlyStrategy; usage: GenerationUsageTotals }> {
  const provider = getAIProvider();
  const { data, usage } = await provider.generateStructured({
    system: SYSTEM_PROMPT,
    prompt: buildStrategyPrompt(businessContext, JSON.stringify(brief)),
    schema: monthlyStrategySchema,
    schemaName: "monthly_strategy",
    maxTokens: 2048,
  });
  return { strategy: data, usage };
}

export async function generateContentBatch(
  businessContext: string,
  brief: MarketingBrief,
  strategy: MonthlyStrategy,
  entitlements: PlanEntitlements,
  campaignMonthLabel: string
): Promise<{ batch: ContentBatch; usage: GenerationUsageTotals }> {
  const provider = getAIProvider();
  const { data, usage } = await provider.generateStructured({
    system: SYSTEM_PROMPT,
    prompt: buildContentPrompt(
      businessContext,
      JSON.stringify(brief),
      JSON.stringify(strategy),
      {
        socialPosts: entitlements.socialPostAllowance,
        videoConcepts: entitlements.features.videoConcepts ? entitlements.videoConceptAllowance : 0,
        advertisements: entitlements.features.advertisements ? entitlements.advertisementAllowance : 0,
        emails: entitlements.features.emailMarketing ? entitlements.emailAllowance : 0,
        smsMessages: entitlements.features.smsMarketing ? entitlements.smsAllowance : 0,
        reviewResponses: entitlements.features.reviewResponses ? entitlements.reviewResponseAllowance : 0,
      },
      campaignMonthLabel
    ),
    schema: contentBatchSchema,
    schemaName: "content_batch",
    maxTokens: 16000,
  });
  return { batch: data, usage };
}

export async function regenerateContentItem(
  businessContext: string,
  brief: MarketingBrief,
  originalContent: unknown,
  contentType: string,
  userFeedback: string | null
): Promise<{ content: Record<string, unknown>; usage: GenerationUsageTotals }> {
  const provider = getAIProvider();
  const { data, usage } = await provider.generateStructured({
    system: SYSTEM_PROMPT,
    prompt: buildRegenerationPrompt(
      businessContext,
      JSON.stringify(brief),
      JSON.stringify(originalContent),
      contentType,
      userFeedback
    ),
    schema: regeneratedItemSchema,
    schemaName: "regenerated_item",
    maxTokens: 2048,
  });
  return { content: data.content, usage };
}
