import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen } from "lucide-react";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { TECH_GUIDES } from "@/data/techGuides";
import { pageMetadata } from "@/lib/seo";
import { renderInlineCode } from "@/lib/inlineCode";

export const metadata: Metadata = pageMetadata({
  title: "Technical File-Format Guides - RepairAnyFile",
  description:
    "Deep-dive engineering guides on ZIP Central Directories, MP4 moov/mdat atoms, PDF xref tables, and PNG/JPEG binary structure.",
  path: "/guides",
});

export default function GuidesIndexPage() {
  return (
    <>
      <Header />

      <main id="main-content" tabIndex={-1} className="flex-1 px-4 py-8 sm:px-6 sm:py-12 focus:outline-none">
        <div className="mx-auto max-w-4xl space-y-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to RepairAnyFile
          </Link>

          <div className="flex items-center gap-3">
            <BookOpen className="h-7 w-7 shrink-0 text-emerald-600" aria-hidden="true" />
            <h1 className="text-3xl font-bold tracking-tight">
              Technical File-Format Guides
            </h1>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {TECH_GUIDES.map((guide) => (
              <Link
                key={guide.slug}
                href={`/guides/${guide.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-emerald-500 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <span className="font-mono text-xs uppercase text-emerald-700 dark:text-emerald-400">
                    {guide.formatSlug}
                  </span>
                  <h2 className="mt-1 text-base font-semibold group-hover:text-emerald-700 dark:group-hover:text-emerald-300">
                    {guide.title}
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {renderInlineCode(guide.summary)}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  Read technical guide
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
