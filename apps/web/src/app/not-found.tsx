import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, FileQuestion, FileWarning } from "lucide-react";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { FIX_ISSUE_PAGES } from "@/data/fixGuides";
import { FORMAT_SEO_PAGES } from "@/data/formats";

export const metadata: Metadata = {
  title: "Page Not Found (404) — RepairAnyFile",
  description:
    "This page does not exist. Pick a format repair tool or an error guide to repair your file locally in your browser.",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <>
      <Header />

      <main
        id="main-content"
        tabIndex={-1}
        className="flex flex-1 flex-col items-center px-4 py-8 text-center sm:px-6 sm:py-12 focus:outline-none"
      >
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          <FileQuestion className="h-7 w-7" aria-hidden="true" />
        </div>
        <p className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Error 404
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">Page Not Found</h1>
        <p className="mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
          The repair guide or page you requested does not exist. Head back to the
          main workspace, or pick the tool for your file type below. Every tool
          runs locally in your browser.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to RepairAnyFile
        </Link>

        <section
          aria-labelledby="nf-formats-heading"
          className="mt-12 w-full max-w-3xl text-left"
        >
          <h2
            id="nf-formats-heading"
            className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
          >
            Format repair tools
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {FORMAT_SEO_PAGES.map((format) => (
              <Link
                key={format.slug}
                href={`/repair/${format.slug}`}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-emerald-500 hover:text-emerald-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
              >
                Repair {format.name}
              </Link>
            ))}
          </div>
        </section>

        <section
          aria-labelledby="nf-guides-heading"
          className="mt-8 w-full max-w-3xl text-left"
        >
          <h2
            id="nf-guides-heading"
            className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
          >
            Common error guides
          </h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {FIX_ISSUE_PAGES.map((guide) => (
              <li key={guide.slug}>
                <Link
                  href={`/fix/${guide.slug}`}
                  className="group flex items-start gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 hover:border-emerald-500 hover:text-emerald-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                >
                  <FileWarning
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />
                  <span className="flex-1">{guide.headline}</span>
                  <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <Footer />
    </>
  );
}
