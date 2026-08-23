import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { onboardingDraftSchema } from "@/lib/onboarding/schema";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  const { data } = await supabase
    .from("onboarding_drafts")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  return NextResponse.json({ draft: data?.data ?? {}, currentStep: data?.current_step ?? 0 });
}

export async function PUT(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  const json = await request.json().catch(() => null);
  const parsed = z
    .object({ data: onboardingDraftSchema, currentStep: z.number().int().min(0) })
    .safeParse(json);

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid draft payload." }, { status: 400 });
  }

  const { error } = await supabase.from("onboarding_drafts").upsert(
    {
      user_id: user.id,
      data: parsed.data.data,
      current_step: parsed.data.currentStep,
    },
    { onConflict: "user_id" }
  );

  if (error) {
    return NextResponse.json({ error: "Failed to save progress." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
