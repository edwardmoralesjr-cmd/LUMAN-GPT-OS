import type { Database } from "@/types/database";

type ContentItem = Database["public"]["Tables"]["content_items"]["Row"];

export interface ContentDisplay {
  title: string;
  body: string;
  cta?: string;
  meta?: string[];
  copyText: string;
}

/** Renders the type-specific JSON content into a uniform shape for the UI, and a plain-text version for the Copy button. */
export function getContentDisplay(item: ContentItem): ContentDisplay {
  const c = (item.edited_content ?? item.original_content) as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  const arr = (v: unknown) => (Array.isArray(v) ? (v as string[]) : []);

  switch (item.type) {
    case "social_post":
      return {
        title: str(c.label) || item.title || "Social post",
        body: str(c.postText),
        cta: str(c.cta),
        meta: [str(c.platform), str(c.category), ...arr(c.hashtags)].filter(Boolean),
        copyText: `${str(c.postText)}\n\n${str(c.cta)}\n${arr(c.hashtags).join(" ")}`.trim(),
      };
    case "video_concept":
      return {
        title: str(c.label) || item.title || "Video concept",
        body: `Hook: ${str(c.hook)}\n\nConcept: ${str(c.concept)}\n\nShots:\n${arr(c.shotSequence)
          .map((s, i) => `${i + 1}. ${s}`)
          .join("\n")}`,
        cta: str(c.cta),
        meta: [c.approximateDurationSeconds ? `~${c.approximateDurationSeconds}s` : ""].filter(Boolean),
        copyText: `${str(c.hook)}\n\n${str(c.concept)}\n\n${arr(c.shotSequence).join("\n")}\n\nCTA: ${str(c.cta)}`,
      };
    case "advertisement":
      return {
        title: str(c.label) || item.title || "Advertisement",
        body: `${str(c.headline)}\n\n${str(c.primaryCopy)}`,
        cta: str(c.cta),
        meta: [str(c.platform), str(c.objective)].filter(Boolean),
        copyText: `${str(c.headline)}\n\n${str(c.primaryCopy)}\n\n${str(c.description)}\n\nCTA: ${str(c.cta)}`,
      };
    case "email":
      return {
        title: str(c.subject) || item.title || "Email",
        body: str(c.body),
        cta: str(c.cta),
        meta: [str(c.previewText), str(c.purpose)].filter(Boolean),
        copyText: `Subject: ${str(c.subject)}\n\n${str(c.body)}\n\nCTA: ${str(c.cta)}`,
      };
    case "sms":
      return {
        title: str(c.label) || item.title || "SMS",
        body: str(c.message),
        cta: str(c.cta),
        meta: [str(c.objective)].filter(Boolean),
        copyText: str(c.message),
      };
    case "review_response":
      return {
        title: str(c.label) || item.title || "Review response",
        body: str(c.responseTemplate),
        meta: [str(c.reviewType).replace(/_/g, " ")].filter(Boolean),
        copyText: str(c.responseTemplate),
      };
    default:
      return { title: item.title || "Content", body: JSON.stringify(c), copyText: JSON.stringify(c) };
  }
}
