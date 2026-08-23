/**
 * Centralized plan / entitlement configuration.
 *
 * This is the single source of truth for pricing, Stripe Price IDs, and
 * plan capabilities. No other part of the application should hard-code
 * a plan limit, a price, or a Stripe Price ID — everything reads from here.
 *
 * Stripe Price IDs come from environment variables so they can be changed
 * per-environment (test vs. live) without a code change or redeploy of logic.
 */

export type BillingType = "one_time" | "monthly";

export type PlanId = "one_time_kit" | "starter" | "growth" | "pro";

export interface PlanEntitlements {
  /** Marketing packs allowed per billing cycle (or lifetime, for one-time). */
  campaignAllowance: number;
  socialPostAllowance: number;
  graphicAllowance: number;
  videoConceptAllowance: number;
  advertisementAllowance: number;
  emailAllowance: number;
  smsAllowance: number;
  reviewResponseAllowance: number;
  /** Regenerations of individual content items allowed per campaign. */
  regenerationAllowance: number;
  exports: {
    pdf: boolean;
    csv: boolean;
    zip: boolean;
    png: boolean;
  };
  features: {
    /** Access to video/reel concept generation. */
    videoConcepts: boolean;
    /** Access to paid-ad concept generation. */
    advertisements: boolean;
    /** Access to email campaign generation. */
    emailMarketing: boolean;
    /** Access to SMS campaign generation. */
    smsMarketing: boolean;
    /** Access to the review-response template library. */
    reviewResponses: boolean;
    /** Priority queue placement for generation jobs. */
    priorityGeneration: boolean;
    /** Multiple brand color / template variants for graphics. */
    advancedGraphics: boolean;
  };
}

export interface Plan {
  id: PlanId;
  name: string;
  tagline: string;
  billingType: BillingType;
  priceUsd: number;
  /** Stripe Price ID, injected from environment. Server-authoritative. */
  stripePriceId: string;
  mostPopular?: boolean;
  entitlements: PlanEntitlements;
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    // Intentionally not throwing at import time in non-production so the
    // app can still boot (e.g. `next build` without secrets configured, or
    // client-side bundling). Server code that actually creates a Checkout
    // Session validates this again and fails loudly.
    return "";
  }
  return value;
}

export const PLANS: Record<PlanId, Plan> = {
  one_time_kit: {
    id: "one_time_kit",
    name: "One-Time Marketing Kit",
    tagline: "One complete marketing pack. No subscription.",
    billingType: "one_time",
    priceUsd: 39,
    stripePriceId: requireEnv("STRIPE_PRICE_ONE_TIME"),
    entitlements: {
      campaignAllowance: 1,
      socialPostAllowance: 20,
      graphicAllowance: 10,
      videoConceptAllowance: 4,
      advertisementAllowance: 3,
      emailAllowance: 2,
      smsAllowance: 3,
      reviewResponseAllowance: 6,
      regenerationAllowance: 5,
      exports: { pdf: true, csv: true, zip: true, png: true },
      features: {
        videoConcepts: true,
        advertisements: true,
        emailMarketing: true,
        smsMarketing: true,
        reviewResponses: true,
        priorityGeneration: false,
        advancedGraphics: false,
      },
    },
  },
  starter: {
    id: "starter",
    name: "Starter",
    tagline: "Core monthly marketing package.",
    billingType: "monthly",
    priceUsd: 29,
    stripePriceId: requireEnv("STRIPE_PRICE_STARTER"),
    entitlements: {
      campaignAllowance: 1,
      socialPostAllowance: 16,
      graphicAllowance: 8,
      videoConceptAllowance: 2,
      advertisementAllowance: 2,
      emailAllowance: 1,
      smsAllowance: 2,
      reviewResponseAllowance: 6,
      regenerationAllowance: 6,
      exports: { pdf: true, csv: true, zip: false, png: true },
      features: {
        videoConcepts: true,
        advertisements: true,
        emailMarketing: true,
        smsMarketing: true,
        reviewResponses: true,
        priorityGeneration: false,
        advancedGraphics: false,
      },
    },
  },
  growth: {
    id: "growth",
    name: "Growth",
    tagline: "Expanded monthly marketing package.",
    billingType: "monthly",
    priceUsd: 59,
    stripePriceId: requireEnv("STRIPE_PRICE_GROWTH"),
    mostPopular: true,
    entitlements: {
      campaignAllowance: 1,
      socialPostAllowance: 30,
      graphicAllowance: 16,
      videoConceptAllowance: 6,
      advertisementAllowance: 4,
      emailAllowance: 3,
      smsAllowance: 4,
      reviewResponseAllowance: 10,
      regenerationAllowance: 15,
      exports: { pdf: true, csv: true, zip: true, png: true },
      features: {
        videoConcepts: true,
        advertisements: true,
        emailMarketing: true,
        smsMarketing: true,
        reviewResponses: true,
        priorityGeneration: true,
        advancedGraphics: true,
      },
    },
  },
  pro: {
    id: "pro",
    name: "Pro",
    tagline: "Full marketing package with advanced outputs.",
    billingType: "monthly",
    priceUsd: 99,
    stripePriceId: requireEnv("STRIPE_PRICE_PRO"),
    entitlements: {
      campaignAllowance: 1,
      socialPostAllowance: 45,
      graphicAllowance: 25,
      videoConceptAllowance: 10,
      advertisementAllowance: 6,
      emailAllowance: 5,
      smsAllowance: 6,
      reviewResponseAllowance: 14,
      regenerationAllowance: 40,
      exports: { pdf: true, csv: true, zip: true, png: true },
      features: {
        videoConcepts: true,
        advertisements: true,
        emailMarketing: true,
        smsMarketing: true,
        reviewResponses: true,
        priorityGeneration: true,
        advancedGraphics: true,
      },
    },
  },
};

export const PLAN_LIST: Plan[] = [
  PLANS.one_time_kit,
  PLANS.starter,
  PLANS.growth,
  PLANS.pro,
];

export function getPlanById(id: string): Plan | undefined {
  return (PLANS as Record<string, Plan>)[id];
}

/** Server-side only: resolve a plan from a live Stripe Price ID. Never trust a client-submitted plan id for billing decisions. */
export function getPlanByStripePriceId(stripePriceId: string): Plan | undefined {
  return PLAN_LIST.find((p) => p.stripePriceId === stripePriceId);
}

export function isSubscriptionPlan(plan: Plan): boolean {
  return plan.billingType === "monthly";
}
