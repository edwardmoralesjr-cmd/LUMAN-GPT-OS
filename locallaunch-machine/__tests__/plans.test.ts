import { describe, it, expect } from "vitest";
import { PLAN_LIST, PLANS, getPlanById, getPlanByStripePriceId, isSubscriptionPlan } from "@/config/plans";

describe("config/plans", () => {
  it("defines exactly the four required plans", () => {
    expect(PLAN_LIST.map((p) => p.id).sort()).toEqual(["growth", "one_time_kit", "pro", "starter"]);
  });

  it("marks Growth as the only most-popular plan", () => {
    const popular = PLAN_LIST.filter((p) => p.mostPopular);
    expect(popular).toHaveLength(1);
    expect(popular[0].id).toBe("growth");
  });

  it("prices match the spec", () => {
    expect(PLANS.one_time_kit.priceUsd).toBe(39);
    expect(PLANS.starter.priceUsd).toBe(29);
    expect(PLANS.growth.priceUsd).toBe(59);
    expect(PLANS.pro.priceUsd).toBe(99);
  });

  it("only one_time_kit is a one-time purchase; the rest are monthly", () => {
    expect(isSubscriptionPlan(PLANS.one_time_kit)).toBe(false);
    expect(isSubscriptionPlan(PLANS.starter)).toBe(true);
    expect(isSubscriptionPlan(PLANS.growth)).toBe(true);
    expect(isSubscriptionPlan(PLANS.pro)).toBe(true);
  });

  it("entitlements strictly increase with plan tier for core allowances", () => {
    const tiers = [PLANS.starter, PLANS.growth, PLANS.pro];
    for (let i = 1; i < tiers.length; i++) {
      expect(tiers[i].entitlements.socialPostAllowance).toBeGreaterThan(tiers[i - 1].entitlements.socialPostAllowance);
      expect(tiers[i].entitlements.graphicAllowance).toBeGreaterThan(tiers[i - 1].entitlements.graphicAllowance);
      expect(tiers[i].entitlements.regenerationAllowance).toBeGreaterThan(tiers[i - 1].entitlements.regenerationAllowance);
    }
  });

  it("getPlanById resolves valid ids and rejects unknown ones", () => {
    expect(getPlanById("growth")?.name).toBe("Growth");
    expect(getPlanById("nonexistent-plan")).toBeUndefined();
  });

  it("getPlanByStripePriceId never trusts a client-submitted id — it only resolves via the server-configured Stripe Price ID", () => {
    // With no env vars set in this test run, stripePriceId is "" for every
    // plan, so a lookup for a fabricated id must resolve to nothing.
    expect(getPlanByStripePriceId("price_fabricated_by_client")).toBeUndefined();
  });
});
