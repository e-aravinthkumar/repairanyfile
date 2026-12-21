import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Code2, Mail, ShieldCheck } from "lucide-react";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { SUPPORT_EMAIL } from "@/config/site";
import { pageMetadata } from "@/lib/seo";
import { GITHUB_REPO_URL } from "@/lib/structuredData";

export const metadata: Metadata = pageMetadata({
  title: "About & Maintainer - RepairAnyFile",
  description:
    "Learn about RepairAnyFile, its independent maintainer, MIT open-source license, and why client-side WebAssembly file repair stays 100% free.",
  path: "/about",
});

export default function AboutPage() {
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
              About RepairAnyFile
            </h1>
          </div>

          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Why RepairAnyFile Exists
            </h2>
            <p>
              Most online file-repair tools force you to upload private photos,
              recordings, or documents to a remote server—and then charge per
              file or cap sizes. RepairAnyFile runs its Rust recovery engine
              inside your browser via WebAssembly so there are no upload queues,
              no server storage costs, and no file-size paywalls.
            </p>
          </section>

          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Maintainer &amp; Open-Source License
            </h2>
            <p>
              Built and maintained by an independent developer (Aravinth Kumar).
              All Rust crates and web app source code are open-source under the{" "}
              <a
                href={`${GITHUB_REPO_URL}/blob/main/LICENSE`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-emerald-700 underline hover:text-emerald-800 dark:text-emerald-400"
              >
                MIT License
              </a>
              .
            </p>
            <div className="flex flex-wrap gap-4 pt-2 text-xs">
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-medium text-slate-700 hover:text-emerald-700 dark:text-slate-200"
              >
                <Code2 className="h-4 w-4" aria-hidden="true" />
                GitHub Repository
              </a>
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="inline-flex items-center gap-1.5 font-medium text-slate-700 hover:text-emerald-700 dark:text-slate-200"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
                {SUPPORT_EMAIL}
              </a>
            </div>
          </section>

          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              How It Works Under the Hood
            </h2>
            <p>
              The repair engine is split into focused Rust crates—covering core
              magic-byte detection, images, audio, video, documents/archives,
              and structured data—compiled to a single WebAssembly module via{" "}
              <code className="font-mono text-xs">wasm-bindgen</code>. The web
              app is a static Next.js export with a strict Content Security
              Policy and a service worker that precaches the app shell and WASM
              binary so repairs work offline after the first load.
            </p>
            <p>
              For streamable containers larger than 25 MB (WAV, WebP, BMP, GIF,
              and PDF), a Web Worker reads only the leading and trailing 64 KB
              slices using <code className="font-mono text-xs">File.slice()</code>{" "}
              and stitches repaired headers back onto the untouched payload in
              constant memory.
            </p>
          </section>

          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Honest Limits
            </h2>
            <p>
              RepairAnyFile rebuilds broken structure around surviving bytes—such
              as headers, chunk sizes, CRC32 checksums, ZIP Central Directories,
              PDF <code className="font-mono text-xs">xref</code> tables, and
              missing <code className="font-mono text-xs">moov</code> atoms
              (when a healthy reference video is supplied). It never invents
              overwritten pixels, audio, or document text, and it cannot bypass
              encryption without the original key or password.
            </p>
          </section>

          <nav aria-label="Related trust and legal pages" className="flex flex-wrap gap-3 pt-2 text-xs text-slate-600 dark:text-slate-400">
            <Link href="/verify" className="font-medium hover:text-emerald-700 hover:underline dark:hover:text-emerald-400">
              Verify 0 Bytes Uploaded
            </Link>
            <span aria-hidden="true">•</span>
            <Link href="/privacy" className="font-medium hover:text-emerald-700 hover:underline dark:hover:text-emerald-400">
              Privacy Policy
            </Link>
            <span aria-hidden="true">•</span>
            <Link href="/terms" className="font-medium hover:text-emerald-700 hover:underline dark:hover:text-emerald-400">
              Terms of Use
            </Link>
          </nav>
        </article>
      </main>

      <Footer />
    </>
  );
}
