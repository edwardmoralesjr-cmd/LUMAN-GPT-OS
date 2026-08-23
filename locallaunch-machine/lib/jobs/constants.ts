import type { Database } from "@/types/database";

export type JobStage = Database["public"]["Tables"]["generation_jobs"]["Row"]["current_stage"];
export type CampaignStatus = Database["public"]["Tables"]["campaigns"]["Row"]["status"];

export const MAX_JOB_ATTEMPTS = 3;

export const STAGE_ORDER: JobStage[] = ["brief", "strategy", "content", "graphics", "files", "done"];

export const STAGE_TO_CAMPAIGN_STATUS: Record<JobStage, CampaignStatus> = {
  brief: "analyzing",
  strategy: "building_strategy",
  content: "generating_content",
  graphics: "generating_graphics",
  files: "creating_files",
  done: "complete",
};

export const STAGE_TO_PROGRESS: Record<JobStage, number> = {
  brief: 15,
  strategy: 30,
  content: 65,
  graphics: 85,
  files: 95,
  done: 100,
};

export function nextStage(stage: JobStage): JobStage {
  const idx = STAGE_ORDER.indexOf(stage);
  return STAGE_ORDER[Math.min(idx + 1, STAGE_ORDER.length - 1)];
}
