import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { Database, Json } from "@/types/database";

type ContentItemUpdate = Database["public"]["Tables"]["content_items"]["Update"];

const patchSchema = z.object({
  editedContent: z.record(z.string(), z.unknown()).optional(),
  favorite: z.boolean().optional(),
});

/**
 * Updates a single content item's user-editable fields. RLS
 * (content_items_update_own) already restricts this to the owner, but we
 * additionally use the admin client only after confirming ownership below
 * so we can safely restrict which columns get written — the RLS policy
 * has no column-level granularity, so this route is what actually
 * prevents a client from touching original_content or campaign_id.
 */
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  const json = await request.json().catch(() => null);
  const parsed = patchSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  // Confirm ownership via the session-scoped client (RLS-enforced) before
  // writing anything.
  const { data: existing, error: fetchError } = await supabase
    .from("content_items")
    .select("id, campaign_id")
    .eq("id", id)
    .maybeSingle();

  if (fetchError || !existing) {
    return NextResponse.json({ error: "Content item not found." }, { status: 404 });
  }

  const update: ContentItemUpdate = {};
  if (parsed.data.editedContent !== undefined) update.edited_content = parsed.data.editedContent as Json;
  if (parsed.data.favorite !== undefined) update.favorite = parsed.data.favorite;

  const { error } = await supabase.from("content_items").update(update).eq("id", id);
  if (error) {
    return NextResponse.json({ error: "Failed to update." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
