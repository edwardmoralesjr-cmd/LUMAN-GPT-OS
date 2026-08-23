import { describe, it, expect } from "vitest";
import { marketingBriefSchema, contentBatchSchema, socialPostSchema } from "@/lib/ai/schemas";

describe("lib/ai/schemas", () => {
  it("accepts a valid marketing brief", () => {
    const result = marketingBriefSchema.safeParse({
      audience: "Homeowners in the metro area",
      positioning: "The reliable local choice",
      valueProposition: "Fast, friendly, and thorough",
      tone: "warm and expert",
      campaignObjective: "Generate leads",
      offers: ["10% off fall cleanups"],
      messagingPillars: ["Reliability", "Local expertise"],
      differentiators: ["Same-week scheduling"],
      callsToAction: ["Call today"],
      seasonalOpportunities: [],
      prohibitedMessaging: ["No specific years-in-business figure was given"],
    });
    expect(result.success).toBe(true);
  });

  it("rejects a brief missing required fields", () => {
    const result = marketingBriefSchema.safeParse({ audience: "Homeowners" });
    expect(result.success).toBe(false);
  });

  it("rejects a brief with fewer than 2 messaging pillars", () => {
    const result = marketingBriefSchema.safeParse({
      audience: "a",
      positioning: "b",
      valueProposition: "c",
      tone: "d",
      campaignObjective: "e",
      offers: [],
      messagingPillars: ["only one"],
      differentiators: [],
      callsToAction: [],
      prohibitedMessaging: [],
    });
    expect(result.success).toBe(false);
  });

  it("rejects a social post with an invalid platform", () => {
    const result = socialPostSchema.safeParse({
      label: "Post",
      platform: "myspace",
      recommendedDate: "2026-09-01",
      hook: "Hook",
      postText: "Text",
      cta: "CTA",
      hashtags: [],
      objective: "leads",
      category: "promotional",
    });
    expect(result.success).toBe(false);
  });

  it("rejects a content batch missing required arrays", () => {
    const result = contentBatchSchema.safeParse({ socialPosts: [] });
    expect(result.success).toBe(false);
  });

  it("accepts a minimal but complete content batch", () => {
    const result = contentBatchSchema.safeParse({
      socialPosts: [],
      videoConcepts: [],
      advertisements: [],
      emails: [],
      smsMessages: [],
      reviewResponses: [],
    });
    expect(result.success).toBe(true);
  });
});
