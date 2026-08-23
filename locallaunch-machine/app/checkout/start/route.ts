import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createCheckoutSession } from "@/lib/stripe/checkout";
import { getPlanById, type PlanId } from "@/config/plans";

const VALID_PLAN_IDS: PlanId[] = ["one_time_kit", "starter", "growth", "pro"];

/**
 * GET /checkout/start?plan=growth
 *
 * A redirect-only entry point used by the pricing page (for signed-in
 * visitors) and by the post-signup email-confirmation redirect (for a
 * plan selected before creating an account). Not linked directly from
 * anywhere untrusted — it still re-validates everything server-side.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const planParam = searchParams.get("plan");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !user.email) {
    const next = planParam ? `/checkout/start?plan=${planParam}` : "/pricing";
    return NextResponse.redirect(`${origin}/login?next=${encodeURIComponent(next)}`);
  }

  if (!planParam || !VALID_PLAN_IDS.includes(planParam as PlanId)) {
    return NextResponse.redirect(`${origin}/pricing`);
  }

  const plan = getPlanById(planParam);
  if (!plan) {
    return NextResponse.redirect(`${origin}/pricing`);
  }

  const admin = createAdminClient();
  const { data: existingSub } = await admin
    .from("subscriptions")
    .select("stripe_customer_id")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  try {
    const session = await createCheckoutSession({
      planId: plan.id,
      userId: user.id,
      userEmail: user.email,
      stripeCustomerId: existingSub?.stripe_customer_id ?? null,
    });

    await admin.from("usage_events").insert({
      user_id: user.id,
      event_type: "checkout_started",
      metadata: { plan_id: plan.id, source: "checkout_start_redirect" },
    });

    if (!session.url) {
      return NextResponse.redirect(`${origin}/pricing?error=checkout_failed`);
    }

    return NextResponse.redirect(session.url);
  } catch (error) {
    console.error("[checkout/start] failed", error);
    return NextResponse.redirect(`${origin}/pricing?error=checkout_failed`);
  }
}
