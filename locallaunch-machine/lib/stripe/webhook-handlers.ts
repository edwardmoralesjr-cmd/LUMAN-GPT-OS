import "server-only";
import type Stripe from "stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/types/database";
import { getPlanByStripePriceId, getPlanById } from "@/config/plans";
import { ensureCampaignForBillingPeriod, getPrimaryBusinessForUser } from "@/lib/campaigns/service";
import { getEmailProvider } from "@/lib/email/provider";
import {
  paymentSuccessfulEmail,
  paymentFailedEmail,
  subscriptionCanceledEmail,
} from "@/lib/email/templates";

/**
 * Each handler is intentionally tolerant of being called more than once
 * for the same underlying business event (Stripe redelivers webhooks on
 * timeout, and the caller in app/api/stripe/webhook/route.ts also
 * de-duplicates by event id via the stripe_events table as a second
 * layer). Every write here is an upsert or an idempotency-checked insert.
 */

export async function handleCheckoutSessionCompleted(session: Stripe.Checkout.Session) {
  const admin = createAdminClient();
  const userId = session.client_reference_id || session.metadata?.user_id;
  const planId = session.metadata?.plan_id;

  if (!userId || !planId) {
    console.error("[webhook] checkout.session.completed missing user_id/plan_id metadata", session.id);
    return;
  }

  const plan = getPlanById(planId);
  if (!plan) {
    console.error("[webhook] checkout.session.completed unknown plan_id", planId);
    return;
  }

  const customerId =
    typeof session.customer === "string" ? session.customer : session.customer?.id;

  if (session.mode === "payment") {
    const { error } = await admin
      .from("purchases")
      .upsert(
        {
          user_id: userId,
          stripe_customer_id: customerId ?? null,
          stripe_checkout_session_id: session.id,
          stripe_payment_intent_id:
            typeof session.payment_intent === "string" ? session.payment_intent : null,
          plan_id: planId,
          amount_cents: session.amount_total ?? plan.priceUsd * 100,
          currency: session.currency ?? "usd",
          status: "paid",
        },
        { onConflict: "stripe_checkout_session_id" }
      );
    if (error) console.error("[webhook] failed to upsert purchase", error);

    await admin.from("usage_events").insert({
      user_id: userId,
      event_type: "purchase_completed",
      metadata: { plan_id: planId, checkout_session_id: session.id },
    });

    // If this user already has an onboarded business (e.g. buying a second
    // one-time kit), fulfill immediately. Otherwise the dashboard's
    // "Create Marketing Pack" action fulfills it once onboarding finishes.
    const business = await getPrimaryBusinessForUser(userId);
    if (business?.onboarding_completed_at) {
      await ensureCampaignForBillingPeriod({
        businessId: business.id,
        userId,
        planId,
        billingPeriodReference: session.id,
        campaignMonth: new Date(),
      });
    }
  } else {
    await admin.from("usage_events").insert({
      user_id: userId,
      event_type: "subscription_started",
      metadata: { plan_id: planId, checkout_session_id: session.id },
    });
  }

  if (session.customer_details?.email) {
    const email = paymentSuccessfulEmail(plan.name);
    await getEmailProvider()
      .send({ to: session.customer_details.email, ...email })
      .catch((err) => console.error("[webhook] payment successful email failed", err));
  }
}

type SubscriptionStatus = Database["public"]["Tables"]["subscriptions"]["Row"]["status"];
const KNOWN_SUBSCRIPTION_STATUSES: SubscriptionStatus[] = [
  "incomplete",
  "incomplete_expired",
  "trialing",
  "active",
  "past_due",
  "canceled",
  "unpaid",
  "paused",
];

function mapSubscriptionStatus(status: Stripe.Subscription.Status): SubscriptionStatus {
  return (KNOWN_SUBSCRIPTION_STATUSES as string[]).includes(status)
    ? (status as SubscriptionStatus)
    : "incomplete";
}

