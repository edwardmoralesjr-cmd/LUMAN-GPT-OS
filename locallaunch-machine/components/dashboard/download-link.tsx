"use client";

import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";

export function DownloadLink({
  href,
  campaignId,
  fileName,
  label,
}: {
  href: string;
  campaignId: string;
  fileName: string;
  label?: string;
}) {
  function track() {
    fetch("/api/usage-events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventType: "asset_downloaded", campaignId, metadata: { fileName } }),
    }).catch(() => {});
  }

  return (
    <Button asChild size="sm" variant="outline" onClick={track}>
      <a href={href} download={fileName} target="_blank" rel="noreferrer">
        <Download className="h-4 w-4" />
        {label ?? "Download"}
      </a>
    </Button>
  );
}
