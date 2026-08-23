"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Copy, Star, RefreshCw, Pencil, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { getContentDisplay } from "@/lib/dashboard/content-display";
import type { Database } from "@/types/database";

type ContentItem = Database["public"]["Tables"]["content_items"]["Row"];

export function ContentItemCard({ item, campaignId }: { item: ContentItem; campaignId: string }) {
  const [current, setCurrent] = useState(item);
  const [editing, setEditing] = useState(false);
  const [draftBody, setDraftBody] = useState("");
  const [regenerating, setRegenerating] = useState(false);
  const [saving, setSaving] = useState(false);

  const display = getContentDisplay(current);

  async function handleCopy() {
    await navigator.clipboard.writeText(display.copyText);
    toast.success("Copied.");
    fetch("/api/usage-events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventType: "content_copied", campaignId, metadata: { contentItemId: current.id } }),
    }).catch(() => {});
  }

  async function handleFavorite() {
    const next = !current.favorite;
    setCurrent((prev) => ({ ...prev, favorite: next }));
    const res = await fetch(`/api/content/${current.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ favorite: next }),
    });
    if (!res.ok) {
      setCurrent((prev) => ({ ...prev, favorite: !next }));
      toast.error("Couldn't save favorite.");
    }
  }

  function startEditing() {
    setDraftBody(display.body);
    setEditing(true);
  }

  async function saveEdit() {
    setSaving(true);
    const contentJson = (current.edited_content ?? current.original_content) as Record<string, unknown>;
    const key = editableBodyKey(current.type);
    const nextContent = { ...contentJson, [key]: draftBody };

    const res = await fetch(`/api/content/${current.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ editedContent: nextContent }),
    });
    setSaving(false);

    if (!res.ok) {
      toast.error("Couldn't save your edit.");
      return;
    }
    setCurrent((prev) => ({ ...prev, edited_content: nextContent as ContentItem["edited_content"] }));
    setEditing(false);
    toast.success("Saved.");
  }

  async function handleRegenerate() {
    setRegenerating(true);
    try {
      const res = await fetch(`/api/content/${current.id}/regenerate`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Regeneration failed.");
      setCurrent((prev) => ({ ...prev, edited_content: json.content, generation_version: prev.generation_version + 1 }));
      toast.success("Regenerated.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Regeneration failed.");
    } finally {
      setRegenerating(false);
    }
  }

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0 pb-3">
        <div>
          <p className="font-semibold text-slate-900">{display.title}</p>
          {display.meta && display.meta.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-1.5">
              {display.meta.map((m) => (
                <Badge key={m} variant="outline" className="text-xs">
                  {m}
                </Badge>
              ))}
            </div>
          )}
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={handleFavorite}
          aria-label={current.favorite ? "Remove favorite" : "Mark favorite"}
          aria-pressed={current.favorite}
        >
          <Star className={cn("h-4 w-4", current.favorite && "fill-accent-400 text-accent-500")} />
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {editing ? (
          <Textarea value={draftBody} onChange={(e) => setDraftBody(e.target.value)} rows={5} />
        ) : (
          <p className="whitespace-pre-wrap text-sm text-slate-700">{display.body}</p>
        )}
        {display.cta && !editing && (
          <p className="text-sm font-medium text-brand-700">CTA: {display.cta}</p>
        )}

        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
          {editing ? (
            <>
              <Button size="sm" onClick={saveEdit} disabled={saving}>
                <Check className="h-4 w-4" /> Save
              </Button>
              <Button size="sm" variant="outline" onClick={() => setEditing(false)}>
                <X className="h-4 w-4" /> Cancel
              </Button>
            </>
          ) : (
            <>
              <Button size="sm" variant="outline" onClick={handleCopy}>
                <Copy className="h-4 w-4" /> Copy
              </Button>
              <Button size="sm" variant="outline" onClick={startEditing}>
                <Pencil className="h-4 w-4" /> Edit
              </Button>
              <Button size="sm" variant="outline" onClick={handleRegenerate} disabled={regenerating}>
                <RefreshCw className={cn("h-4 w-4", regenerating && "animate-spin")} />
                {regenerating ? "Regenerating…" : "Regenerate"}
              </Button>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function editableBodyKey(type: ContentItem["type"]): string {
  switch (type) {
    case "social_post":
      return "postText";
    case "video_concept":
      return "concept";
    case "advertisement":
      return "primaryCopy";
    case "email":
      return "body";
    case "sms":
      return "message";
    case "review_response":
      return "responseTemplate";
    default:
      return "body";
  }
}
