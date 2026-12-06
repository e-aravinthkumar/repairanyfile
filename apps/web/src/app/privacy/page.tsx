import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Lock, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "Privacy Policy — RepairAnyFile",
  description:
    "RepairAnyFile processes all files 100% locally in your browser using WebAssembly. Zero files or personal data are uploaded to any server.",
  alternates: {
    canonical: "/privacy",
  },
};

export default function PrivacyPage() {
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

          <div className="flex items-center gap-3">
            <ShieldCheck className="h-7 w-7 text-emerald-600" aria-hidden="true" />
            <h1 className="text-3xl font-bold tracking-tight">Privacy Policy</h1>
          </div>

          <p className="text-sm text-slate-500 dark:text-slate-400">
            Last updated: December 6, 2026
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
              2. Browser Storage (`localStorage`)
            </h2>
            <p>
              RepairAnyFile does not use tracking cookies or analytics scripts.
              If you click a voluntary support link, we store a single local flag
              (<code className="font-mono text-xs">repairanyfile_supporter=1</code>)
              in your browser&apos;s <code className="font-mono text-xs">localStorage</code>{" "}
              so we do not show the contribution prompt again. You can clear this
              at any time in your browser settings.
            </p>
          </section>

          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              3. External Links &amp; Voluntary Contributions
            </h2>
            <p>
              If you choose to support the project via Razorpay, Ko-fi, or GitHub
              Sponsors, those third-party sites are governed by their own privacy
              policies. RepairAnyFile never receives your payment details.
            </p>
          </section>
        </article>
      </main>

      <Footer />
    </>
  );
}
