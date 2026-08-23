import type { Database } from "@/types/database";

type Business = Database["public"]["Tables"]["businesses"]["Row"];
type BrandProfile = Database["public"]["Tables"]["brand_profiles"]["Row"];

/**
 * Serializes onboarding + brand profile data into the plain-text block fed
 * to every AI prompt. Only fields the business actually provided are
 * included — omitted fields simply don't appear, which is what lets the
 * brand-safety rules in lib/ai/prompts.ts say "don't invent what's missing."
 */
export function buildBusinessContext(business: Business, brand: BrandProfile | null): string {
  const lines: string[] = [];

  const add = (label: string, value: string | null | undefined | string[]) => {
    if (!value) return;
    if (Array.isArray(value)) {
      if (value.length === 0) return;
      lines.push(`${label}: ${value.join(", ")}`);
    } else {
      lines.push(`${label}: ${value}`);
    }
  };

  add("Business name", business.name);
  add("Business type", business.business_type);
  add("Industry", business.industry);
  add("Website", business.website);
  add("City", business.city);
  add("State", business.state);
  add("Service area", business.service_area);
  add("Years in business", business.years_in_business);
  add("Description", business.description);
  add("Primary service/product", business.primary_service);
  add("Additional services/products", business.additional_services);
  add("Highest-value service", business.highest_value_service);
  add("Ideal customer", business.ideal_customer);
  add("Customer age range", business.customer_age_range);
  add("Geographic focus", business.geographic_focus);
  add("Customer type (B2B/B2C)", business.customer_type);
  add("Common customer problem solved", business.common_customer_problem);
  add("Why customers choose this business", business.reason_customers_choose_us);

  if (brand) {
    add("Brand personality", brand.personality);
    add("Desired tone", brand.tone);
    add("Phrases to use", brand.phrases_to_use);
    add("Phrases to avoid", brand.phrases_to_avoid);
    add("Competitor differentiation", brand.competitor_differentiation);
    add("Current offers/promotions", brand.current_offers);
    add("Seasonal promotions", brand.seasonal_promotions);
    add("Upcoming events", brand.upcoming_events);
    add("Priority offering this month", brand.priority_offering);
    add("Desired call-to-action", brand.desired_cta);
    add("Primary marketing goals", brand.primary_goals);
    add("Platforms used", brand.platform_preferences);
  }

  return lines.join("\n");
}
