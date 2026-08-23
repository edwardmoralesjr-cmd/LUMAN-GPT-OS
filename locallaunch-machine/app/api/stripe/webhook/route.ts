import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  handleCheckoutSessionCompleted,
  handleSubscriptionUpsert,
  handleSubscriptionDeleted,
  handleInvoicePaid,
  handleInvoicePaymentFailed,
} from "@/lib/stripe/webhook-handlers";

/**
 * Stripe is the sole source of truth for billing state. This endpoint is
 * intentionally the ONLY place that writes to subscriptions/purchases
 * status — never the Checkout success-page redirect, which the customer's
 * browser could close, refresh, or skip entirely.
 *
 * Idempotency: every event id is recorded in stripe_events (primary key)
 * before we return 200. If Stripe redelivers the same event (timeouts,
 * retries), the insert's unique-violation short-circuits us before any
 * handler runs a second time.
 */
export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!signature || !webhookSecret) {
    return NextResponse.json({ error: "Webhook not configured." }, { status: 500 });
  }

  const rawBody = await request.text();

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    console.error("[stripe/webhook] signature verification failed", err);
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { error: insertError } = await admin
    .from("stripe_events")
    .insert({ stripe_event_id: event.id, type: event.type });

  if (insertError) {
    if (insertError.code === "23505") {
      // Already processed this exact event id — acknowledge and stop.
      return NextResponse.json({ received: true, duplicate: true });
    }
    console.error("[stripe/webhook] failed to record event id", insertError);
    return NextResponse.json({ error: "Internal error." }, { status: 500 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
        await handleCheckoutSessionCompleted(event.data.object);
        break;
      case "customer.subscription.created":
      case "customer.subscription.updated":
        await handleSubscriptionUpsert(event.data.object);
        break;
      case "customer.subscription.deleted":
        await handleSubscriptionDeleted(event.data.object);
        break;
      case "invoice.paid":
        await handleInvoicePaid(event.data.object);
        break;
      case "invoice.payment_failed":
        await handleInvoicePaymentFailed(event.data.object);
        break;
      default:
        // Unhandled event types are acknowledged, not errors.
        break;
    }
  } catch (error) {
    console.error(`[stripe/webhook] handler failed for ${event.type}`, error);
    // Returning 500 tells Stripe to retry. Because handlers are written to
    // be idempotent (upserts, unique-constrained inserts), a retry is safe
    // even for the parts of this handler that already succeeded.
    return NextResponse.json({ error: "Handler failed." }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
