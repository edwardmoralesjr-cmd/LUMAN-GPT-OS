import Link from "next/link";
import { requireUser } from "@/lib/auth/guards";
import { getDashboardContext, getCampaignWithContent } from "@/lib/dashboard/data";
import { Button } from "@/components/ui/button";
import { ContentItemCard } from "@/components/dashboard/content-item-card";
import type { Database } from "@/types/database";

type ContentType = Database["public"]["Tables"]["content_items"]["Row"]["type"];

export async function ContentTypeSection({
  title,
  description,
  type,
  emptyHint,
}: {
  title: string;
  description: string;
  type: ContentType;
  emptyHint: string;
}) {
  const { user } = await requireUser();
  const { latestCampaign } = await getDashboardContext(user.id);

  const items =
    latestCampaign && latestCampaign.status === "complete"
      ? (await getCampaignWithContent(latestCampaign.id)).contentItems.filter((c) => c.type === type)
      : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink-900">{title}</h1>
        <p className="mt-1 text-slate-600">{description}</p>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-slate-600">{emptyHint}</p>
          <Button asChild className="mt-4">
            <Link href="/dashboard">Go to Dashboard</Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <ContentItemCard key={item.id} item={item} campaignId={latestCampaign!.id} />
          ))}
        </div>
      )}
    </div>
  );
}
