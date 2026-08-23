import type { Metadata } from "next";
import { ContentTypeSection } from "@/components/dashboard/content-type-section";

export const metadata: Metadata = { title: "Reviews" };

export default function ReviewsPage() {
  return (
    <div className="space-y-4">
      <ContentTypeSection
        title="Review Response Library"
        description="Reusable reply templates. Personalize before publishing, especially for negative or sensitive reviews."
        type="review_response"
        emptyHint="Build your marketing pack to see review response templates here."
      />
    </div>
  );
}
