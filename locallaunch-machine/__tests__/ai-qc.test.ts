import { describe, it, expect } from "vitest";
import { runContentQC, hasBlockingIssues } from "@/lib/ai/qc";
import type { ContentBatch } from "@/lib/ai/schemas";

function baseBatch(overrides: Partial<ContentBatch> = {}): ContentBatch {
  return {
    socialPosts: [
      {
        label: "Post 1",
        platform: "instagram",
        recommendedDate: "2026-09-03",
        hook: "Fall cleanup special",
        postText: "Book your fall cleanup this week and save.",
        cta: "Call now",
        hashtags: ["#lawncare"],
        objective: "leads",
        category: "promotional",
      },
      {
        label: "Post 2",
        platform: "facebook",
        recommendedDate: "2026-09-10",
        hook: "Meet the crew",
        postText: "Say hello to the team behind every job.",
        cta: "Follow along",
        hashtags: [],
        objective: "awareness",
        category: "behind_the_scenes",
      },
    ],
    videoConcepts: [],
    advertisements: [],
    emails: [],
    smsMessages: [],
    reviewResponses: [],
    ...overrides,
  };
}

describe("lib/ai/qc runContentQC", () => {
  it("passes a well-formed batch with no issues", () => {
    const issues = runContentQC(baseBatch());
    expect(hasBlockingIssues(issues)).toBe(false);
  });

  it("flags an entirely empty batch as a blocking error", () => {
    const issues = runContentQC(baseBatch({ socialPosts: [] }));
    expect(hasBlockingIssues(issues)).toBe(true);
    expect(issues.some((i) => i.message.includes("entirely empty"))).toBe(true);
  });

  it("flags a missing call-to-action as a blocking error", () => {
    const batch = baseBatch();
    batch.socialPosts[0].cta = "";
    const issues = runContentQC(batch);
    expect(hasBlockingIssues(issues)).toBe(true);
    expect(issues.some((i) => i.message.includes("missing a call-to-action"))).toBe(true);
  });

  it("flags near-duplicate hooks as a warning, not a hard failure", () => {
    const batch = baseBatch();
    batch.socialPosts.push({ ...batch.socialPosts[0], label: "Post 3" });
    const issues = runContentQC(batch);
    const dupIssue = issues.find((i) => i.message.includes("nearly identical"));
    expect(dupIssue).toBeDefined();
    expect(dupIssue?.severity).toBe("warning");
  });

  it("flags an X post over 280 characters", () => {
    const batch = baseBatch();
    batch.socialPosts[0].platform = "x";
    batch.socialPosts[0].postText = "a".repeat(300);
    const issues = runContentQC(batch);
    expect(issues.some((i) => i.message.includes("exceeds 280 characters"))).toBe(true);
  });

  it("flags an SMS message over 320 characters as a blocking error", () => {
    const batch = baseBatch({
      smsMessages: [{ label: "Too long", message: "a".repeat(400), cta: "Call", objective: "promo" }],
    });
    const issues = runContentQC(batch);
    expect(hasBlockingIssues(issues)).toBe(true);
    expect(issues.some((i) => i.message.includes("exceeds 320 characters"))).toBe(true);
  });
});
