import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Network, ShieldCheck, WifiOff } from "lucide-react";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Verify 0 Bytes Uploaded - RepairAnyFile",
  description:
    "Verify yourself in 30 seconds that RepairAnyFile repairs files 100% locally in your browser with zero server uploads using DevTools or Airplane Mode.",
  path: "/verify",
});

export default function VerifyPage() {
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
            <h1 className="text-3xl font-bold tracking-tight">
              Verify 0 Bytes Uploaded
            </h1>
          </div>

          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Don&apos;t take our word for it—you can prove in under 30 seconds that
            RepairAnyFile never sends your files to any server.
          </p>

          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <div className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
              <Network className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
              <h2>Method 1: Check Browser DevTools Network Tab</h2>
            </div>
            <ol className="list-decimal space-y-1.5 pl-5">
              <li>
                Open DevTools (<code className="font-mono text-xs">F12</code>,{" "}
                <code className="font-mono text-xs">Ctrl+Shift+I</code>, or{" "}
                <code className="font-mono text-xs">Cmd+Opt+I</code>) and switch
                to the <strong>Network</strong> tab.
              </li>
              <li>
                Filter by <strong>Fetch/XHR</strong> and clear existing entries.
              </li>
              <li>
                Drop any file (or click a broken sample) and run a repair.
              </li>
              <li>
                Confirm <strong>0 bytes</strong> are uploaded—the only local
                assets fetched on first run are the static{" "}
                <code className="break-words [overflow-wrap:anywhere] font-mono text-xs">/wasm/repair_wasm_bg.wasm</code>{" "}
                engine and worker script.
              </li>
            </ol>
          </section>

          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <div className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
              <WifiOff className="h-5 w-5 text-emerald-600" aria-hidden="true" />
              <h2>Method 2: Test Completely Offline (Airplane Mode)</h2>
            </div>
            <ol className="list-decimal space-y-1.5 pl-5">
              <li>Load RepairAnyFile in your browser.</li>
              <li>
                Turn on <strong>Airplane Mode</strong> or disconnect your Wi-Fi /
                Ethernet.
              </li>
              <li>
                Select a corrupted photo, audio clip, PDF, or ZIP—repair and
                download still work at full speed locally.
              </li>
            </ol>
          </section>

          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Method 3: Inspect the Content Security Policy &amp; Service Worker
            </h2>
            <p>
              Every static page ships with a strict{" "}
              <code className="break-words [overflow-wrap:anywhere] font-mono text-xs">Content-Security-Policy</code>{" "}
              header and a per-page hashed{" "}
              <code className="break-words [overflow-wrap:anywhere] font-mono text-xs">&lt;meta&gt;</code> policy
              that restricts inline scripts to build-time SHA-256 hashes.
              Network connections in{" "}
              <code className="break-words [overflow-wrap:anywhere] font-mono text-xs">connect-src</code> are
              restricted to <code className="break-words [overflow-wrap:anywhere] font-mono text-xs">&apos;self&apos;</code>{" "}
              and Cloudflare Web Analytics. Donation buttons are plain external
              links—no third-party payment scripts are loaded.
            </p>
            <p>
              After your first visit, the generated service worker precaches the
              app shell and WebAssembly bundle so subsequent repairs work even
              with zero internet access. You can also audit the full build and
              worker code directly on GitHub.
            </p>
          </section>

          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 dark:border-emerald-900/50 dark:bg-emerald-950/30">
            <p className="text-sm font-semibold text-emerald-950 dark:text-emerald-200">
              Inspect a file&apos;s raw header bytes locally
            </p>
            <p className="mt-1 text-xs text-emerald-900/80 dark:text-emerald-300/80">
              Check magic bytes, container structure, and corruption symptoms in your browser without uploading anything.
            </p>
            <Link
              href="/inspect"
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 hover:underline dark:text-emerald-300"
            >
              Open the local File Inspector
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <nav aria-label="Related trust and legal pages" className="flex flex-wrap gap-3 pt-2 text-xs text-slate-600 dark:text-slate-400">
            <Link href="/privacy" className="font-medium hover:text-emerald-700 hover:underline dark:hover:text-emerald-400">
              Privacy Policy
            </Link>
            <span aria-hidden="true">•</span>
            <Link href="/terms" className="font-medium hover:text-emerald-700 hover:underline dark:hover:text-emerald-400">
              Terms of Use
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
