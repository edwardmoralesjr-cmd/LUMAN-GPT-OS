import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { onboardingCompleteSchema } from "@/lib/onboarding/schema";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  const json = await request.json().catch(() => null);
  const parsed = onboardingCompleteSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please complete the required fields.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }
  const d = parsed.data;

  // MVP: one business per user. If one already exists, update it in place
  // rather than creating a second (the schema supports multiple businesses
  // per user for a future release, but the product surface doesn't yet).
  const { data: existing } = await supabase
    .from("businesses")
    .select("id")
    .eq("owner_user_id", user.id)
    .maybeSingle();

  const businessPayload = {
    owner_user_id: user.id,
    name: d.businessName,
    business_type: d.businessType ?? null,
    industry: d.industry,
    website: d.website ?? null,
    phone: d.phone ?? null,
    email: d.email ?? null,
    city: d.city ?? null,
    state: d.state ?? null,
    service_area: d.serviceArea ?? null,
    years_in_business: d.yearsInBusiness ?? null,
    primary_service: d.primaryService,
    additional_services: d.additionalServices ?? null,
    highest_value_service: d.highestValueService ?? null,
    ideal_customer: d.idealCustomer,
    customer_age_range: d.customerAgeRange ?? null,
    geographic_focus: d.geographicFocus ?? null,
    customer_type: d.customerType ?? null,
    common_customer_problem: d.commonCustomerProblem ?? null,
    reason_customers_choose_us: d.reasonCustomersChooseUs ?? null,
    onboarding_completed_at: new Date().toISOString(),
  };

  const { data: business, error: businessError } = existing
    ? await supabase.from("businesses").update(businessPayload).eq("id", existing.id).select("*").single()
    : await supabase.from("businesses").insert(businessPayload).select("*").single();

  if (businessError || !business) {
    console.error("[onboarding/complete] business upsert failed", businessError);
    return NextResponse.json({ error: "Failed to save your business profile." }, { status: 500 });
  }

  const brandPayload = {
    business_id: business.id,
    personality: d.personality ?? [],
    tone: d.tone ?? null,
    phrases_to_use: d.phrasesToUse ?? null,
    phrases_to_avoid: d.phrasesToAvoid ?? null,
    competitor_differentiation: d.competitorDifferentiation ?? null,
    current_offers: d.currentOffers ?? null,
    seasonal_promotions: d.seasonalPromotions ?? null,
    upcoming_events: d.upcomingEvents ?? null,
    priority_offering: d.priorityOffering ?? null,
    desired_cta: d.desiredCta ?? null,
    primary_goals: d.primaryGoals,
    platform_preferences: d.platformPreferences,
    primary_color: d.primaryColor,
    secondary_color: d.secondaryColor ?? null,
    accent_color: d.accentColor ?? null,
    logo_path: d.logoPath ?? null,
    secondary_logo_path: d.secondaryLogoPath ?? null,
    business_photo_path: d.businessPhotoPath ?? null,
  };

  const { error: brandError } = await supabase
    .from("brand_profiles")
    .upsert(brandPayload, { onConflict: "business_id" });

  if (brandError) {
    console.error("[onboarding/complete] brand profile upsert failed", brandError);
    return NextResponse.json({ error: "Failed to save your brand profile." }, { status: 500 });
  }

  // Clear the draft — onboarding is done.
  await supabase.from("onboarding_drafts").delete().eq("user_id", user.id);

  return NextResponse.json({ businessId: business.id });
}
