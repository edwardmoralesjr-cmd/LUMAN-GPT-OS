import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guards";
import { createAdminClient } from "@/lib/supabase/admin";
import { processOneJobStage } from "@/lib/jobs/pipeline-runner";

/**
 * Admin-triggered retry of a failed generation job. Resets it to queued
 * (at its last recorded stage — the pipeline is resumable, so this does
 * NOT restart from scratch) and immediately advances one stage.
 */
export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await context.params;

  const admin = createAdminClient();
  const { data: job } = await admin.from("generation_jobs").select("*").eq("id", id).maybeSingle();
  if (!job) {
    return NextResponse.json({ error: "Job not found." }, { status: 404 });
  }

  await admin
    .from("generation_jobs")
    .update({ status: "queued", attempts: 0, last_error: null })
    .eq("id", id);
  await admin.from("campaigns").update({ status: "queued" }).eq("id", job.campaign_id);

  await processOneJobStage(id);

  return NextResponse.json({ ok: true });
}