export async function handleSubscriptionUpsert(subscription: Stripe.Subscription) {
  const admin = createAdminClient();
  const userId = subscription.metadata?.user_id;
  const priceId = subscription.items.data[0]?.price.id;
  const plan = priceId ? getPlanByStripePriceId(priceId) : undefined;
  const customerId =
    typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id;

  if (!userId) {
    console.error(
      "[webhook] subscription event missing user_id metadata; cannot upsert",
      subscription.id
    );
    return;
  }

  const item = subscription.items.data[0];

  const { error } = await admin.from("subscriptions").upsert(
    {
      user_id: userId,
      stripe_customer_id: customerId,
      stripe_subscription_id: subscription.id,
      stripe_price_id: priceId ?? null,
      plan_id: plan?.id ?? subscription.metadata?.plan_id ?? "unknown",
      status: mapSubscriptionStatus(subscription.status),
      current_period_start: item?.current_period_start
        ? new Date(item.current_period_start * 1000).toISOString()
        : null,
      current_period_end: item?.current_period_end
        ? new Date(item.current_period_end * 1000).toISOString()
        : null,
      cancel_at_period_end: subscription.cancel_at_period_end,
    },
    { onConflict: "stripe_subscription_id" }
  );

  if (error) console.error("[webhook] failed to upsert subscription", error);
}

export async function handleSubscriptionDeleted(subscription: Stripe.Subscription) {
  const admin = createAdminClient();
  const userId = subscription.metadata?.user_id;

  const { error } = await admin
    .from("subscriptions")
    .update({ status: "canceled", cancel_at_period_end: false })
    .eq("stripe_subscription_id", subscription.id);

  if (error) console.error("[webhook] failed to mark subscription canceled", error);

  if (userId) {
    await admin.from("usage_events").insert({
      user_id: userId,
      event_type: "subscription_canceled",
      metadata: { stripe_subscription_id: subscription.id },
    });

    const { data: profile } = await admin
      .from("profiles")
      .select("email")
      .eq("user_id", userId)
      .maybeSingle();

    const item = subscription.items.data[0];
    const accessUntil = item?.current_period_end
      ? new Date(item.current_period_end * 1000).toLocaleDateString("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric",
        })
      : "the end of your current billing period";

    if (profile?.email) {
      const email = subscriptionCanceledEmail(accessUntil);
      await getEmailProvider()
        .send({ to: profile.email, ...email })
        .catch((err) => console.error("[webhook] cancellation email failed", err));
    }
  }
}

/**
 * The authoritative trigger for "this billing cycle is entitled to a new
 * marketing pack." Fires on every successfully paid subscription invoice,
 * including the very first one and every renewal after it.
 */
export async function handleInvoicePaid(invoice: Stripe.Invoice) {
  const admin = createAdminClient();
  const subscriptionId =
    typeof invoice.parent?.subscription_details?.subscription === "string"
      ? invoice.parent.subscription_details.subscription
      : invoice.parent?.subscription_details?.subscription?.id;

  if (!subscriptionId) return; // one-time invoices aren't subscription renewals

  const { data: subscription } = await admin
    .from("subscriptions")
    .select("*")
    .eq("stripe_subscription_id", subscriptionId)
    .maybeSingle();

  if (!subscription) {
    console.error("[webhook] invoice.paid for unknown subscription", subscriptionId);
    return;
  }

  await admin
    .from("subscriptions")
    .update({ latest_invoice_id: invoice.id, status: "active" })
    .eq("stripe_subscription_id", subscriptionId);

  const business = await getPrimaryBusinessForUser(subscription.user_id);
  if (!business || !business.onboarding_completed_at) {
    // No business profile to generate from yet. The dashboard's
    // "Build This Month" action will create this billing period's
    // campaign (using subscriptions.latest_invoice_id) once onboarding
    // finishes.
    return;
  }

  await ensureCampaignForBillingPeriod({
    businessId: business.id,
    userId: subscription.user_id,
    planId: subscription.plan_id,
    billingPeriodReference: invoice.id!,
    campaignMonth: new Date(),
  });
}

export async function handleInvoicePaymentFailed(invoice: Stripe.Invoice) {
  const admin = createAdminClient();
  const subscriptionId =
    typeof invoice.parent?.subscription_details?.subscription === "string"
      ? invoice.parent.subscription_details.subscription
      : invoice.parent?.subscription_details?.subscription?.id;

  if (!subscriptionId) return;

  const { data: subscription } = await admin
    .from("subscriptions")
    .select("*")
    .eq("stripe_subscription_id", subscriptionId)
    .maybeSingle();

  if (!subscription) return;

  await admin
    .from("subscriptions")
    .update({ status: "past_due" })
    .eq("stripe_subscription_id", subscriptionId);

  const { data: profile } = await admin
    .from("profiles")
    .select("email")
    .eq("user_id", subscription.user_id)
    .maybeSingle();

  if (profile?.email) {
    const email = paymentFailedEmail();
    await getEmailProvider()
      .send({ to: profile.email, ...email })
      .catch((err) => console.error("[webhook] payment failed email failed", err));
  }
}
