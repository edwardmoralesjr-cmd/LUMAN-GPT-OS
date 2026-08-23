import Link from "next/link";
import { requireAdmin } from "@/lib/auth/guards";

const NAV = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/jobs", label: "Generation Monitor" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();

  return (
    <div className="min-h-screen bg-ink-50">
      <header className="border-b border-slate-200 bg-ink-950">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/admin" className="font-display text-lg font-bold text-white">
            LocalLaunch <span className="text-brand-400">Admin</span>
          </Link>
          <nav className="flex items-center gap-6">
            {NAV.map((item) => (
              <Link key={item.href} href={item.href} className="text-sm font-medium text-slate-300 hover:text-white">
                {item.label}
              </Link>
            ))}
            <Link href="/dashboard" className="text-sm font-medium text-slate-400 hover:text-white">
              ← Back to app
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
