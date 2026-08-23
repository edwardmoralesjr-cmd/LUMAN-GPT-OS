import { z } from "zod";

/**
 * Structured output contracts for every stage of the generation pipeline.
 * Every AI response is validated against one of these before it's trusted
 * or persisted — see lib/ai/provider.ts and lib/jobs/pipeline.ts.
 */

// ------------------------------------------------------------------------------
// Stage 1 — Business Intelligence Brief
// ------------------------------------------------------------------------------
export const marketingBriefSchema = z.object({
  audience: z.string().describe("Who this business's marketing should speak to"),
  positioning: z.string().describe("How this business should be positioned against alternatives"),
  valueProposition: z.string(),
  tone: z.string().describe("The voice content should be written in"),
  campaignObjective: z.string(),
  offers: z.array(z.string()).describe("Current promotions/offers to work into content, verbatim from input only"),
  messagingPillars: z.array(z.string()).min(2).max(6),
  differentiators: z.array(z.string()),
  callsToAction: z.array(z.string()),
  seasonalOpportunities: z.array(z.string()).default([]),
  prohibitedMessaging: z
    .array(z.string())
    .describe("Claims that must NOT appear because the business did not provide them (awards, guarantees, stats, licenses, etc.)"),
});
export type MarketingBrief = z.infer<typeof marketingBriefSchema>;

// ------------------------------------------------------------------------------
// Stage 2 — Monthly Campaign Strategy
// ------------------------------------------------------------------------------
export const weeklyThemeSchema = z.object({
  weekNumber: z.number().int().min(1).max(5),
  theme: z.string(),
  focus: z.string(),
});

export const monthlyStrategySchema = z.object({
  campaignTheme: z.string(),
  campaignNarrative: z.string(),
  weeklyThemes: z.array(weeklyThemeSchema).min(3).max(5),
  contentPillars: z.array(z.string()).min(2).max(6),
  promotionalRhythm: z.string().describe("How promotional vs. value content should be paced across the month"),
  ctaStrategy: z.string(),
});
export type MonthlyStrategy = z.infer<typeof monthlyStrategySchema>;

// ------------------------------------------------------------------------------
// Stage 3 — Content items
// ------------------------------------------------------------------------------
export const CONTENT_CATEGORIES = [
  "educational",
  "promotional",
  "storytelling",
  "engagement",
  "behind_the_scenes",
  "authority",
  "social_proof",
  "community",
  "faq",
  "objection_handling",
  "seasonal",
  "direct_response",
] as const;

export const socialPostSchema = z.object({
  label: z.string().describe("Internal label, not shown to the end customer's audience"),
  platform: z.enum(["facebook", "instagram", "tiktok", "linkedin", "x", "google_business", "email", "sms"]),
  recommendedDate: z.string().describe("ISO date (YYYY-MM-DD) recommendation within the campaign month"),
  hook: z.string(),
  postText: z.string(),
  cta: z.string(),
  hashtags: z.array(z.string()).default([]),
  objective: z.string(),
  category: z.enum(CONTENT_CATEGORIES),
});
export type SocialPost = z.infer<typeof socialPostSchema>;

export const videoConceptSchema = z.object({
  label: z.string(),
  hook: z.string(),
  concept: z.string(),
  shotSequence: z.array(z.string()).min(2),
  onScreenText: z.array(z.string()),
  spokenScript: z.string().optional(),
  cta: z.string(),
  approximateDurationSeconds: z.number().int().min(10).max(120),
  caption: z.string(),
});
export type VideoConcept = z.infer<typeof videoConceptSchema>;

export const advertisementSchema = z.object({
  label: z.string(),
  platform: z.enum(["facebook", "instagram", "google"]),
  objective: z.string(),
  headline: z.string(),
  primaryCopy: z.string(),
  description: z.string(),
  cta: z.string(),
  audienceConcept: z.string(),
  creativeConcept: z.string(),
});
export type Advertisement = z.infer<typeof advertisementSchema>;

export const emailCampaignSchema = z.object({
  label: z.string(),
  purpose: z.enum(["monthly_promotion", "reactivation", "seasonal_offer", "educational", "review_request"]),
  subject: z.string(),
  previewText: z.string(),
  body: z.string(),
  cta: z.string(),
});
export type EmailCampaign = z.infer<typeof emailCampaignSchema>;

export const smsMessageSchema = z.object({
  label: z.string(),
  message: z.string().max(320),
  cta: z.string(),
  objective: z.string(),
});
export type SmsMessage = z.infer<typeof smsMessageSchema>;

export const reviewResponseSchema = z.object({
  label: z.string(),
  reviewType: z.enum(["five_star", "positive", "neutral", "negative", "service_complaint", "employee_praise"]),
  responseTemplate: z.string(),
});
export type ReviewResponse = z.infer<typeof reviewResponseSchema>;

export const contentBatchSchema = z.object({
  socialPosts: z.array(socialPostSchema),
  videoConcepts: z.array(videoConceptSchema),
  advertisements: z.array(advertisementSchema),
  emails: z.array(emailCampaignSchema),
  smsMessages: z.array(smsMessageSchema),
  reviewResponses: z.array(reviewResponseSchema),
});
export type ContentBatch = z.infer<typeof contentBatchSchema>;

// ------------------------------------------------------------------------------
// Regeneration (single content item)
// ------------------------------------------------------------------------------
export const regeneratedItemSchema = z.object({
  content: z.record(z.string(), z.unknown()).describe("Same shape as the original content item's JSON"),
});
