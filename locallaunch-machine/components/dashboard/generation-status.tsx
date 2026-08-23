"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";

const STAGE_LABELS: Record<string, string> = {
  queued: "Queued",
  analyzing: "Analyzing your business",
  building_strategy: "Building your monthly strategy",
  generating_content: "Writing your content",
  generating_graphics: "Designing your graphics",
  creating_files: "Packaging your downloads",
  complete: "Complete",
  failed: "Needs attention",
};

interface CampaignStatus {
  status: string;
  generation_progress: number;
}

export function GenerationStatus({
  campaignId,
  initialStatus,
  initialProgress,
}: {
  campaignId: string;
  initialStatus: string;
  initialProgress: number;
}) {
  const router = useRouter();
  const [state, setState] = useState<CampaignStatus>({ status: initialStatus, generation_progress: initialProgress });

  useEffect(() => {
    if (state.status === "complete" || state.status === "failed") return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/campaigns/${campaignId}`);
        if (!res.ok) return;
        const json = await res.json();
        setState({ status: json.campaign.status, generation_progress: json.campaign.generation_progress });
        if (json.campaign.status === "complete") {
          router.refresh();
        }
      } catch {
        // Transient poll failure — just try again on the next tick.
      }
    }, 4000);

    return () => clearInterval(interval);
  }, [campaignId, state.status, router]);

  const label = STAGE_LABELS[state.status] ?? state.status;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-slate-900">{label}</span>
        <Badge variant={state.status === "failed" ? "destructive" : "secondary"}>
          {state.generation_progress}%
        </Badge>
      </div>
      <Progress value={state.generation_progress} />
      {state.status === "failed" && (
        <p className="text-sm text-red-600">
          We hit a snag finishing this pack. Your completed work is saved — try again below.
        </p>
      )}
    </div>
  );
}
