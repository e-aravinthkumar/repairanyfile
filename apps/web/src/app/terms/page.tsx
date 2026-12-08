import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Terms of Use - RepairAnyFile",
  description:
    "Terms of use and MIT open-source license notice for RepairAnyFile.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <>
      <Header />

      <main className="flex-1 px-4 py-12 sm:px-6">
        <article className="mx-auto max-w-3xl space-y-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to RepairAnyFile
          </Link>

          <h1 className="text-3xl font-bold tracking-tight">Terms of Use</h1>

          <p className="text-sm text-slate-500 dark:text-slate-400">
            Last updated: December 6, 2026
          </p>

          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              1. Keep a Backup of Your Original File
            </h2>
            <p>
              RepairAnyFile repairs files in memory and lets you download a new
              copy without modifying your original file on disk. Always keep a
              backup of your original corrupted file before replacing it.
            </p>
          </section>

          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              2. No Warranty (MIT License)
            </h2>
            <p>
              RepairAnyFile is open-source software licensed under the MIT
              License and is provided &ldquo;as is&rdquo;, without warranty of any
              kind. Not all corrupted files can be recovered—particularly when
              compressed pixel or audio bitstreams are missing or overwritten.
            </p>
          </section>
        </article>
      </main>

      <Footer />
    </>
  );
}
