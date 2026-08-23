import type { Metadata } from "next";
import { ContentTypeSection } from "@/components/dashboard/content-type-section";

export const metadata: Metadata = { title: "Social Posts" };

export default function SocialPostsPage() {
  return (
    <ContentTypeSection
      title="Social Posts"
      description="Ready-to-post content for this month, across every platform you use."
      type="social_post"
      emptyHint="Build your marketing pack to see this month's social posts here."
    />
  );
}
