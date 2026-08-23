import { NextResponse } from "next/server";
import { processQueuedJobs } from "@/lib/jobs/pipeline-runner";

/**
 * Advances up to a handful of queued generation jobs by one stage each.
 * Meant to be hit every 1-2 minutes by an external scheduler (Vercel Cron
 * on a paid plan, or a free service like cron-job.org / Upstash QStash
 * pointed at this URL with the CRON_SECRET bearer token) — see
 * DEPLOYMENT.md for exact setup. Safe to call concurrently or redundantly:
 * each job is claimed atomically (status transition queued -> running) so
 * two overlapping calls never process the same job twice.
 */
export async function POST(request: Request) {
  return handle(request);
}

export async function GET(request: Request) {
  return handle(request);
}

async function handle(request: Request) {
  const secret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");

  if (!secret) {
    return NextResponse.json({ error: "CRON_SECRET not configured." }, { status: 500 });
  }
  if (authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const result = await processQueuedJobs(5);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    console.error("[cron/process-jobs] failed", error);
    return NextResponse.json({ error: "Internal error." }, { status: 500 });
  }
}
