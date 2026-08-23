import type { Metadata } from "next";
import { ContentTypeSection } from "@/components/dashboard/content-type-section";

export const metadata: Metadata = { title: "Email" };

export default function EmailPage() {
  return (
    <ContentTypeSection
      title="Email"
      description="Marketing emails ready to send through your email provider."
      type="email"
      emptyHint="Build your marketing pack to see this month's emails here."
    />
  );
}
