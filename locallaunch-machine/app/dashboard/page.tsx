import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth/guards";
import { getDashboardContext, getCampaignWithContent } from "@/lib/dashboard/data";
import { getPlanById } from "@/config/plans";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GenerationStatus } from "@/components/dashboard/generation-status";
import { BuildCampaignButton } from "@/components/dashboard/build-campaign-button";

export const metadata: Metadata = { title: "Dashboard" };

function formatDate(d: string) {
  return new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

export default async function DashboardHomePage() {
  const { user } = await requireUser();
  const { business, subscription, purchases, campaigns, latestCampaign } = await getDashboardContext(user.id);

  const activePlanId = subscription?.status === "active" || subscription?.status === "trialing"
    ? subscription.plan_id
    : purchases[0]?.plan_id;
  const plan = activePlanId ? getPlanById(activePlanId) : undefined;

  const inProgress = latestCampaign && latestCampaign.status !== "complete" && latestCampaign.status !== "failed";
  const hasCompleteCampaign = latestCampaign?.status === "complete";

  const upcoming = hasCompleteCampaign
    ? (await getCampaignWithContent(latestCampaign.id)).contentItems
        .filter((c) => c.type === "social_post" && c.scheduled_date)
        .slice(0, 5)
    : [];

  const pastCampaigns = campaigns.filter((c) => c.id !== latestCampaign?.id);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink-900">Welcome back{business?.name ? `, ${business.name}` : ""}</h1>
        <p className="mt-1 text-slate-600">Here&apos;s where your marketing stands.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Current plan</CardDescription>
            <CardTitle className="text-lg">{plan?.name ?? "No active plan"}</CardTitle>
          </CardHeader>
          <CardContent>
            {subscription && (
              <Badge variant={subscription.status === "active" ? "success" : "warning"}>
                {subscription.status.replace(/_/g, " ")}
              </Badge>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Active business</CardDescription>
            <CardTitle className="text-lg">{business?.name ?? "—"}</CardTitle>
          </CardHeader>
          <CardContent>
            <Link href="/dashboard/brand-profile" className="text-sm text-brand-700 hover:underline">
              Edit brand profile
            </Link>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Marketing packs created</CardDescription>
            <CardTitle className="text-lg">{campaigns.filter((c) => c.status === "complete").length}</CardTitle>
          </CardHeader>
          <CardContent>
            <span className="text-sm text-slate-500">All time</span>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{hasCompleteCampaign ? "This Month's Marketing Pack" : "Your Marketing Month"}</CardTitle>
          <CardDescription>
            {latestCampaign
              ? new Date(`${latestCampaign.campaign_month}T00:00:00Z`).toLocaleDateString("en-US", {
                  month: "long",
                  year: "numeric",
                  timeZone: "UTC",
                })
              : "Nothing built yet."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!latestCampaign && (
            <div className="flex flex-col items-start gap-3">
              <p className="text-sm text-slate-600">
                Tell us about your business and we&apos;ll build your first complete marketing month automatically.
              </p>
              {business?.onboarding_completed_at ? (
                <BuildCampaignButton label="Create Marketing Pack" />
              ) : (
                <Button asChild size="lg">
                  <Link href="/onboarding">Complete Your Business Profile</Link>
                </Button>
              )}
            </div>
          )}

          {inProgress && (
            <GenerationStatus
              campaignId={latestCampaign.id}
              initialStatus={latestCampaign.status}
              initialProgress={latestCampaign.generation_progress}
            />
          )}

          {latestCampaign?.status === "failed" && <BuildCampaignButton label="Retry" />}

          {hasCompleteCampaign && (
            <div className="flex flex-wrap items-center gap-3">
              <Button asChild>
                <Link href="/dashboard/calendar">View This Month</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/dashboard/downloads">Download Marketing Plan</Link>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {upcoming.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Upcoming Content</CardTitle>
            <CardDescription>Next recommended posts from this month&apos;s pack.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-slate-100">
              {upcoming.map((item) => (
                <li key={item.id} className="flex items-center justify-between py-3 text-sm">
                  <div>
                    <p className="font-medium text-slate-900">{item.title}</p>
                    <p className="text-slate-500">{item.platform}</p>
                  </div>
                  <span className="text-slate-500">{item.scheduled_date ? formatDate(item.scheduled_date) : ""}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button asChild variant="outline">
            <Link href="/dashboard/social">Social Posts</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/dashboard/graphics">Graphics</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/dashboard/downloads">Downloads</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/dashboard/billing">Billing</Link>
          </Button>
        </CardContent>
      </Card>

      {pastCampaigns.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Previous Marketing Packs</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-slate-100">
              {pastCampaigns.map((c) => (
                <li key={c.id} className="flex items-center justify-between py-3 text-sm">
                  <span className="font-medium text-slate-900">
                    {new Date(`${c.campaign_month}T00:00:00Z`).toLocaleDateString("en-US", {
                      month: "long",
                      year: "numeric",
                      timeZone: "UTC",
                    })}
                  </span>
                  <div className="flex items-center gap-3">
                    <Badge variant={c.status === "complete" ? "success" : c.status === "failed" ? "destructive" : "secondary"}>
                      {c.status.replace(/_/g, " ")}
                    </Badge>
                    {c.status === "complete" && (
                      <Link href={`/dashboard/calendar?campaign=${c.id}`} className="text-brand-700 hover:underline">
                        View
                      </Link>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
