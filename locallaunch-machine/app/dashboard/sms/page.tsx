import type { Metadata } from "next";
import { ContentTypeSection } from "@/components/dashboard/content-type-section";

export const metadata: Metadata = { title: "SMS" };

export default function SmsPage() {
  return (
    <div className="space-y-4">
      <ContentTypeSection
        title="SMS"
        description="Concise SMS message ideas. These are content only — nothing is sent automatically."
        type="sms"
        emptyHint="Build your marketing pack to see this month's SMS ideas here."
      />
    </div>
  );
}
