import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, Lock } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { Footer } from "@/components/Footer";
import { RepairDropzone } from "@/components/RepairDropzone";
import { FIX_ISSUE_PAGES, FORMAT_SEO_PAGES } from "@/data/formats";
import type { SampleKind } from "@/lib/sampleFiles";

export function generateStaticParams() {
  return FIX_ISSUE_PAGES.map((item) => ({ issue: item.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ issue: string }>;
}): Promise<Metadata> {
  const { issue } = await params;
  const entry = FIX_ISSUE_PAGES.find((item) => item.slug === issue);
  if (!entry) return {};
  return {
    title: entry.metaTitle,
    description: entry.metaDescription,
    alternates: {
      canonical: `/fix/${entry.slug}`,
    },
  };
}

export default async function FixIssuePage({
  params,
}: {
  params: Promise<{ issue: string }>;
}) {
  const { issue } = await params;
  const entry = FIX_ISSUE_PAGES.find((item) => item.slug === issue);
  if (!entry) notFound();

  const formatEntry = FORMAT_SEO_PAGES.find((f) => f.slug === entry.formatSlug);

  return (
    <>
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 font-bold">
            <BrandLogo className="h-8 w-8" />
            <span className="text-lg tracking-tight">RepairAnyFile</span>
          </Link>
          <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 dark:text-emerald-400">
            <Lock className="h-4 w-4" aria-hidden="true" />
            100% Local WASM
          </span>
        </div>
      </header>

      <main className="flex-1 px-4 py-10 sm:px-6">
        <div className="mx-auto max-w-3xl">
          <Link
            href={`/repair/${entry.formatSlug}`}
            className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to {formatEntry?.name ?? entry.formatSlug.toUpperCase()} repair
          </Link>

          <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
            {entry.headline}
          </h1>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
            {entry.symptom}
          </p>
        </div>

        <div className="mt-8">
          <RepairDropzone
            targetFormatName={formatEntry?.name ?? entry.formatSlug.toUpperCase()}
            accept={formatEntry?.extensions.join(",")}
            defaultSample={entry.formatSlug as SampleKind}
          />
        </div>

        <section className="mx-auto mt-12 max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-lg font-semibold">How RepairAnyFile Fixes This Locally</h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            {entry.howWeFixIt}
          </p>
          {formatEntry && (
            <>
              <ul className="mt-4 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                {formatEntry.repairs.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-5">
                <Link
                  href={`/repair/${formatEntry.slug}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
                >
                  Open full {formatEntry.name} repair guide &amp; FAQs
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </>
          )}
        </section>
      </main>

      <Footer />
    </>
  );
}
