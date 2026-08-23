import { describe, it, expect, beforeEach } from "vitest";
import { getStripe } from "@/lib/stripe/server";

const WEBHOOK_SECRET = "whsec_test_secret";

describe("Stripe webhook signature verification", () => {
  beforeEach(() => {
    process.env.STRIPE_SECRET_KEY = "sk_test_dummy";
  });

  it("accepts a payload with a validly-signed header", () => {
    const stripe = getStripe();
    const payload = JSON.stringify({ id: "evt_test_1", type: "checkout.session.completed" });
    const header = stripe.webhooks.generateTestHeaderString({ payload, secret: WEBHOOK_SECRET });

    const event = stripe.webhooks.constructEvent(payload, header, WEBHOOK_SECRET);
    expect(event.id).toBe("evt_test_1");
    expect(event.type).toBe("checkout.session.completed");
  });

  it("rejects a payload with an invalid signature", () => {
    const stripe = getStripe();
    const payload = JSON.stringify({ id: "evt_test_2", type: "checkout.session.completed" });

    expect(() => stripe.webhooks.constructEvent(payload, "t=1,v1=not_a_real_signature", WEBHOOK_SECRET)).toThrow();
  });

  it("rejects a payload that was tampered with after signing", () => {
    const stripe = getStripe();
    const originalPayload = JSON.stringify({ id: "evt_test_3", amount: 100 });
    const header = stripe.webhooks.generateTestHeaderString({ payload: originalPayload, secret: WEBHOOK_SECRET });

    const tamperedPayload = JSON.stringify({ id: "evt_test_3", amount: 999999 });

    expect(() => stripe.webhooks.constructEvent(tamperedPayload, header, WEBHOOK_SECRET)).toThrow();
  });

  it("rejects a payload signed with a different secret", () => {
    const stripe = getStripe();
    const payload = JSON.stringify({ id: "evt_test_4" });
    const header = stripe.webhooks.generateTestHeaderString({ payload, secret: "whsec_wrong_secret" });

    expect(() => stripe.webhooks.constructEvent(payload, header, WEBHOOK_SECRET)).toThrow();
  });
});
