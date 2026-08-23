import "server-only";
import type { ContentBatch } from "@/lib/ai/schemas";

function escapeCsvField(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function toRow(fields: string[]): string {
  return fields.map(escapeCsvField).join(",") + "\r\n";
}

export function buildContentCalendarCsv(content: ContentBatch): string {
  let csv = toRow(["Date", "Type", "Platform", "Label", "Summary", "CTA"]);

  const rows: { date: string; type: string; platform: string; label: string; summary: string; cta: string }[] = [
    ...content.socialPosts.map((p) => ({
      date: p.recommendedDate,
      type: "Social Post",
      platform: p.platform,
      label: p.label,
      summary: p.hook,
      cta: p.cta,
    })),
    ...content.emails.map((e) => ({
      date: "",
      type: "Email",
      platform: "email",
      label: e.label,
      summary: e.subject,
      cta: e.cta,
    })),
    ...content.smsMessages.map((s) => ({
      date: "",
      type: "SMS",
      platform: "sms",
      label: s.label,
      summary: s.message,
      cta: s.cta,
    })),
    ...content.advertisements.map((a) => ({
      date: "",
      type: "Advertisement",
      platform: a.platform,
      label: a.label,
      summary: a.headline,
      cta: a.cta,
    })),
  ];

  rows.sort((a, b) => a.date.localeCompare(b.date));

  for (const row of rows) {
    csv += toRow([row.date, row.type, row.platform, row.label, row.summary, row.cta]);
  }

  return csv;
}
