"use client";

import { useMemo, useState } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { getContentDisplay } from "@/lib/dashboard/content-display";
import type { Database } from "@/types/database";

type ContentItem = Database["public"]["Tables"]["content_items"]["Row"];

const TYPE_FILTERS = [
  { value: "all", label: "All" },
  { value: "social_post", label: "Social" },
  { value: "email", label: "Email" },
  { value: "video_concept", label: "Video" },
  { value: "advertisement", label: "Ads" },
] as const;

function startOfMonth(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
}

export function CalendarView({ items, campaignMonth }: { items: ContentItem[]; campaignMonth: string }) {
  const [typeFilter, setTypeFilter] = useState<string>("all");

  const filtered = useMemo(
    () => (typeFilter === "all" ? items : items.filter((i) => i.type === typeFilter)),
    [items, typeFilter]
  );

  const scheduled = filtered.filter((i) => i.scheduled_date);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {TYPE_FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => setTypeFilter(f.value)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
              typeFilter === f.value
                ? "border-brand-600 bg-brand-50 text-brand-800"
                : "border-slate-200 text-slate-600 hover:bg-slate-50"
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      <Tabs defaultValue="month">
        <TabsList>
          <TabsTrigger value="month">Calendar</TabsTrigger>
          <TabsTrigger value="week">Week</TabsTrigger>
          <TabsTrigger value="list">List</TabsTrigger>
        </TabsList>

        <TabsContent value="month">
          <MonthGrid items={scheduled} campaignMonth={campaignMonth} />
        </TabsContent>
        <TabsContent value="week">
          <WeekGroups items={scheduled} />
        </TabsContent>
        <TabsContent value="list">
          <ListView items={scheduled} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function MonthGrid({ items, campaignMonth }: { items: ContentItem[]; campaignMonth: string }) {
  const monthStart = startOfMonth(new Date(`${campaignMonth}T00:00:00Z`));
  const year = monthStart.getUTCFullYear();
  const month = monthStart.getUTCMonth();
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const firstWeekday = monthStart.getUTCDay();

  const byDate = new Map<string, ContentItem[]>();
  for (const item of items) {
    if (!item.scheduled_date) continue;
    const key = item.scheduled_date;
    byDate.set(key, [...(byDate.get(key) ?? []), item]);
  }

  const cells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[700px] grid-cols-7 gap-2">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <div key={d} className="px-2 text-center text-xs font-semibold uppercase text-slate-400">
            {d}
          </div>
        ))}
        {cells.map((day, i) => {
          if (!day) return <div key={`empty-${i}`} />;
          const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
          const dayItems = byDate.get(key) ?? [];
          return (
            <div key={key} className="min-h-[90px] rounded-lg border border-slate-200 bg-white p-2">
              <p className="text-xs font-medium text-slate-400">{day}</p>
              <div className="mt-1 space-y-1">
                {dayItems.slice(0, 3).map((item) => (
                  <p key={item.id} className="truncate rounded bg-brand-50 px-1.5 py-0.5 text-[11px] text-brand-800">
                    {item.title}
                  </p>
                ))}
                {dayItems.length > 3 && <p className="text-[11px] text-slate-400">+{dayItems.length - 3} more</p>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function WeekGroups({ items }: { items: ContentItem[] }) {
  const groups = new Map<string, ContentItem[]>();
  for (const item of items) {
    if (!item.scheduled_date) continue;
    const date = new Date(`${item.scheduled_date}T00:00:00Z`);
    const weekStart = new Date(date);
    weekStart.setUTCDate(date.getUTCDate() - date.getUTCDay());
    const key = weekStart.toISOString().slice(0, 10);
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  const sortedKeys = Array.from(groups.keys()).sort();

  return (
    <div className="space-y-6">
      {sortedKeys.map((key, i) => (
        <Card key={key}>
          <CardContent className="pt-6">
            <h3 className="mb-3 font-semibold text-slate-900">Week {i + 1}</h3>
            <ul className="space-y-2">
              {groups.get(key)!.map((item) => {
                const display = getContentDisplay(item);
                return (
                  <li key={item.id} className="flex items-center justify-between text-sm">
                    <span className="text-slate-700">{display.title}</span>
                    <Badge variant="outline">{item.scheduled_date}</Badge>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function ListView({ items }: { items: ContentItem[] }) {
  const sorted = [...items].sort((a, b) => (a.scheduled_date ?? "").localeCompare(b.scheduled_date ?? ""));
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
          <tr>
            <th className="px-4 py-2">Date</th>
            <th className="px-4 py-2">Type</th>
            <th className="px-4 py-2">Platform</th>
            <th className="px-4 py-2">Title</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {sorted.map((item) => (
            <tr key={item.id}>
              <td className="px-4 py-2 text-slate-500">{item.scheduled_date}</td>
              <td className="px-4 py-2 text-slate-500">{item.type.replace(/_/g, " ")}</td>
              <td className="px-4 py-2 text-slate-500">{item.platform ?? "—"}</td>
              <td className="px-4 py-2 font-medium text-slate-900">{item.title}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
