import type { Metadata } from "next";
import Link from "next/link";
import { FileText, FileSpreadsheet, Archive } from "lucide-react";
import { requireUser } from "@/lib/auth/guards";
import { getDashboardContext, getCampaignWithContent } from "@/lib/dashboard/data";
import { getGeneratedAssetSignedUrl } from "@/lib/storage/service";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DownloadLink } from "@/components/dashboard/download-link";

export const metadata: Metadata = { title: "Downloads" };

const KIND_META = {
  pdf_plan: { label: "Marketing Plan PDF", icon: FileText, fileName: "marketing-plan.pdf" },
  csv_calendar: { label: "Content Calendar CSV", icon: FileSpreadsheet, fileName: "content-calendar.csv" },
  zip_kit: { label: "Complete Marketing Kit (ZIP)", icon: Archive, fileName: "marketing-kit.zip" },
} as const;
type AssetKind = keyof typeof KIND_META;

export default async function DownloadsPage() {
  const { user } = await requireUser();
  const { latestCampaign, campaigns } = await getDashboardContext(user.id);

  const completeCampaigns = campaigns.filter((c) => c.status === "complete");

  if (completeCampaigns.length === 0) {
    return (
      <div className="space-y-4">
        <h1 className="font-display text-2xl font-bold text-ink-900">Downloads</h1>
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-slate-600">Build your marketing pack to unlock downloads.</p>
          <Button asChild className="mt-4">
            <Link href="/dashboard">Go to Dashboard</Link>
          </Button>
        </div>
      </div>
    );
  }

  // Resolve every campaign's downloadable assets (and their signed URLs) up
  // front — Server Components can be async, but a plain function passed to
  // Array.prototype.map is not awaited by React, so all data must be ready
  // before render.
  const campaignsWithDownloads = await Promise.all(
    completeCampaigns.map(async (campaign) => {
      const { assets } = await getCampaignWithContent(campaign.id);
      const downloads = await Promise.all(
        (Object.keys(KIND_META) as AssetKind[]).map(async (kind) => {
          const asset = assets.find((a) => a.asset_type === kind);
          if (!asset) return null;
          const url = await getGeneratedAssetSignedUrl(asset.storage_path);
          if (!url) return null;
          return { kind, url };
        })
      );
      return {
        campaign,
        downloads: downloads.filter((d): d is { kind: AssetKind; url: string } => d !== null),
      };
    })
  );

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-ink-900">Downloads</h1>
      {campaignsWithDownloads.map(({ campaign, downloads }) => {
        const monthLabel = new Date(`${campaign.campaign_month}T00:00:00Z`).toLocaleDateString("en-US", {
          month: "long",
          year: "numeric",
          timeZone: "UTC",
        });

        return (
          <Card key={campaign.id}>
            <CardHeader>
              <CardTitle>{monthLabel}</CardTitle>
              <CardDescription>{campaign.id === latestCampaign?.id ? "Current pack" : "Past pack"}</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-3">
              {downloads.map(({ kind, url }) => {
                const meta = KIND_META[kind];
                const Icon = meta.icon;
                return (
                  <div key={kind} className="flex flex-col items-start gap-2 rounded-xl border border-slate-200 p-4">
                    <Icon className="h-6 w-6 text-brand-600" />
                    <p className="text-sm font-medium text-slate-900">{meta.label}</p>
                    <DownloadLink href={url} campaignId={campaign.id} fileName={meta.fileName} label="Download" />
                  </div>
                );
              })}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
