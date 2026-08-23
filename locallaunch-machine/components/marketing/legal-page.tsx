export function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="font-display text-3xl font-bold text-ink-900">{title}</h1>
      <p className="mt-2 text-sm text-slate-500">Last updated: {updated}</p>
      <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        This is a starter template, not legal advice. Have it reviewed by a qualified attorney before relying on it
        in production.
      </div>
      <div className="prose prose-slate mt-10 max-w-none prose-headings:font-display prose-headings:text-ink-900 prose-a:text-brand-700">
        {children}
      </div>
    </div>
  );
}
