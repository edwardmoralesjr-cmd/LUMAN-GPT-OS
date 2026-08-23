import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Campaign status polling endpoint for the dashboard's generation-progress
 * UI. Uses the session-scoped Supabase client (not the admin client) so
 * RLS enforces that a user can only ever see their own campaign — see the
 * campaigns_select_own policy in supabase/migrations/0001_init.sql.
 */
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { data: campaign, error } = await supabase.from("campaigns").select("*").eq("id", id).maybeSingle();

  if (error || !campaign) {
    return NextResponse.json({ error: "Campaign not found." }, { status: 404 });
  }

  const { data: job } = await supabase
    .from("generation_jobs")
    .select("status, current_stage, last_error")
    .eq("campaign_id", id)
    .maybeSingle();

  return NextResponse.json({ campaign, job: job ?? null });
}
