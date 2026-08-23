import Link from "next/link";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { href: "/pricing", label: "Pricing" },
      { href: "/#how-it-works", label: "How It Works" },
      { href: "/#pack-contents", label: "What You Get" },
      { href: "/#faq", label: "FAQ" },
    ],
  },
  {
    title: "Industries",
    links: [
      { href: "/industries/landscapers", label: "Landscapers" },
      { href: "/industries/plumbers", label: "Plumbers" },
      { href: "/industries/salons", label: "Salons" },
      { href: "/industries/restaurants", label: "Restaurants" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/legal/terms", label: "Terms of Service" },
      { href: "/legal/privacy", label: "Privacy Policy" },
      { href: "/legal/refund-policy", label: "Refund Policy" },
      { href: "/legal/ai-disclaimer", label: "AI Content Disclaimer" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 bg-ink-950 text-slate-300">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="font-display text-lg font-bold text-white">
              LocalLaunch <span className="text-brand-400">Machine</span>
            </p>
            <p className="mt-2 max-w-xs text-sm text-slate-400">
              Your next 30 days of marketing are done.
            </p>
          </div>
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <p className="text-sm font-semibold text-white">{col.title}</p>
              <ul className="mt-3 space-y-2">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-sm text-slate-400 hover:text-white">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 border-t border-slate-800 pt-6 text-xs text-slate-500">
          © {new Date().getFullYear()} LocalLaunch Machine. AI-generated marketing content — always review before
          publishing.
        </div>
      </div>
    </footer>
  );
}
