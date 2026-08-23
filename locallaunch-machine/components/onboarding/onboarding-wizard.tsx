"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  ONBOARDING_STEPS,
  PERSONALITY_OPTIONS,
  GOAL_OPTIONS,
  PLATFORM_OPTIONS,
  onboardingCompleteSchema,
  type OnboardingDraft,
  type OnboardingStepId,
} from "@/lib/onboarding/schema";

const STEP_LABELS: Record<OnboardingStepId, string> = {
  basics: "Business Basics",
  services: "Services",
  customers: "Customers",
  brand: "Brand",
  promotions: "Promotions",
  goals: "Goals",
  platforms: "Platforms",
  assets: "Brand Assets",
};

const LABELS: Record<string, string> = {
  generate_leads: "Generate leads",
  get_phone_calls: "Get phone calls",
  increase_website_traffic: "Increase website traffic",
  increase_appointments: "Increase appointments",
  grow_social_media: "Grow social media",
  promote_an_offer: "Promote an offer",
  improve_awareness: "Improve awareness",
  increase_reviews: "Increase reviews",
  increase_repeat_customers: "Increase repeat customers",
  facebook: "Facebook",
  instagram: "Instagram",
  tiktok: "TikTok",
  linkedin: "LinkedIn",
  x: "X",
  google_business: "Google Business Profile",
  email: "Email",
  sms: "SMS",
};

function titleCase(s: string) {
  return s.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function OnboardingWizard({
  initialDraft,
  initialStep,
}: {
  initialDraft: OnboardingDraft;
  initialStep: number;
}) {
  const router = useRouter();
  const [stepIndex, setStepIndex] = useState(Math.min(initialStep, ONBOARDING_STEPS.length - 1));
  const [data, setData] = useState<OnboardingDraft>(initialDraft);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const step = ONBOARDING_STEPS[stepIndex];
  const progressPct = Math.round(((stepIndex + 1) / ONBOARDING_STEPS.length) * 100);

  function update<K extends keyof OnboardingDraft>(key: K, value: OnboardingDraft[K]) {
    setData((prev) => ({ ...prev, [key]: value }));
  }

  function toggleArrayValue(key: keyof OnboardingDraft, value: string) {
    setData((prev) => {
      const current = (prev[key] as string[] | undefined) ?? [];
      const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
      return { ...prev, [key]: next };
    });
  }

  // Debounced autosave whenever data or step changes.
  useEffect(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      fetch("/api/onboarding/draft", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data, currentStep: stepIndex }),
      }).catch(() => {
        // Autosave failures are non-blocking; the user can still continue
        // and the final submit will surface any real problem.
      });
    }, 800);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [data, stepIndex]);

  async function handleUpload(kind: "logo" | "secondary-logo" | "photo", file: File) {
    setUploading(kind);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("kind", kind);

    try {
      const res = await fetch("/api/onboarding/upload", { method: "POST", body: formData });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Upload failed");

      if (kind === "logo") update("logoPath", json.path);
      if (kind === "secondary-logo") update("secondaryLogoPath", json.path);
      if (kind === "photo") update("businessPhotoPath", json.path);
      toast.success("Uploaded.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(null);
    }
  }

  function goNext() {
    setStepIndex((i) => Math.min(i + 1, ONBOARDING_STEPS.length - 1));
  }
  function goBack() {
    setStepIndex((i) => Math.max(i - 1, 0));
  }

  async function handleFinish() {
    const parsed = onboardingCompleteSchema.safeParse(data);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      toast.error(firstIssue?.message || "Please complete the required fields.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/onboarding/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Something went wrong.");

      toast.success("Business profile saved.");
      router.push("/dashboard?onboarded=1");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  const isLastStep = stepIndex === ONBOARDING_STEPS.length - 1;

  return (
    <div>
      <div className="mb-8">
        <div className="mb-2 flex items-center justify-between text-sm text-slate-500">
          <span>
            Step {stepIndex + 1} of {ONBOARDING_STEPS.length} — {STEP_LABELS[step]}
          </span>
          <span>{progressPct}%</span>
        </div>
        <Progress value={progressPct} />
      </div>

      <div className="space-y-6">
        {step === "basics" && <BasicsStep data={data} update={update} />}
        {step === "services" && <ServicesStep data={data} update={update} />}
        {step === "customers" && <CustomersStep data={data} update={update} />}
        {step === "brand" && <BrandStep data={data} update={update} toggleArrayValue={toggleArrayValue} />}
        {step === "promotions" && <PromotionsStep data={data} update={update} />}
        {step === "goals" && <GoalsStep data={data} toggleArrayValue={toggleArrayValue} />}
        {step === "platforms" && <PlatformsStep data={data} toggleArrayValue={toggleArrayValue} />}
        {step === "assets" && (
          <AssetsStep data={data} update={update} onUpload={handleUpload} uploading={uploading} />
        )}
      </div>

      <div className="mt-10 flex items-center justify-between border-t border-slate-200 pt-6">
        <Button type="button" variant="outline" onClick={goBack} disabled={stepIndex === 0}>
          Back
        </Button>
        {isLastStep ? (
          <Button type="button" size="lg" onClick={handleFinish} disabled={submitting}>
            {submitting ? "Saving…" : "Build My Marketing Month"}
          </Button>
        ) : (
          <Button type="button" size="lg" onClick={goNext}>
            Continue
          </Button>
        )}
      </div>
    </div>
  );
}

interface StepProps {
  data: OnboardingDraft;
  update: <K extends keyof OnboardingDraft>(key: K, value: OnboardingDraft[K]) => void;
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>
        {label} {required && <span className="text-red-500">*</span>}
      </Label>
      {children}
    </div>
  );
}

