import type { Metadata } from "next";
import { ContentTypeSection } from "@/components/dashboard/content-type-section";

export const metadata: Metadata = { title: "Ads" };

export default function AdsPage() {
  return (
    <div className="space-y-4">
      <ContentTypeSection
        title="Ads"
        description="Advertisement concepts for Facebook, Instagram, and Google. Actual advertising results cannot be guaranteed."
        type="advertisement"
        emptyHint="Build your marketing pack to see this month's ad concepts here."
      />
    </div>
  );
}
