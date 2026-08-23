import { describe, it, expect, vi, beforeEach } from "vitest";

/**
 * A minimal fake of the Supabase query builder — just enough surface for
 * lib/campaigns/service.ts's ensureCampaignForBillingPeriod. This lets us
 * exercise the actual idempotency logic (the "only create one campaign per
 * billing period, even under concurrent/duplicate calls" guarantee that
 * backs duplicate-webhook protection) without a live database.
 */
function createFakeAdminClient() {
  const campaigns: Record<string, unknown>[] = [];
  const generationJobs: Record<string, unknown>[] = [];
  const usageEvents: Record<string, unknown>[] = [];
  let idCounter = 0;

  function campaignsTable() {
    let filters: Record<string, unknown> = {};
    return {
      select: () => ({
        eq: (col: string, val: unknown) => {
          filters = { ...filters, [col]: val };
          return {
            eq: (col2: string, val2: unknown) => {
              filters = { ...filters, [col2]: val2 };
              return {
                maybeSingle: async () => {
                  const match = campaigns.find((c) =>
                    Object.entries(filters).every(([k, v]) => c[k] === v)
                  );
                  return { data: match ?? null, error: null };
                },
              };
            },
          };
        },
      }),
      insert: (row: Record<string, unknown>) => ({
        select: () => ({
          single: async () => {
            const exists = campaigns.some(
              (c) =>
                c.business_id === row.business_id && c.billing_period_reference === row.billing_period_reference
            );
            if (exists) {
              return { data: null, error: { code: "23505", message: "duplicate key" } };
            }
            const newRow = { id: `campaign_${++idCounter}`, ...row };
            campaigns.push(newRow);
            return { data: newRow, error: null };
          },
        }),
      }),
    };
  }

  function generationJobsTable() {
    return {
      insert: async (row: Record<string, unknown>) => {
        const exists = generationJobs.some((j) => j.campaign_id === row.campaign_id);
        if (exists) return { error: { code: "23505", message: "duplicate key" } };
        generationJobs.push(row);
        return { error: null };
      },
    };
  }

  function usageEventsTable() {
    return {
      insert: async (row: Record<string, unknown>) => {
        usageEvents.push(row);
        return { error: null };
      },
    };
  }

  return {
    from: (table: string) => {
      if (table === "campaigns") return campaignsTable();
      if (table === "generation_jobs") return generationJobsTable();
      if (table === "usage_events") return usageEventsTable();
      throw new Error(`unexpected table in fake: ${table}`);
    },
    _state: { campaigns, generationJobs, usageEvents },
  };
}

const fakeAdmin = createFakeAdminClient();

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => fakeAdmin,
}));

const { ensureCampaignForBillingPeriod } = await import("@/lib/campaigns/service");

describe("ensureCampaignForBillingPeriod idempotency", () => {
  beforeEach(() => {
    fakeAdmin._state.campaigns.length = 0;
    fakeAdmin._state.generationJobs.length = 0;
    fakeAdmin._state.usageEvents.length = 0;
  });

  const args = {
    businessId: "biz_1",
    userId: "user_1",
    planId: "starter",
    billingPeriodReference: "in_12345",
    campaignMonth: new Date("2026-09-01T00:00:00Z"),
  };

  it("creates a campaign on the first call", async () => {
    const { campaign, created } = await ensureCampaignForBillingPeriod(args);
    expect(created).toBe(true);
    expect(campaign.business_id).toBe("biz_1");
    expect(fakeAdmin._state.campaigns).toHaveLength(1);
  });

  it("does NOT create a second campaign for the same billing period — the core defense against duplicate Stripe webhook delivery", async () => {
    const first = await ensureCampaignForBillingPeriod(args);
    const second = await ensureCampaignForBillingPeriod(args);

    expect(first.created).toBe(true);
    expect(second.created).toBe(false);
    expect(second.campaign.id).toBe(first.campaign.id);
    expect(fakeAdmin._state.campaigns).toHaveLength(1);
  });

  it("creates a separate campaign for a different billing period on the same business", async () => {
    await ensureCampaignForBillingPeriod(args);
    const { created } = await ensureCampaignForBillingPeriod({ ...args, billingPeriodReference: "in_67890" });

    expect(created).toBe(true);
    expect(fakeAdmin._state.campaigns).toHaveLength(2);
  });

  it("creates a separate campaign for a different business with the same billing reference", async () => {
    await ensureCampaignForBillingPeriod(args);
    const { created } = await ensureCampaignForBillingPeriod({ ...args, businessId: "biz_2" });

    expect(created).toBe(true);
    expect(fakeAdmin._state.campaigns).toHaveLength(2);
  });
});
