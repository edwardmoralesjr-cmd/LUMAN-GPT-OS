import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth/guards";
import { getDashboardContext } from "@/lib/dashboard/data";
import { getPlanById } from "@/config/plans";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ManageBillingButton } from "@/components/dashboard/manage-billing-button";

export const metadata: Metadata = { title: "Billing" };

function formatDate(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

export default async function BillingPage() {
  const { user } = await requireUser();
  const { subscription, purchases } = await getDashboardContext(user.id);
  const plan = subscription ? getPlanById(subscription.plan_id) : undefined;

  const isPastDue = subscription?.status === "past_due" || subscription?.status === "unpaid";

  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="font-display text-2xl font-bold text-ink-900">Billing</h1>

      {isPastDue && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6 text-sm text-red-800">
            Your last payment didn&apos;t go through. Update your billing to keep your subscription active and
            resume monthly marketing packs.
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Subscription</CardTitle>
          <CardDescription>
            {subscription ? "Manage your plan, payment method, and invoices." : "You don't have an active subscription."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {subscription ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-sm text-slate-500">Plan</p>
                  <p className="font-medium text-slate-900">{plan?.name ?? subscription.plan_id}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">Status</p>
                  <Badge variant={subscription.status === "active" ? "success" : "warning"}>
                    {subscription.status.replace(/_/g, " ")}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-slate-500">Renews</p>
                  <p className="font-medium text-slate-900">{formatDate(subscription.current_period_end)}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">Cancels at period end</p>
                  <p className="font-medium text-slate-900">{subscription.cancel_at_period_end ? "Yes" : "No"}</p>
                </div>
              </div>
              <ManageBillingButton />
            </>
          ) : (
            <Button asChild>
              <Link href="/pricing">View Plans</Link>
            </Button>
          )}
        </CardContent>
      </Card>

      {purchases.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>One-Time Purchases</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-slate-100">
              {purchases.map((p) => (
                <li key={p.id} className="flex items-center justify-between py-3 text-sm">
                  <div>
                    <p className="font-medium text-slate-900">{getPlanById(p.plan_id)?.name ?? p.plan_id}</p>
                    <p className="text-slate-500">{new Date(p.created_at).toLocaleDateString()}</p>
                  </div>
                  <Badge variant={p.status === "paid" ? "success" : "secondary"}>{p.status}</Badge>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
