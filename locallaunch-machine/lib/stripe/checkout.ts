import "server-only";
import { getStripe } from "@/lib/stripe/server";
import { getPlanById, isSubscriptionPlan, type PlanId } from "@/config/plans";

interface CreateCheckoutSessionArgs {
  planId: PlanId;
  userId: string;
  userEmail: string;
  /** Existing Stripe customer id for this user, if one already exists. */
  stripeCustomerId?: string | null;
}

/**
 * Creates a Stripe Checkout Session for the given plan.
 *
 * SECURITY: `planId` is the only plan-related input trusted from the
 * client. The server resolves it through config/plans.ts to get the real
 * Stripe Price ID and mode — a browser can never submit a price or a
 * Stripe Price ID directly.
 */
export async function createCheckoutSession({
  planId,
  userId,
  userEmail,
  stripeCustomerId,
}: CreateCheckoutSessionArgs) {
  const plan = getPlanById(planId);
  if (!plan) {
    throw new Error(`Unknown plan id: ${planId}`);
  }
  if (!plan.stripePriceId) {
    throw new Error(
      `Plan "${planId}" has no Stripe Price ID configured. Set the matching STRIPE_PRICE_* env var.`
    );
  }

  const stripe = getStripe();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const mode = isSubscriptionPlan(plan) ? "subscription" : "payment";

  const session = await stripe.checkout.sessions.create({
    mode,
    line_items: [{ price: plan.stripePriceId, quantity: 1 }],
    success_url: `${appUrl}/onboarding?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${appUrl}/pricing?checkout=canceled`,
    ...(stripeCustomerId
      ? { customer: stripeCustomerId }
      : { customer_email: userEmail }),
    client_reference_id: userId,
    metadata: { user_id: userId, plan_id: planId },
    subscription_data:
      mode === "subscription"
        ? { metadata: { user_id: userId, plan_id: planId } }
        : undefined,
    payment_intent_data:
      mode === "payment"
        ? { metadata: { user_id: userId, plan_id: planId } }
        : undefined,
    // Stripe Tax: enable in the Stripe Dashboard (Settings -> Tax) and flip
    // this on once registrations are configured. See DEPLOYMENT.md.
    automatic_tax: { enabled: process.env.STRIPE_TAX_ENABLED === "true" },
    allow_promotion_codes: true,
  });

  return session;
}

export async function createBillingPortalSession(stripeCustomerId: string) {
  const stripe = getStripe();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  return stripe.billingPortal.sessions.create({
    customer: stripeCustomerId,
    return_url: `${appUrl}/dashboard/billing`,
  });
}
