import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/guards";
import { SidebarNav } from "@/components/dashboard/sidebar-nav";
import { MobileNav } from "@/components/dashboard/mobile-nav";
import { UserMenu } from "@/components/dashboard/user-menu";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user } = await requireUser();

  const [{ data: profile }, { data: business }] = await Promise.all([
    supabase.from("profiles").select("*").eq("user_id", user.id).maybeSingle(),
    supabase.from("businesses").select("id, onboarding_completed_at").eq("owner_user_id", user.id).maybeSingle(),
  ]);

  if (!business?.onboarding_completed_at) {
    redirect("/onboarding");
  }

  return (
    <div className="flex min-h-screen bg-ink-50">
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white md:block">
        <div className="flex h-16 items-center border-b border-slate-200 px-4">
          <Link href="/dashboard" className="font-display text-lg font-bold text-ink-900">
            LocalLaunch <span className="text-brand-600">Machine</span>
          </Link>
        </div>
        <SidebarNav />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
          <MobileNav />
          <div className="md:hidden font-display text-base font-bold text-ink-900">LocalLaunch Machine</div>
          <div className="ml-auto">
            <UserMenu name={profile?.name ?? null} email={profile?.email ?? user.email ?? ""} />
          </div>
        </header>
        <main className="flex-1 px-4 py-6 sm:px-6 sm:py-8">{children}</main>
      </div>
    </div>
  );
}
