"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export function BuildCampaignButton({ label = "Build This Month" }: { label?: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleClick() {
    setLoading(true);
    try {
      const res = await fetch("/api/campaigns/generate", { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Something went wrong.");
      toast.success("Building your marketing pack…");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button size="lg" onClick={handleClick} disabled={loading}>
      <Sparkles className="h-4 w-4" />
      {loading ? "Starting…" : label}
    </Button>
  );
}
