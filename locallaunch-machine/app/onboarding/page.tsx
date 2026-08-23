import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/guards";
import { OnboardingWizard } from "@/components/onboarding/onboarding-wizard";
import type { OnboardingDraft } from "@/lib/onboarding/schema";

export const metadata: Metadata = { title: "Tell us about your business" };

export default async function OnboardingPage() {
  const { supabase, user } = await requireUser();

  const { data: business } = await supabase
    .from("businesses")
    .select("id, onboarding_completed_at")
    .eq("owner_user_id", user.id)
    .maybeSingle();

  if (business?.onboarding_completed_at) {
    redirect("/dashboard");
  }

  const { data: draftRow } = await supabase
    .from("onboarding_drafts")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold text-ink-900">Tell us about your business</h1>
        <p className="mt-2 text-slate-600">
          About five minutes. We&apos;ll save your progress automatically as you go.
        </p>
      </div>
      <OnboardingWizard
        initialDraft={(draftRow?.data as OnboardingDraft) ?? {}}
        initialStep={draftRow?.current_step ?? 0}
      />
    </div>
  );
}
