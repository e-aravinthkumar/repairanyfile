import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { SUPPORT_EMAIL } from "@/config/site";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Privacy Policy - RepairAnyFile",
  description:
    "RepairAnyFile processes all files 100% locally in your browser using WebAssembly. Zero files or personal data are uploaded to any server.",
  path: "/privacy",
});

export default function PrivacyPage() {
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
            <ShieldCheck className="h-7 w-7 shrink-0 text-emerald-600" aria-hidden="true" />
            <h1 className="text-3xl font-bold tracking-tight">Privacy Policy</h1>
          </div>

          <p className="text-sm text-slate-500 dark:text-slate-400">
            Last updated: December 13, 2026
          </p>

          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              1. Zero File Uploads (100% Client-Side)
            </h2>
            <p>
              RepairAnyFile runs its entire Rust file-repair engine inside your
              browser using WebAssembly and a local Web Worker. Your photos,
              audio recordings, PDFs, spreadsheets, and archives never leave your
              device and are never transmitted to or stored on any server.
            </p>
          </section>

          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              2. Browser Storage &amp; Privacy-First Analytics
            </h2>
            <p>
              RepairAnyFile does not use tracking cookies or ad networks. We may
              use privacy-first, cookieless Cloudflare Web Analytics for
              aggregate page-view counts (never file contents or filenames). If
              you click a voluntary support link, we store a single local flag (
              <code className="font-mono text-xs">repairanyfile_supporter=1</code>)
              in your browser&apos;s <code className="font-mono text-xs">localStorage</code>{" "}
              so we do not show the contribution prompt again.
            </p>
          </section>

          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              3. External Links &amp; Voluntary Contributions
            </h2>
            <p>
              If you choose to support the project via Buy Me a Coffee, Dodo Payments,
              Razorpay, or GitHub Sponsors, those third-party sites are governed by their
              own privacy policies. RepairAnyFile never receives your payment
              details.
            </p>
          </section>

          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              4. Developer Contact
            </h2>
            <p>
              Questions about privacy or security can be sent directly to the
              maintainer at{" "}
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
            <Link href="/terms" className="font-medium hover:text-emerald-700 hover:underline dark:hover:text-emerald-400">
              Terms of Use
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
