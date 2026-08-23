import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/types/database";

const bodySchema = z.object({
  eventType: z.enum(["content_copied", "asset_downloaded"]),
  campaignId: z.string().uuid().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

/**
 * Lightweight client-triggered analytics ping for actions that don't
 * otherwise touch the server (clipboard copy, a signed-URL download click).
 * Only accepts the two event types a client can legitimately report —
 * every other usage_events row is written server-side as a direct
 * consequence of a real state change.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  const json = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "Invalid event." }, { status: 400 });

  const admin = createAdminClient();
  await admin.from("usage_events").insert({
    user_id: user.id,
    campaign_id: parsed.data.campaignId ?? null,
    event_type: parsed.data.eventType,
    metadata: (parsed.data.metadata ?? {}) as Json,
  });

  return NextResponse.json({ ok: true });
}
