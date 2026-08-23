import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowRight,
  CalendarCheck,
  Sparkles,
  Rocket,
  ClipboardList,
  Wand2,
  MonitorSmartphone,
  Star,
  MousePointerClick,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PricingCards } from "@/components/marketing/pricing-cards";
import { TARGET_BUSINESSES, PACK_CONTENTS, FAQ_ITEMS } from "@/lib/marketing/content";

export const metadata: Metadata = {
  title: "Your next 30 days of marketing are done.",
  alternates: { canonical: "/" },
};

const HOW_IT_WORKS = [
  {
    step: "1",
    icon: ClipboardList,
    title: "Tell Us About Your Business",
    description: "Complete a guided business profile — about five minutes, no marketing jargon.",
  },
  {
    step: "2",
    icon: MousePointerClick,
    title: "Choose Your Plan",
    description: "Purchase securely through Stripe. One-time kit or a monthly subscription.",
  },
  {
    step: "3",
    icon: Wand2,
    title: "We Build Your Month",
    description: "LocalLaunch Machine generates your full campaign — strategy, content, graphics, and calendar.",
  },
  {
    step: "4",
    icon: Rocket,
    title: "Start Marketing",
    description: "Copy, download, schedule, or adapt the content. It's yours to use however you market.",
  },
];

