import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getUserDetail } from "@/lib/admin/metrics";
import { getPlanById } from "@/config/plans";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Admin — User Detail" };

export default async function AdminUserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { profile, businesses, subscription, campaigns, jobs } = await getUserDetail(id);

  if (!profile) notFound();

  const failedJobs = jobs.filter((j) => j.status === "failed");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink-900">{profile.name || profile.email}</h1>
        <p className="text-slate-500">{profile.email}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Subscription</CardTitle>
            {/* Intentionally no payment method / card details here — only
                plan and status, which is what support needs. */}
          </CardHeader>
          <CardContent>
            {subscription ? (
              <div className="space-y-1 text-sm">
                <p>
                  <span className="text-slate-500">Plan:</span>{" "}
                  {getPlanById(subscription.plan_id)?.name ?? subscription.plan_id}
                </p>
                <p>
                  <span className="text-slate-500">Status:</span>{" "}
                  <Badge variant={subscription.status === "active" ? "success" : "warning"}>
                    {subscription.status}
                  </Badge>
                </p>
                <p>
                  <span className="text-slate-500">Renews:</span>{" "}
                  {subscription.current_period_end
                    ? new Date(subscription.current_period_end).toLocaleDateString()
                    : "—"}
                </p>
              </div>
            ) : (
              <p className="text-sm text-slate-500">No subscription.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Businesses</CardTitle>
          </CardHeader>
          <CardContent>
            {businesses.length === 0 ? (
              <p className="text-sm text-slate-500">No business onboarded yet.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {businesses.map((b) => (
                  <li key={b.id}>
                    <span className="font-medium text-slate-900">{b.name}</span>{" "}
                    <span className="text-slate-500">— {b.industry ?? "no industry set"}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Campaigns</CardTitle>
          <CardDescription>{campaigns.length} total</CardDescription>
        </CardHeader>
        <CardContent>
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2">Month</th>
                <th className="py-2">Status</th>
                <th className="py-2">Progress</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {campaigns.map((c) => (
                <tr key={c.id}>
                  <td className="py-2">{c.campaign_month}</td>
                  <td className="py-2">
                    <Badge variant={c.status === "complete" ? "success" : c.status === "failed" ? "destructive" : "secondary"}>
                      {c.status}
                    </Badge>
                  </td>
                  <td className="py-2 text-slate-500">{c.generation_progress}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {failedJobs.length > 0 && (
        <Card className="border-red-200">
          <CardHeader>
            <CardTitle className="text-red-700">Generation Errors</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {failedJobs.map((j) => (
              <div key={j.id} className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
                <p className="font-medium">Stage: {j.current_stage}</p>
                <p>{j.last_error}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
