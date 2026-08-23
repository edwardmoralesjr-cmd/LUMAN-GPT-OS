import type { Metadata } from "next";
import { getAdminMetrics } from "@/lib/admin/metrics";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";

export const metadata: Metadata = { title: "Admin Overview" };

export default async function AdminOverviewPage() {
  const metrics = await getAdminMetrics();

  const stats = [
    { label: "Total Users", value: metrics.userCount },
    { label: "Businesses Onboarded", value: metrics.businessCount },
    { label: "Active Subscriptions", value: metrics.activeSubscriptionCount },
    { label: "Estimated MRR", value: formatCurrency(metrics.mrrCents) },
    { label: "One-Time Purchases", value: metrics.oneTimePurchaseCount },
    { label: "Campaigns Created", value: metrics.campaignCount },
    { label: "Generation Success Rate", value: metrics.successRate !== null ? `${metrics.successRate}%` : "—" },
    { label: "Failed Campaigns", value: metrics.failedCampaignCount },
  ];

  return (
    <div className="space-y-8">
      <h1 className="font-display text-2xl font-bold text-ink-900">Overview</h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardHeader className="pb-2">
              <CardDescription>{stat.label}</CardDescription>
              <CardTitle className="text-2xl">{stat.value}</CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Plan Distribution</CardTitle>
            <CardDescription>Active subscriptions by plan</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {metrics.planDistribution.map((p) => (
                <li key={p.plan} className="flex items-center justify-between text-sm">
                  <span className="text-slate-700">{p.plan}</span>
                  <span className="font-medium text-slate-900">{p.count}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Generation Jobs</CardTitle>
            <CardDescription>Current pipeline state</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              <li className="flex items-center justify-between text-sm">
                <span className="text-slate-700">Queued</span>
                <span className="font-medium text-slate-900">{metrics.jobCounts.queued}</span>
              </li>
              <li className="flex items-center justify-between text-sm">
                <span className="text-slate-700">Running</span>
                <span className="font-medium text-slate-900">{metrics.jobCounts.running}</span>
              </li>
              <li className="flex items-center justify-between text-sm">
                <span className="text-slate-700">Complete</span>
                <span className="font-medium text-slate-900">{metrics.jobCounts.complete}</span>
              </li>
              <li className="flex items-center justify-between text-sm">
                <span className="text-red-600">Failed</span>
                <span className="font-medium text-red-600">{metrics.jobCounts.failed}</span>
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
