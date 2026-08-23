"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import type { OnboardingDraft } from "@/lib/onboarding/schema";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  );
}

export function BrandProfileForm({ initial }: { initial: OnboardingDraft }) {
  const router = useRouter();
  const [data, setData] = useState<OnboardingDraft>(initial);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);

  function update<K extends keyof OnboardingDraft>(key: K, value: OnboardingDraft[K]) {
    setData((prev) => ({ ...prev, [key]: value }));
  }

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

  async function handleSave() {
    setSaving(true);
    try {
      const res = await fetch("/api/brand-profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save.");
      toast.success("Brand profile updated.");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Business Basics</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field label="Business name">
            <Input value={data.businessName ?? ""} onChange={(e) => update("businessName", e.target.value)} />
          </Field>
          <Field label="Industry">
            <Input value={data.industry ?? ""} onChange={(e) => update("industry", e.target.value)} />
          </Field>
          <Field label="Website">
            <Input value={data.website ?? ""} onChange={(e) => update("website", e.target.value)} />
          </Field>
          <Field label="Phone">
            <Input value={data.phone ?? ""} onChange={(e) => update("phone", e.target.value)} />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Brand Voice</CardTitle>
          <CardDescription>Update tone and phrasing preferences anytime.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Field label="Desired tone">
            <Input value={data.tone ?? ""} onChange={(e) => update("tone", e.target.value)} />
          </Field>
          <Field label="Phrases to use">
            <Textarea value={data.phrasesToUse ?? ""} onChange={(e) => update("phrasesToUse", e.target.value)} />
          </Field>
          <Field label="Phrases to avoid">
            <Textarea value={data.phrasesToAvoid ?? ""} onChange={(e) => update("phrasesToAvoid", e.target.value)} />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>This Month</CardTitle>
          <CardDescription>
            Only what changed needs updating — everything else carries over automatically.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Field label="Current offers / promotions">
            <Textarea value={data.currentOffers ?? ""} onChange={(e) => update("currentOffers", e.target.value)} />
          </Field>
          <Field label="Priority product/service to feature">
            <Input value={data.priorityOffering ?? ""} onChange={(e) => update("priorityOffering", e.target.value)} />
          </Field>
          <Field label="Anything to avoid this month">
            <Textarea value={data.phrasesToAvoid ?? ""} onChange={(e) => update("phrasesToAvoid", e.target.value)} />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Brand Assets</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <Field label="Primary color">
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={data.primaryColor || "#0d9488"}
                onChange={(e) => update("primaryColor", e.target.value)}
                className="h-10 w-14 cursor-pointer rounded-md border border-slate-300"
              />
              <Input value={data.primaryColor ?? ""} onChange={(e) => update("primaryColor", e.target.value)} />
            </div>
          </Field>
          <Field label="Secondary color">
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={data.secondaryColor || "#134e4a"}
                onChange={(e) => update("secondaryColor", e.target.value)}
                className="h-10 w-14 cursor-pointer rounded-md border border-slate-300"
              />
              <Input value={data.secondaryColor ?? ""} onChange={(e) => update("secondaryColor", e.target.value)} />
            </div>
          </Field>
          <Field label="Accent color">
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={data.accentColor || "#f59e0b"}
                onChange={(e) => update("accentColor", e.target.value)}
                className="h-10 w-14 cursor-pointer rounded-md border border-slate-300"
              />
              <Input value={data.accentColor ?? ""} onChange={(e) => update("accentColor", e.target.value)} />
            </div>
          </Field>
          <Field label="Logo">
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={uploading === "logo"}
              onChange={(e) => e.target.files?.[0] && handleUpload("logo", e.target.files[0])}
              className="text-sm file:mr-3 file:rounded-md file:border-0 file:bg-brand-50 file:px-3 file:py-1.5 file:text-brand-700"
            />
            {data.logoPath && <p className="mt-1 text-xs text-emerald-600">Logo on file</p>}
          </Field>
          <Field label="Business photo">
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={uploading === "photo"}
              onChange={(e) => e.target.files?.[0] && handleUpload("photo", e.target.files[0])}
              className="text-sm file:mr-3 file:rounded-md file:border-0 file:bg-brand-50 file:px-3 file:py-1.5 file:text-brand-700"
            />
            {data.businessPhotoPath && <p className="mt-1 text-xs text-emerald-600">Photo on file</p>}
          </Field>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button size="lg" onClick={handleSave} disabled={saving}>
          {saving ? "Saving…" : "Save Changes"}
        </Button>
      </div>
    </div>
  );
}
