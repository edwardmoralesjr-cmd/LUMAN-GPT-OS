import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createBillingPortalSession } from "@/lib/stripe/checkout";

export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "You must be signed in." }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data: subscription } = await admin
    .from("subscriptions")
    .select("stripe_customer_id")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!subscription?.stripe_customer_id) {
    return NextResponse.json(
      { error: "No billing account found for your user yet." },
      { status: 404 }
    );
  }

  try {
    const session = await createBillingPortalSession(subscription.stripe_customer_id);
    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("[stripe/portal] failed to create session:", error);
    return NextResponse.json(
      { error: "We couldn't open the billing portal. Please try again." },
      { status: 500 }
    );
  }
}
