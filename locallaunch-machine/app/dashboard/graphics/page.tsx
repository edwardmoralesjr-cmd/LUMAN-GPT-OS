import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth/guards";
import { getDashboardContext, getCampaignWithContent } from "@/lib/dashboard/data";
import { getGeneratedAssetSignedUrl } from "@/lib/storage/service";
import { Button } from "@/components/ui/button";
import { DownloadLink } from "@/components/dashboard/download-link";

export const metadata: Metadata = { title: "Graphics" };

const GRAPHIC_TYPES = new Set(["graphic_square", "graphic_portrait", "graphic_story"]);

export default async function GraphicsPage() {
  const { user } = await requireUser();
  const { latestCampaign } = await getDashboardContext(user.id);

  const assets =
    latestCampaign && latestCampaign.status === "complete"
      ? (await getCampaignWithContent(latestCampaign.id)).assets.filter((a) => GRAPHIC_TYPES.has(a.asset_type))
      : [];

  const withUrls = await Promise.all(
    assets.map(async (asset) => ({ asset, url: await getGeneratedAssetSignedUrl(asset.storage_path) }))
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink-900">Graphics</h1>
        <p className="mt-1 text-slate-600">Branded, ready-to-post graphics for this month.</p>
      </div>

      {withUrls.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-slate-600">Build your marketing pack to see this month&apos;s graphics here.</p>
          <Button asChild className="mt-4">
            <Link href="/dashboard">Go to Dashboard</Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {withUrls.map(({ asset, url }) =>
            url ? (
              <div key={asset.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element -- signed URL, not an optimizable static asset */}
                <img src={url} alt="" className="aspect-square w-full object-cover" />
                <div className="flex items-center justify-between p-3">
                  <span className="text-xs text-slate-500">{asset.dimensions}</span>
                  <DownloadLink href={url} campaignId={latestCampaign!.id} fileName={`graphic-${asset.id}.png`} />
                </div>
              </div>
            ) : null
          )}
        </div>
      )}
    </div>
  );
}
