import type { Metadata } from "next";
import { PricingCards } from "@/components/marketing/pricing-cards";
import { FAQ_ITEMS } from "@/lib/marketing/content";

export const metadata: Metadata = {
  title: "Pricing",
  description: "One-time marketing kit or a monthly plan — every plan builds a complete, done-for-you marketing pack.",
  alternates: { canonical: "/pricing" },
};

export default function PricingPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="font-display text-4xl font-bold text-ink-900">Pricing</h1>
        <p className="mt-4 text-lg text-slate-600">
          You&apos;re not buying AI credits. You&apos;re buying a completed month of marketing.
        </p>
      </div>
      <div className="mt-14">
        <PricingCards />
      </div>

      <div className="mx-auto mt-24 max-w-3xl">
        <h2 className="text-center font-display text-2xl font-bold text-ink-900">Questions</h2>
        <div className="mt-8 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
          {FAQ_ITEMS.map((item) => (
            <details key={item.q} className="group p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between font-medium text-ink-900">
                {item.q}
                <span className="ml-4 text-slate-400 transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </div>
  );
}
