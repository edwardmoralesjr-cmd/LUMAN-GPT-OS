import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth/guards";
import { getDashboardContext, getCampaignWithContent } from "@/lib/dashboard/data";
import { CalendarView } from "@/components/dashboard/calendar-view";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Marketing Calendar" };

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ campaign?: string }>;
}) {
  const { campaign: campaignParam } = await searchParams;
  const { user } = await requireUser();
  const { campaigns, latestCampaign } = await getDashboardContext(user.id);

  const targetCampaign = campaignParam
    ? campaigns.find((c) => c.id === campaignParam) ?? latestCampaign
    : latestCampaign;

  if (!targetCampaign || targetCampaign.status !== "complete") {
    return (
      <div className="space-y-4">
        <h1 className="font-display text-2xl font-bold text-ink-900">Marketing Calendar</h1>
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-slate-600">Build your marketing pack to see your content calendar here.</p>
          <Button asChild className="mt-4">
            <Link href="/dashboard">Go to Dashboard</Link>
          </Button>
        </div>
      </div>
    );
  }

  const { contentItems } = await getCampaignWithContent(targetCampaign.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink-900">Marketing Calendar</h1>
        <p className="mt-1 text-slate-600">
          {new Date(`${targetCampaign.campaign_month}T00:00:00Z`).toLocaleDateString("en-US", {
            month: "long",
            year: "numeric",
            timeZone: "UTC",
          })}
        </p>
      </div>
      <CalendarView items={contentItems} campaignMonth={targetCampaign.campaign_month} />
    </div>
  );
}
