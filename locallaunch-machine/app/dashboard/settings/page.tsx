import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth/guards";
import { getDashboardContext } from "@/lib/dashboard/data";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { AccountNameForm } from "@/components/dashboard/account-name-form";
import { DeleteAccountDialog } from "@/components/dashboard/delete-account-dialog";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { supabase, user } = await requireUser();
  const { data: profile } = await supabase.from("profiles").select("*").eq("user_id", user.id).maybeSingle();
  const { subscription } = await getDashboardContext(user.id);

  const hasActiveSubscription = subscription?.status === "active" || subscription?.status === "trialing";

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="font-display text-2xl font-bold text-ink-900">Settings</h1>

      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
          <CardDescription>{profile?.email ?? user.email}</CardDescription>
        </CardHeader>
        <CardContent>
          <AccountNameForm initialName={profile?.name ?? null} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Business</CardTitle>
          <CardDescription>Update your business details and brand preferences.</CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/dashboard/brand-profile" className="text-sm font-medium text-brand-700 hover:underline">
            Edit Brand Profile →
          </Link>
        </CardContent>
      </Card>

      <Card className="border-red-200">
        <CardHeader>
          <CardTitle className="text-red-700">Danger Zone</CardTitle>
          <CardDescription>Permanently delete your account and all associated data.</CardDescription>
        </CardHeader>
        <CardContent>
          <DeleteAccountDialog hasActiveSubscription={hasActiveSubscription} />
        </CardContent>
      </Card>
    </div>
  );
}