function BasicsStep({ data, update }: StepProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Business name" required>
        <Input value={data.businessName ?? ""} onChange={(e) => update("businessName", e.target.value)} />
      </Field>
      <Field label="Industry" required>
        <Input
          value={data.industry ?? ""}
          placeholder="e.g. Landscaping, Plumbing, Salon"
          onChange={(e) => update("industry", e.target.value)}
        />
      </Field>
      <Field label="Business type">
        <Input value={data.businessType ?? ""} onChange={(e) => update("businessType", e.target.value)} />
      </Field>
      <Field label="Website">
        <Input value={data.website ?? ""} onChange={(e) => update("website", e.target.value)} />
      </Field>
      <Field label="Phone">
        <Input value={data.phone ?? ""} onChange={(e) => update("phone", e.target.value)} />
      </Field>
      <Field label="Business email">
        <Input value={data.email ?? ""} onChange={(e) => update("email", e.target.value)} />
      </Field>
      <Field label="City">
        <Input value={data.city ?? ""} onChange={(e) => update("city", e.target.value)} />
      </Field>
      <Field label="State">
        <Input value={data.state ?? ""} onChange={(e) => update("state", e.target.value)} />
      </Field>
      <Field label="Service area">
        <Input
          value={data.serviceArea ?? ""}
          placeholder="e.g. Within 20 miles of Austin, TX"
          onChange={(e) => update("serviceArea", e.target.value)}
        />
      </Field>
      <Field label="Years in business">
        <Input value={data.yearsInBusiness ?? ""} onChange={(e) => update("yearsInBusiness", e.target.value)} />
      </Field>
    </div>
  );
}

function ServicesStep({ data, update }: StepProps) {
  return (
    <div className="space-y-4">
      <Field label="Primary service or product" required>
        <Textarea value={data.primaryService ?? ""} onChange={(e) => update("primaryService", e.target.value)} />
      </Field>
      <Field label="Additional services or products">
        <Textarea
          value={data.additionalServices ?? ""}
          onChange={(e) => update("additionalServices", e.target.value)}
        />
      </Field>
      <Field label="Highest-value / most profitable service">
        <Input
          value={data.highestValueService ?? ""}
          onChange={(e) => update("highestValueService", e.target.value)}
        />
      </Field>
    </div>
  );
}

