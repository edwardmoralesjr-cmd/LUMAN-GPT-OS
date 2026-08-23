import Link from "next/link";
import { Check } from "lucide-react";
import { PLAN_LIST } from "@/config/plans";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const PLAN_HIGHLIGHTS: Record<string, string[]> = {
  one_time_kit: [
    "1 complete marketing pack",
    "20 social posts",
    "10 branded graphics",
    "Video concepts, ads, email & SMS",
    "Full PDF + CSV + ZIP download",
    "No subscription",
  ],
  starter: [
    "1 marketing pack every month",
    "16 social posts / month",
    "8 branded graphics / month",
    "Email & SMS content",
    "Review response library",
    "6 regenerations / month",
  ],
  growth: [
    "1 marketing pack every month",
    "30 social posts / month",
    "16 branded graphics / month",
    "Video concepts & ad concepts",
    "Priority generation",
    "15 regenerations / month",
  ],
  pro: [
    "1 marketing pack every month",
    "45 social posts / month",
    "25 branded graphics / month",
    "Advanced graphic templates",
    "Priority generation",
    "40 regenerations / month",
  ],
};

export function PricingCards() {
  return (
    <div className="grid gap-6 lg:grid-cols-4">
      {PLAN_LIST.map((plan) => (
        <div
          key={plan.id}
          className={cn(
            "flex flex-col rounded-2xl border bg-white p-6 shadow-sm",
            plan.mostPopular ? "border-brand-600 ring-2 ring-brand-600" : "border-slate-200"
          )}
        >
          {plan.mostPopular && (
            <Badge className="mb-3 w-fit" variant="default">
              Most Popular
            </Badge>
          )}
          <h3 className="font-display text-lg font-bold text-ink-900">{plan.name}</h3>
          <p className="mt-1 text-sm text-slate-500">{plan.tagline}</p>
          <div className="mt-4 flex items-baseline gap-1">
            <span className="text-3xl font-bold text-ink-900">${plan.priceUsd}</span>
            <span className="text-sm text-slate-500">{plan.billingType === "monthly" ? "/month" : " one-time"}</span>
          </div>
          <ul className="mt-6 flex-1 space-y-2.5">
            {(PLAN_HIGHLIGHTS[plan.id] ?? []).map((line) => (
              <li key={line} className="flex items-start gap-2 text-sm text-slate-600">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                {line}
              </li>
            ))}
          </ul>
          <Button asChild size="lg" className="mt-6" variant={plan.mostPopular ? "default" : "outline"}>
            <Link href={`/checkout/start?plan=${plan.id}`}>
              {plan.billingType === "monthly" ? "Start Building" : "Get My Marketing Kit"}
            </Link>
          </Button>
        </div>
      ))}
    </div>
  );
}
