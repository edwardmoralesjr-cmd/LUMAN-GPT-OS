import type { Metadata } from "next";
import { ContentTypeSection } from "@/components/dashboard/content-type-section";

export const metadata: Metadata = { title: "Video Ideas" };

export default function VideoIdeasPage() {
  return (
    <ContentTypeSection
      title="Video Ideas"
      description="Short-form video and reel concepts practical enough to film on a phone."
      type="video_concept"
      emptyHint="Build your marketing pack to see this month's video concepts here."
    />
  );
}
