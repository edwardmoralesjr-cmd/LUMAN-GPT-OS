import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe/server";

/**
 * Permanently deletes the signed-in user's account. This is destructive
 * and irreversible, so it:
 *   1. Cancels any active Stripe subscription immediately (never leave a
 *      deleted account being billed).
 *   2. Deletes the Supabase auth user, which cascades through every
 *      owned row (businesses, campaigns, content, etc. — see the `on
 *      delete cascade` foreign keys in supabase/migrations/0001_init.sql).
 * The client-side confirmation dialog is what actually warns the user
 * about consequences before this ever gets called.
 */
export async function DELETE() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  const admin = createAdminClient();

  const { data: subscription } = await admin
    .from("subscriptions")
    .select("stripe_subscription_id, status")
    .eq("user_id", user.id)
    .in("status", ["active", "trialing", "past_due"])
    .maybeSingle();

  if (subscription?.stripe_subscription_id) {
    try {
      await getStripe().subscriptions.cancel(subscription.stripe_subscription_id);
    } catch (error) {
      console.error("[account/delete] failed to cancel Stripe subscription", error);
      return NextResponse.json(
        { error: "Couldn't cancel your subscription. Please try again or contact support." },
        { status: 500 }
      );
    }
  }

  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    console.error("[account/delete] failed to delete user", error);
    return NextResponse.json({ error: "Failed to delete your account." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
