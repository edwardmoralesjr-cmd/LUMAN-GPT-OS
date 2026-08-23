import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/guards";
import { BrandProfileForm } from "@/components/dashboard/brand-profile-form";
import type { OnboardingDraft } from "@/lib/onboarding/schema";

export const metadata: Metadata = { title: "Brand Profile" };

export default async function BrandProfilePage() {
  const { supabase, user } = await requireUser();

  const { data: business } = await supabase
    .from("businesses")
    .select("*")
    .eq("owner_user_id", user.id)
    .maybeSingle();

  const { data: brand } = business
    ? await supabase.from("brand_profiles").select("*").eq("business_id", business.id).maybeSingle()
    : { data: null };

  const initial: OnboardingDraft = {
    businessName: business?.name ?? undefined,
    industry: business?.industry ?? undefined,
    website: business?.website ?? undefined,
    phone: business?.phone ?? undefined,
    tone: brand?.tone ?? undefined,
    phrasesToUse: brand?.phrases_to_use ?? undefined,
    phrasesToAvoid: brand?.phrases_to_avoid ?? undefined,
    currentOffers: brand?.current_offers ?? undefined,
    priorityOffering: brand?.priority_offering ?? undefined,
    primaryColor: brand?.primary_color ?? undefined,
    secondaryColor: brand?.secondary_color ?? undefined,
    accentColor: brand?.accent_color ?? undefined,
    logoPath: brand?.logo_path ?? undefined,
    businessPhotoPath: brand?.business_photo_path ?? undefined,
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink-900">Brand Profile</h1>
        <p className="mt-1 text-slate-600">Update your business details, tone, and this month&apos;s focus.</p>
      </div>
      <BrandProfileForm initial={initial} />
    </div>
  );
}