function CustomersStep({ data, update }: StepProps) {
  return (
    <div className="space-y-4">
      <Field label="Who is your ideal customer?" required>
        <Textarea value={data.idealCustomer ?? ""} onChange={(e) => update("idealCustomer", e.target.value)} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Approximate customer age range">
          <Input value={data.customerAgeRange ?? ""} onChange={(e) => update("customerAgeRange", e.target.value)} />
        </Field>
        <Field label="Geographic focus">
          <Input value={data.geographicFocus ?? ""} onChange={(e) => update("geographicFocus", e.target.value)} />
        </Field>
      </div>
      <Field label="B2B, B2C, or both?">
        <Select value={data.customerType ?? ""} onValueChange={(v) => update("customerType", v as OnboardingDraft["customerType"])}>
          <SelectTrigger>
            <SelectValue placeholder="Select one" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="b2b">B2B</SelectItem>
            <SelectItem value="b2c">B2C</SelectItem>
            <SelectItem value="both">Both</SelectItem>
          </SelectContent>
        </Select>
      </Field>
      <Field label="What problem do customers usually come to you with?">
        <Textarea
          value={data.commonCustomerProblem ?? ""}
          onChange={(e) => update("commonCustomerProblem", e.target.value)}
        />
      </Field>
      <Field label="Why do customers choose you over alternatives?">
        <Textarea
          value={data.reasonCustomersChooseUs ?? ""}
          onChange={(e) => update("reasonCustomersChooseUs", e.target.value)}
        />
      </Field>
    </div>
  );
}

function BrandStep({
  data,
  update,
  toggleArrayValue,
}: StepProps & { toggleArrayValue: (key: keyof OnboardingDraft, value: string) => void }) {
  return (
    <div className="space-y-4">
      <Field label="Brand personality (choose all that apply)">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {PERSONALITY_OPTIONS.map((opt) => (
            <label key={opt} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm">
              <Checkbox
                checked={(data.personality ?? []).includes(opt)}
                onCheckedChange={() => toggleArrayValue("personality", opt)}
              />
              {titleCase(opt)}
            </label>
          ))}
        </div>
      </Field>
      <Field label="Desired tone">
        <Input
          value={data.tone ?? ""}
          placeholder="e.g. Warm and conversational, but expert"
          onChange={(e) => update("tone", e.target.value)}
        />
      </Field>
      <Field label="Phrases you like to use">
        <Textarea value={data.phrasesToUse ?? ""} onChange={(e) => update("phrasesToUse", e.target.value)} />
      </Field>
      <Field label="Phrases to avoid">
        <Textarea value={data.phrasesToAvoid ?? ""} onChange={(e) => update("phrasesToAvoid", e.target.value)} />
      </Field>
      <Field label="How are you different from competitors?">
        <Textarea
          value={data.competitorDifferentiation ?? ""}
          onChange={(e) => update("competitorDifferentiation", e.target.value)}
        />
      </Field>
    </div>
  );
}

function PromotionsStep({ data, update }: StepProps) {
  return (
    <div className="space-y-4">
      <Field label="Current offers or discounts">
        <Textarea value={data.currentOffers ?? ""} onChange={(e) => update("currentOffers", e.target.value)} />
      </Field>
      <Field label="Seasonal promotions">
        <Textarea
          value={data.seasonalPromotions ?? ""}
          onChange={(e) => update("seasonalPromotions", e.target.value)}
        />
      </Field>
      <Field label="Upcoming events">
        <Textarea value={data.upcomingEvents ?? ""} onChange={(e) => update("upcomingEvents", e.target.value)} />
      </Field>
      <Field label="Priority product/service to feature this month">
        <Input value={data.priorityOffering ?? ""} onChange={(e) => update("priorityOffering", e.target.value)} />
      </Field>
      <Field label="Desired call-to-action">
        <Input
          value={data.desiredCta ?? ""}
          placeholder="e.g. Call for a free quote"
          onChange={(e) => update("desiredCta", e.target.value)}
        />
      </Field>
    </div>
  );
}

