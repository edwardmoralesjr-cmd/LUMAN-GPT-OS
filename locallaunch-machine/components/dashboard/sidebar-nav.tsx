"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  CalendarDays,
  MessageSquareText,
  Clapperboard,
  Megaphone,
  Mail,
  MessageCircle,
  Star,
  Image as ImageIcon,
  Download,
  Building2,
  CreditCard,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/calendar", label: "Marketing Calendar", icon: CalendarDays },
  { href: "/dashboard/social", label: "Social Posts", icon: MessageSquareText },
  { href: "/dashboard/video", label: "Video Ideas", icon: Clapperboard },
  { href: "/dashboard/ads", label: "Ads", icon: Megaphone },
  { href: "/dashboard/email", label: "Email", icon: Mail },
  { href: "/dashboard/sms", label: "SMS", icon: MessageCircle },
  { href: "/dashboard/reviews", label: "Reviews", icon: Star },
  { href: "/dashboard/graphics", label: "Graphics", icon: ImageIcon },
  { href: "/dashboard/downloads", label: "Downloads", icon: Download },
] as const;

const ACCOUNT_ITEMS = [
  { href: "/dashboard/brand-profile", label: "Brand Profile", icon: Building2 },
  { href: "/dashboard/billing", label: "Billing", icon: CreditCard },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
] as const;

function NavLink({
  href,
  label,
  icon: Icon,
  exact,
}: {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
}) {
  const pathname = usePathname();
  const active = exact ? pathname === href : pathname.startsWith(href);

  return (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
        active ? "bg-brand-50 text-brand-800" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
      )}
    >
      <Icon className="h-4 w-4" />
      {label}
    </Link>
  );
}

export function SidebarNav() {
  return (
    <nav className="flex h-full flex-col gap-6 overflow-y-auto p-4">
      <div className="space-y-1">
        {NAV_ITEMS.map((item) => (
          <NavLink key={item.href} {...item} />
        ))}
      </div>
      <div className="space-y-1 border-t border-slate-200 pt-4">
        {ACCOUNT_ITEMS.map((item) => (
          <NavLink key={item.href} {...item} />
        ))}
      </div>
    </nav>
  );
}
