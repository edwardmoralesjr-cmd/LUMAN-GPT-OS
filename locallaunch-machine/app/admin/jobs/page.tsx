import type { Metadata } from "next";
import Link from "next/link";
import { getGenerationJobs } from "@/lib/admin/metrics";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RetryJobButton } from "@/components/admin/retry-job-button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Admin — Generation Monitor" };

const FILTERS = ["all", "queued", "running", "complete", "failed"] as const;

export default async function AdminJobsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const activeFilter = status ?? "all";
  const jobs = await getGenerationJobs(activeFilter);

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-ink-900">Generation Monitor</h1>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f}
            href={f === "all" ? "/admin/jobs" : `/admin/jobs?status=${f}`}
            className={cn(
              "rounded-full border px-3 py-1.5 text-sm font-medium capitalize",
              activeFilter === f ? "border-brand-600 bg-brand-50 text-brand-800" : "border-slate-200 text-slate-600"
            )}
          >
            {f}
          </Link>
        ))}
      </div>

      <Card>
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Campaign</th>
                <th className="px-4 py-3">Stage</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Attempts</th>
                <th className="px-4 py-3">Error</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {jobs.map((job) => (
                <tr key={job.id}>
                  <td className="px-4 py-3">
                    {job.campaign ? (
                      <Link href={`/admin/users/${job.campaign.user_id}`} className="text-brand-700 hover:underline">
                        {job.campaign.title ?? job.campaign.campaign_month}
                      </Link>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{job.current_stage}</td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={
                        job.status === "complete" ? "success" : job.status === "failed" ? "destructive" : "secondary"
                      }
                    >
                      {job.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-slate-500">{job.attempts}</td>
                  <td className="max-w-xs truncate px-4 py-3 text-slate-500" title={job.last_error ?? ""}>
                    {job.last_error ?? "—"}
                  </td>
                  <td className="px-4 py-3">{job.status === "failed" && <RetryJobButton jobId={job.id} />}</td>
                </tr>
              ))}
              {jobs.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    No jobs match this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
