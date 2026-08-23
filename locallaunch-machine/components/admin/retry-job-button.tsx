"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function RetryJobButton({ jobId }: { jobId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleRetry() {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/jobs/${jobId}/retry`, { method: "POST" });
      if (!res.ok) throw new Error("Retry failed.");
      toast.success("Job retried.");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Retry failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button size="sm" variant="outline" onClick={handleRetry} disabled={loading}>
      <RotateCcw className="h-3.5 w-3.5" />
      {loading ? "Retrying…" : "Retry"}
    </Button>
  );
}