const BENEFITS = [
  { title: "Hours back every week", description: "Stop staring at a blank caption box. Your month is planned before it starts." },
  { title: "Consistent, on-brand voice", description: "Every post reflects your tone, your offers, and your actual business — never generic filler." },
  { title: "Nothing falls through the cracks", description: "A real calendar means promotions, seasonal moments, and follow-up content actually happen." },
  { title: "No AI-fatigue for your customers", description: "Varied content types and angles, not the same three posts reworded thirty times." },
];

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-ink-950">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              "radial-gradient(circle at 15% 20%, rgba(45,212,191,0.25), transparent 40%), radial-gradient(circle at 85% 0%, rgba(245,158,11,0.18), transparent 45%)",
          }}
        />
        <div className="relative mx-auto max-w-6xl px-4 py-24 sm:px-6 sm:py-32">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs font-medium uppercase tracking-wide text-brand-300">
              <Sparkles className="h-3.5 w-3.5" />
              Stop wondering what to post
            </span>
            <h1 className="text-balance mt-6 font-display text-4xl font-bold leading-[1.1] text-white sm:text-6xl">
              Your next 30 days of marketing are done.
            </h1>
            <p className="mt-6 text-balance text-lg leading-relaxed text-slate-300 sm:text-xl">
              Tell LocalLaunch Machine about your business once. We&apos;ll build your social content, promotions,
              ads, and marketing calendar automatically.
            </p>
            <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button asChild size="lg" className="w-full sm:w-auto">
                <Link href="/pricing">
                  Build My Marketing Month <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="w-full border-white/20 bg-transparent text-white hover:bg-white/10 sm:w-auto">
                <Link href="#pack-contents">See What You Get</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-3xl font-bold text-ink-900">How It Works</h2>
          <p className="mt-3 text-slate-600">Four steps between you and a done marketing month.</p>
        </div>
        <div className="mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {HOW_IT_WORKS.map((item) => (
            <div key={item.step} className="relative rounded-2xl border border-slate-200 bg-white p-6">
              <span className="font-display text-4xl font-bold text-brand-100">{item.step}</span>
              <item.icon className="mt-2 h-6 w-6 text-brand-600" />
              <h3 className="mt-3 font-semibold text-ink-900">{item.title}</h3>
              <p className="mt-1.5 text-sm text-slate-600">{item.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Marketing Pack Contents */}
      <section id="pack-contents" className="bg-ink-50 py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-3xl font-bold text-ink-900">Everything In Your Marketing Pack</h2>
            <p className="mt-3 text-slate-600">A complete, organized system — not a pile of disconnected posts.</p>
          </div>
          <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PACK_CONTENTS.map((item) => (
              <div key={item.title} className="rounded-xl border border-slate-200 bg-white p-5">
                <h3 className="font-semibold text-ink-900">{item.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Sample Dashboard Preview */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <MonitorSmartphone className="h-8 w-8 text-brand-600" />
            <h2 className="mt-4 font-display text-3xl font-bold text-ink-900">One dashboard for the whole month.</h2>
            <p className="mt-4 text-slate-600">
              Your calendar, social posts, graphics, ads, emails, and downloads — all in one place. Copy what you
              need, edit what you want to change, regenerate what&apos;s not quite right.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-slate-700">
              <li className="flex items-center gap-2">
                <CalendarCheck className="h-4 w-4 text-brand-600" /> Full calendar and week/list views
              </li>
              <li className="flex items-center gap-2">
                <Star className="h-4 w-4 text-brand-600" /> Favorite your best-performing content
              </li>
              <li className="flex items-center gap-2">
                <Wand2 className="h-4 w-4 text-brand-600" /> Regenerate any single item, keep the rest
              </li>
            </ul>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-lg">
            <div className="rounded-xl bg-ink-50 p-4">
              <div className="mb-3 flex items-center justify-between">
                <div className="h-2.5 w-24 rounded-full bg-slate-300" />
                <div className="h-6 w-16 rounded-full bg-brand-100" />
              </div>
              <div className="space-y-2">
                {[92, 78, 85, 60].map((w, i) => (
                  <div key={i} className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-3">
                    <div className="h-9 w-9 shrink-0 rounded-lg bg-brand-100" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-2 rounded-full bg-slate-200" style={{ width: `${w}%` }} />
                      <div className="h-2 w-1/3 rounded-full bg-slate-100" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Who It Is For */}
      <section className="bg-ink-50 py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-3xl font-bold text-ink-900">Built for Local & Service Businesses</h2>
            <p className="mt-3 text-slate-600">If your customers are local, LocalLaunch Machine works for you.</p>
          </div>
          <div className="mt-10 flex flex-wrap justify-center gap-2.5">
            {TARGET_BUSINESSES.map((biz) => (
              <span key={biz} className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700">
                {biz}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-3xl font-bold text-ink-900">Why Business Owners Switch</h2>
        </div>
        <div className="mt-14 grid gap-8 sm:grid-cols-2">
          {BENEFITS.map((b) => (
            <div key={b.title} className="flex gap-4">
              <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand-600" />
              <div>
                <h3 className="font-semibold text-ink-900">{b.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{b.description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Before vs After */}
      <section className="bg-ink-950 py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <h2 className="text-center font-display text-3xl font-bold text-white">Before vs. After</h2>
          <div className="mt-12 grid gap-6 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Before</p>
              <ul className="mt-4 space-y-3 text-sm text-slate-300">
                <li>Staring at a blank post, unsure what to write</li>
                <li>Posting is inconsistent — or stops entirely</li>
                <li>Same three offers recycled every month</li>
                <li>No real plan, just reacting</li>
              </ul>
            </div>
            <div className="rounded-2xl border border-brand-500/30 bg-brand-500/10 p-6">
              <p className="text-xs font-semibold uppercase tracking-wide text-brand-300">After</p>
              <ul className="mt-4 space-y-3 text-sm text-white">
                <li>A full month of content ready before it starts</li>
                <li>Consistent posting across every platform you use</li>
                <li>Fresh angles, varied content, real strategy</li>
                <li>A calendar you can actually follow</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-3xl font-bold text-ink-900">Simple, Transparent Pricing</h2>
          <p className="mt-3 text-slate-600">Pick a plan. Cancel anytime from your billing page.</p>
        </div>
        <div className="mt-14">
          <PricingCards />
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="bg-ink-50 py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <h2 className="text-center font-display text-3xl font-bold text-ink-900">Frequently Asked Questions</h2>
          <div className="mt-10 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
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
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="rounded-3xl bg-gradient-to-br from-brand-700 to-brand-900 px-8 py-16 text-center">
          <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
            Your marketing department is one form away.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-brand-100">
            Tell us about your business. We&apos;ll build your next 30 days of marketing automatically.
          </p>
          <Button asChild size="lg" className="mt-8 bg-white text-brand-800 hover:bg-brand-50">
            <Link href="/pricing">
              Build My Marketing Month <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>
    </>
  );
}
