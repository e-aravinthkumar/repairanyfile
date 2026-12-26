import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Scale } from "lucide-react";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { SUPPORT_EMAIL } from "@/config/site";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Terms of Use - RepairAnyFile",
  description:
    "Terms of use for RepairAnyFile: backup guidance, MIT open-source license, no-warranty notice, and 100% client-side local file repair.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <>
      <Header />

      <main id="main-content" tabIndex={-1} className="flex-1 px-4 py-8 sm:px-6 sm:py-12 focus:outline-none">
        <article className="mx-auto max-w-3xl space-y-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to RepairAnyFile
          </Link>

          <div className="flex items-center gap-3">
            <Scale className="h-7 w-7 shrink-0 text-emerald-600" aria-hidden="true" />
            <h1 className="text-3xl font-bold tracking-tight">Terms of Use</h1>
          </div>

          <p className="text-sm text-slate-500 dark:text-slate-400">
            Last updated: December 13, 2026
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

          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              3. Voluntary Support, Refunds &amp; Digital Delivery
            </h2>
            <p>
              All file-repair and diagnostic tools on RepairAnyFile are free to
              use directly in your browser with no paid subscriptions, physical
              shipping, or gated digital delivery.
            </p>
            <p>
              Optional tips or contributions made through Buy Me a Coffee, Dodo
              Payments, Razorpay, or GitHub Sponsors are voluntary support for ongoing
              open-source maintenance and do not unlock paid features.
              Contributions are non-refundable, except in cases of accidental
              duplicate charges or unauthorized transactions—email{" "}
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="font-medium text-emerald-700 underline hover:text-emerald-800 dark:text-emerald-400"
              >
                {SUPPORT_EMAIL}
              </a>{" "}
              within 7 days with your payment reference for a refund review.
            </p>
          </section>

          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              4. Developer Contact
            </h2>
            <p>
              For support, bug reports, or questions about these terms, email{" "}
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="font-medium text-emerald-700 underline hover:text-emerald-800 dark:text-emerald-400"
              >
                {SUPPORT_EMAIL}
              </a>
              .
            </p>
          </section>

          <nav aria-label="Related trust and legal pages" className="flex flex-wrap gap-3 pt-2 text-xs text-slate-600 dark:text-slate-400">
            <Link href="/privacy" className="font-medium hover:text-emerald-700 hover:underline dark:hover:text-emerald-400">
              Privacy Policy
            </Link>
            <span aria-hidden="true">•</span>
            <Link href="/verify" className="font-medium hover:text-emerald-700 hover:underline dark:hover:text-emerald-400">
              Verify 0 Bytes Uploaded
            </Link>
            <span aria-hidden="true">•</span>
            <Link href="/about" className="font-medium hover:text-emerald-700 hover:underline dark:hover:text-emerald-400">
              About &amp; Maintainer
            </Link>
          </nav>
        </article>
      </main>

      <Footer />
    </>
  );
}
