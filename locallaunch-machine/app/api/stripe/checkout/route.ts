import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createCheckoutSession } from "@/lib/stripe/checkout";
import { getPlanById } from "@/config/plans";

const bodySchema = z.object({
  planId: z.enum(["one_time_kit", "starter", "growth", "pro"]),
});

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !user.email) {
    return NextResponse.json({ error: "You must be signed in to check out." }, { status: 401 });
  }

  const json = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid plan selection." }, { status: 400 });
  }

  // The client only ever supplies a planId string; the server resolves it
  // to a real Stripe Price ID via config/plans.ts. A browser cannot
  // influence price, mode, or entitlements.
  const plan = getPlanById(parsed.data.planId);
  if (!plan) {
    return NextResponse.json({ error: "Unknown plan." }, { status: 400 });
  }

  // Reuse an existing Stripe customer id for this user if we have one, so
  // repeat purchases (e.g. buying the one-time kit again) don't create
  // duplicate Stripe customers.
  const admin = createAdminClient();
  const { data: existingSub } = await admin
    .from("subscriptions")
    .select("stripe_customer_id")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();
  const { data: existingPurchase } = existingSub
    ? { data: null }
    : await admin
        .from("purchases")
        .select("stripe_customer_id")
        .eq("user_id", user.id)
        .not("stripe_customer_id", "is", null)
        .limit(1)
        .maybeSingle();

  const stripeCustomerId = existingSub?.stripe_customer_id ?? existingPurchase?.stripe_customer_id ?? null;

  try {
    const session = await createCheckoutSession({
      planId: plan.id,
      userId: user.id,
      userEmail: user.email,
      stripeCustomerId,
    });

    await admin.from("usage_events").insert({
      user_id: user.id,
      event_type: "checkout_started",
      metadata: { plan_id: plan.id },
    });

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("[stripe/checkout] failed to create session:", error);
    return NextResponse.json(
      { error: "We couldn't start checkout. Please try again in a moment." },
      { status: 500 }
    );
  }
}
