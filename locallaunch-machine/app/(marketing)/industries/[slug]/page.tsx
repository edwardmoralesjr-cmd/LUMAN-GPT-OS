import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { INDUSTRY_PAGES, getIndustryPage } from "@/lib/marketing/industries";

export function generateStaticParams() {
  return INDUSTRY_PAGES.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = getIndustryPage(slug);
  if (!page) return {};
  return {
    title: `Marketing for ${page.name}`,
    description: page.subhead,
    alternates: { canonical: `/industries/${page.slug}` },
  };
}

export default async function IndustryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = getIndustryPage(slug);
  if (!page) notFound();

  return (
    <div className="mx-auto max-w-4xl px-4 py-20 sm:px-6">
      <p className="text-sm font-semibold uppercase tracking-wide text-brand-600">For {page.name}</p>
      <h1 className="mt-2 font-display text-4xl font-bold text-ink-900">{page.headline}</h1>
      <p className="mt-4 text-lg text-slate-600">{page.subhead}</p>
      <Button asChild size="lg" className="mt-8">
        <Link href="/pricing">
          Build My Marketing Month <ArrowRight className="h-4 w-4" />
        </Link>
      </Button>

      <div className="mt-16 grid gap-8 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="flex items-center gap-2 font-semibold text-ink-900">
            <X className="h-4 w-4 text-red-500" /> Common Problems
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
            {page.painPoints.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border border-brand-200 bg-brand-50 p-6">
          <h2 className="flex items-center gap-2 font-semibold text-ink-900">
            <Check className="h-4 w-4 text-brand-600" /> What We Build For You
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-700">
            {page.contentIdeas.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </div>
      </div>

      <p className="mt-16 text-center text-sm text-slate-500">
        Not a {page.name.toLowerCase().replace(/s$/, "")}? LocalLaunch Machine works for any local or service
        business. <Link href="/pricing" className="text-brand-700 hover:underline">See pricing</Link>.
      </p>
    </div>
  );
}