function GoalsStep({
  data,
  toggleArrayValue,
}: {
  data: OnboardingDraft;
  toggleArrayValue: (key: keyof OnboardingDraft, value: string) => void;
}) {
  return (
    <Field label="What are your marketing goals? (choose all that apply)" required>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {GOAL_OPTIONS.map((opt) => (
          <label key={opt} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm">
            <Checkbox
              checked={(data.primaryGoals ?? []).includes(opt)}
              onCheckedChange={() => toggleArrayValue("primaryGoals", opt)}
            />
            {LABELS[opt]}
          </label>
        ))}
      </div>
    </Field>
  );
}

function PlatformsStep({
  data,
  toggleArrayValue,
}: {
  data: OnboardingDraft;
  toggleArrayValue: (key: keyof OnboardingDraft, value: string) => void;
}) {
  return (
    <Field label="Which platforms do you use?" required>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {PLATFORM_OPTIONS.map((opt) => (
          <label key={opt} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm">
            <Checkbox
              checked={(data.platformPreferences ?? []).includes(opt)}
              onCheckedChange={() => toggleArrayValue("platformPreferences", opt)}
            />
            {LABELS[opt]}
          </label>
        ))}
      </div>
    </Field>
  );
}

function ColorField({
  label,
  value,
  onChange,
  required,
}: {
  label: string;
  value: string | undefined;
  onChange: (v: string) => void;
  required?: boolean;
}) {
  return (
    <Field label={label} required={required}>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={value || "#0d9488"}
          onChange={(e) => onChange(e.target.value)}
          className="h-10 w-14 cursor-pointer rounded-md border border-slate-300"
          aria-label={label}
        />
        <Input value={value ?? ""} placeholder="#0d9488" onChange={(e) => onChange(e.target.value)} />
      </div>
    </Field>
  );
}

function AssetsStep({
  data,
  update,
  onUpload,
  uploading,
}: StepProps & {
  onUpload: (kind: "logo" | "secondary-logo" | "photo", file: File) => void;
  uploading: string | null;
}) {
  const logoPreview = useMemo(() => data.logoPath, [data.logoPath]);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <ColorField label="Primary color" required value={data.primaryColor} onChange={(v) => update("primaryColor", v)} />
        <ColorField label="Secondary color" value={data.secondaryColor} onChange={(v) => update("secondaryColor", v)} />
        <ColorField label="Accent color" value={data.accentColor} onChange={(v) => update("accentColor", v)} />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <UploadField
          label="Logo"
          uploading={uploading === "logo"}
          uploaded={!!logoPreview}
          onFile={(f) => onUpload("logo", f)}
        />
        <UploadField
          label="Secondary logo"
          uploading={uploading === "secondary-logo"}
          uploaded={!!data.secondaryLogoPath}
          onFile={(f) => onUpload("secondary-logo", f)}
        />
        <UploadField
          label="Business photo"
          uploading={uploading === "photo"}
          uploaded={!!data.businessPhotoPath}
          onFile={(f) => onUpload("photo", f)}
        />
      </div>
    </div>
  );
}

function UploadField({
  label,
  uploading,
  uploaded,
  onFile,
}: {
  label: string;
  uploading: boolean;
  uploaded: boolean;
  onFile: (file: File) => void;
}) {
  return (
    <Field label={label}>
      <div className="flex flex-col gap-2">
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          disabled={uploading}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onFile(file);
          }}
          className="text-sm file:mr-3 file:rounded-md file:border-0 file:bg-brand-50 file:px-3 file:py-1.5 file:text-brand-700 hover:file:bg-brand-100"
        />
        {uploading && <span className="text-xs text-slate-500">Uploading…</span>}
        {uploaded && !uploading && <span className="text-xs text-emerald-600">Uploaded</span>}
      </div>
    </Field>
  );
}
