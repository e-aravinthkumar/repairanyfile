import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "Terms of Use — RepairAnyFile",
  description:
    "Terms of use and MIT open-source license notice for RepairAnyFile.",
  alternates: {
    canonical: "/terms",
  },
};

export default function TermsPage() {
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
