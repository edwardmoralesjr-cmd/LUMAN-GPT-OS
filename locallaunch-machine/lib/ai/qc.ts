import type { ContentBatch } from "@/lib/ai/schemas";

export interface QCIssue {
  severity: "error" | "warning";
  message: string;
}

/**
 * Automated quality-control pass over a generated content batch, run
 * before a campaign is marked complete. Schema validation (lib/ai/provider.ts)
 * already guarantees well-formed JSON and required fields — this catches
 * the things a schema can't: duplication, missing CTAs in free-text
 * fields, and empty batches.
 */
export function runContentQC(batch: ContentBatch): QCIssue[] {
  const issues: QCIssue[] = [];

  const allTextBlocks: { source: string; text: string; cta: string }[] = [
    ...batch.socialPosts.map((p) => ({ source: `social:${p.label}`, text: p.postText, cta: p.cta })),
    ...batch.advertisements.map((a) => ({ source: `ad:${a.label}`, text: a.primaryCopy, cta: a.cta })),
    ...batch.emails.map((e) => ({ source: `email:${e.label}`, text: e.body, cta: e.cta })),
    ...batch.smsMessages.map((s) => ({ source: `sms:${s.label}`, text: s.message, cta: s.cta })),
  ];

  if (
    batch.socialPosts.length === 0 &&
    batch.videoConcepts.length === 0 &&
    batch.advertisements.length === 0 &&
    batch.emails.length === 0 &&
    batch.smsMessages.length === 0
  ) {
    issues.push({ severity: "error", message: "Content batch is entirely empty." });
  }

  for (const block of allTextBlocks) {
    if (!block.text || block.text.trim().length < 5) {
      issues.push({ severity: "error", message: `${block.source} has empty or near-empty body text.` });
    }
    if (!block.cta || block.cta.trim().length < 2) {
      issues.push({ severity: "error", message: `${block.source} is missing a call-to-action.` });
    }
  }

  // Duplicate / excessive-repetition detection: normalize and compare hooks
  // and opening lines across social posts (the highest-volume category).
  const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();
  const seen = new Map<string, string>();
  for (const post of batch.socialPosts) {
    const key = normalize(post.hook || post.postText.slice(0, 60));
    if (key.length > 0 && seen.has(key)) {
      issues.push({
        severity: "warning",
        message: `Social post "${post.label}" has a hook nearly identical to "${seen.get(key)}".`,
      });
    } else {
      seen.set(key, post.label);
    }
  }

  // Platform-format sanity checks.
  for (const post of batch.socialPosts) {
    if (post.platform === "x" && post.postText.length > 280) {
      issues.push({
        severity: "warning",
        message: `Social post "${post.label}" targets X but exceeds 280 characters.`,
      });
    }
  }
  for (const sms of batch.smsMessages) {
    if (sms.message.length > 320) {
      issues.push({ severity: "error", message: `SMS "${sms.label}" exceeds 320 characters.` });
    }
  }

  return issues;
}

export function hasBlockingIssues(issues: QCIssue[]): boolean {
  return issues.some((i) => i.severity === "error");
}
