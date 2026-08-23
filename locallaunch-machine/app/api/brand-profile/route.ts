import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { onboardingDraftSchema } from "@/lib/onboarding/schema";

/**
 * Edits an existing Brand Profile after onboarding. Unlike
 * /api/onboarding/complete, every field here is optional — the customer
 * is updating specific things (this month's promotion, a new logo, a
 * tone tweak), not re-answering the full questionnaire.
 */
export async function PATCH(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  const json = await request.json().catch(() => null);
  const parsed = onboardingDraftSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const d = parsed.data;

  const { data: business } = await supabase
    .from("businesses")
    .select("id")
    .eq("owner_user_id", user.id)
    .maybeSingle();

  if (!business) {
    return NextResponse.json({ error: "No business profile found." }, { status: 404 });
  }

  const businessUpdate = {
    ...(d.businessName !== undefined && { name: d.businessName }),
    ...(d.businessType !== undefined && { business_type: d.businessType }),
    ...(d.industry !== undefined && { industry: d.industry }),
    ...(d.website !== undefined && { website: d.website }),
    ...(d.phone !== undefined && { phone: d.phone }),
    ...(d.email !== undefined && { email: d.email }),
    ...(d.city !== undefined && { city: d.city }),
    ...(d.state !== undefined && { state: d.state }),
    ...(d.serviceArea !== undefined && { service_area: d.serviceArea }),
    ...(d.yearsInBusiness !== undefined && { years_in_business: d.yearsInBusiness }),
    ...(d.primaryService !== undefined && { primary_service: d.primaryService }),
    ...(d.additionalServices !== undefined && { additional_services: d.additionalServices }),
    ...(d.highestValueService !== undefined && { highest_value_service: d.highestValueService }),
    ...(d.idealCustomer !== undefined && { ideal_customer: d.idealCustomer }),
    ...(d.customerAgeRange !== undefined && { customer_age_range: d.customerAgeRange }),
    ...(d.geographicFocus !== undefined && { geographic_focus: d.geographicFocus }),
    ...(d.customerType !== undefined && { customer_type: d.customerType }),
    ...(d.commonCustomerProblem !== undefined && { common_customer_problem: d.commonCustomerProblem }),
    ...(d.reasonCustomersChooseUs !== undefined && { reason_customers_choose_us: d.reasonCustomersChooseUs }),
  };

  if (Object.keys(businessUpdate).length > 0) {
    const { error } = await supabase.from("businesses").update(businessUpdate).eq("id", business.id);
    if (error) return NextResponse.json({ error: "Failed to update business." }, { status: 500 });
  }

  const brandUpdate = {
    ...(d.personality !== undefined && { personality: d.personality }),
    ...(d.tone !== undefined && { tone: d.tone }),
    ...(d.phrasesToUse !== undefined && { phrases_to_use: d.phrasesToUse }),
    ...(d.phrasesToAvoid !== undefined && { phrases_to_avoid: d.phrasesToAvoid }),
    ...(d.competitorDifferentiation !== undefined && { competitor_differentiation: d.competitorDifferentiation }),
    ...(d.currentOffers !== undefined && { current_offers: d.currentOffers }),
    ...(d.seasonalPromotions !== undefined && { seasonal_promotions: d.seasonalPromotions }),
    ...(d.upcomingEvents !== undefined && { upcoming_events: d.upcomingEvents }),
    ...(d.priorityOffering !== undefined && { priority_offering: d.priorityOffering }),
    ...(d.desiredCta !== undefined && { desired_cta: d.desiredCta }),
    ...(d.primaryGoals !== undefined && { primary_goals: d.primaryGoals }),
    ...(d.platformPreferences !== undefined && { platform_preferences: d.platformPreferences }),
    ...(d.primaryColor !== undefined && { primary_color: d.primaryColor }),
    ...(d.secondaryColor !== undefined && { secondary_color: d.secondaryColor }),
    ...(d.accentColor !== undefined && { accent_color: d.accentColor }),
    ...(d.logoPath !== undefined && { logo_path: d.logoPath }),
    ...(d.secondaryLogoPath !== undefined && { secondary_logo_path: d.secondaryLogoPath }),
    ...(d.businessPhotoPath !== undefined && { business_photo_path: d.businessPhotoPath }),
  };

  if (Object.keys(brandUpdate).length > 0) {
    const { error } = await supabase
      .from("brand_profiles")
      .update(brandUpdate)
      .eq("business_id", business.id);
    if (error) return NextResponse.json({ error: "Failed to update brand profile." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
