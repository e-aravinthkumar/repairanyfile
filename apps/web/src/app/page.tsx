import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  Download,
  LifeBuoy,
  ShieldCheck,
  FolderOpen,
  XCircle,
} from "lucide-react";
import { Footer } from "@/components/Footer";
import { GitHubIcon } from "@/components/GitHubIcon";
import { Header } from "@/components/Header";
import { JsonLd } from "@/components/JsonLd";
import { IconTile } from "@/components/IconTile";
import { ProblemFormatHub } from "@/components/ProblemFormatHub";
import { RepairDropzone } from "@/components/RepairDropzone";
import { SelectFileButton } from "@/components/SelectFileButton";
import {
  FileAnatomyDiagram,
  WhereFileGoesDiagram,
} from "@/components/TrustDiagrams";
import { WorkspaceBar } from "@/components/WorkspaceBar";
import {
  HOME_META_DESCRIPTION,
  joinFormatNames,
  SUPPORTED_FORMAT_NAMES,
} from "@/data/formatLabels";
import { FORMAT_SEO_PAGES } from "@/data/formats";
import { PROBLEM_HUB_CATEGORIES } from "@/data/problemHub";
import { RECOVERY_SCENARIOS } from "@/data/recoveryScenarios";
import { SIDEBAR_COUNTS } from "@/data/searchIndex";
import { pageMetadata } from "@/lib/seo";
import { GITHUB_REPO_URL, organization } from "@/lib/structuredData";
import { renderInlineCode } from "@/lib/inlineCode";

export const metadata: Metadata = pageMetadata({
  title: "Repair Corrupted Files Online Free - RepairAnyFile",
  description: HOME_META_DESCRIPTION,
  path: "/",
});

// Browser tools that used to sit in the "Quick actions" strip. They now live in
// the same filterable grid as the format repair pages.
const HUB_TOOLS = [
  {
    label: "File Identifier",
    href: "/tools/file-identifier",
    hint: "Unknown file type",
    categoryId: "archives",
  },
  {
    label: "ZIP Salvage",
    href: "/tools/zip-salvage",
    hint: "Extract from broken ZIPs",
    categoryId: "archives",
  },
];

const COMMON_ERRORS = [
  { label: "moov atom not found", href: "/fix/mp4-moov-atom-not-found" },
  { label: "FFmpeg moov error", href: "/fix/ffmpeg-moov-atom-not-found" },
  { label: "EOCD not found (ZIP)", href: "/fix/zip-end-of-central-directory-not-found" },
  { label: "SOI not found (JPEG)", href: "/fix/jpeg-invalid-marker" },
  { label: "0xc00d36c4 (MP4)", href: "/fix/windows-media-player-0xc00d36c4" },
  { label: "Word unreadable content", href: "/fix/word-found-unreadable-content-docx" },
  { label: "Python BadZipFile", href: "/fix/python-badzipfile-file-is-not-a-zip-file" },
  { label: "PDF xref damaged", href: "/fix/pdf-cross-reference-table-rebuild" },
  { label: "WAV RIFF id error", href: "/fix/wav-file-riff-header-corrupted-audacity" },
  { label: "Unexpected end of archive", href: "/fix/zip-unexpected-end-of-archive" },
] as const;


export default function HomePage() {
  const hubProblems = PROBLEM_HUB_CATEGORIES.flatMap((group) =>
    group.items.map((item) => ({
      title: item.title,
      href: item.href,
      categoryId: group.id,
      categoryLabel: group.label,
    })),
  );
  const hubFormats = FORMAT_SEO_PAGES.map((f) => ({
    slug: f.slug,
    name: f.name,
    extensions: f.extensions,
    categoryId: f.category,
    categoryLabel: f.category,
  }));

  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", ...organization() }} />
      <Header />

      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        {/* 2-Column Workbench Hero (mobile-first: drop zone sits in the first viewport) */}
        <section className="border-b border-zinc-200 bg-dot-grid px-4 pb-6 pt-4 sm:px-6 sm:py-8 lg:py-10 dark:border-zinc-800">
          <div className="mx-auto grid max-w-5xl items-center gap-4 sm:gap-8 lg:grid-cols-[1.02fr_1fr]">
            <div className="text-left">
              <div className="mb-2 inline-flex flex-wrap items-center gap-x-2 gap-y-0.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-medium text-emerald-800 sm:mb-3 sm:px-3 sm:py-1 sm:text-[11px] dark:text-emerald-300">
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {FORMAT_SEO_PAGES.length} Formats · Free Forever
                </span>
                <span aria-hidden="true" className="text-emerald-500">·</span>
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  0 Bytes Uploaded
                </span>
              </div>

              <h1 className="text-[1.6rem] font-bold leading-[1.15] tracking-tight text-zinc-950 sm:text-4xl lg:text-[2.65rem] dark:text-zinc-50">
                Repair Corrupted Files{" "}
                <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                  Without Uploading
                </span>{" "}
                Them
              </h1>

              <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-zinc-600 sm:mt-3 sm:text-base dark:text-zinc-400">
                Client-side file recovery powered by Rust and WebAssembly. Your
                photos, audio, video, PDFs, and Office files are repaired directly
                in browser memory—nothing leaves your device.
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2 sm:mt-5 sm:gap-2.5">
                <SelectFileButton />
                <Link
                  href="/#supported-formats"
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-md border border-zinc-300 bg-white px-2.5 py-2 text-[13px] font-medium text-zinc-800 sm:gap-1.5 sm:px-3.5 sm:text-sm transition-all hover:border-zinc-900 hover:text-zinc-950 hover:shadow-[2px_2px_0_0_#18181b] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none dark:border-zinc-700 dark:bg-[#111113] dark:text-zinc-200 dark:hover:border-zinc-500 dark:hover:text-zinc-50 dark:hover:shadow-[2px_2px_0_0_#27272a]"
                >
                  Browse {FORMAT_SEO_PAGES.length} formats
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-zinc-600 sm:mt-3 dark:text-zinc-400">
                <Link
                  href="/verify"
                  className="inline-flex items-center gap-1 underline-offset-2 hover:text-zinc-950 hover:underline dark:hover:text-zinc-50"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  Verify 0 uploads
                </Link>
                <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-700">|</span>
                <a
                  href={GITHUB_REPO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 underline-offset-2 hover:text-zinc-950 hover:underline dark:hover:text-zinc-50"
                >
                  <GitHubIcon className="h-3.5 w-3.5" />
                  MIT Open-Source
                </a>
              </div>
            </div>

            <div className="w-full min-w-0">
              <RepairDropzone
                supportedFormatsLabel={joinFormatNames(SUPPORTED_FORMAT_NAMES)}
              />
            </div>
          </div>
        </section>

        <div className="space-y-12 px-4 py-8 sm:px-6 sm:py-10">
          {/* Common Error Strings Pill Cloud */}
          <section aria-labelledby="common-errors-heading" className="mx-auto max-w-5xl">
            <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2">
              <h2
                id="common-errors-heading"
                className="text-sm font-bold tracking-tight text-zinc-950 dark:text-zinc-50"
              >
                Common error messages
              </h2>
              <Link
                href="/#error-guides"
                className="font-mono text-[11px] text-emerald-700 hover:underline dark:text-emerald-400"
              >
                All {SIDEBAR_COUNTS.fixes} error guides →
              </Link>
            </div>
            <div className="flex flex-wrap gap-2">
              {COMMON_ERRORS.map((err) => (
                <Link
                  key={err.href}
                  href={err.href}
                  className="inline-flex items-center rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 font-mono text-[11px] font-medium text-zinc-700 transition-colors hover:border-emerald-500/60 hover:bg-white hover:text-emerald-700 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-300 dark:hover:border-emerald-500/50 dark:hover:bg-[#111113] dark:hover:text-emerald-300"
                >
                  {err.label}
                </Link>
              ))}
            </div>
          </section>

          {/* Local Personal Workspace (Recent & Favorites) */}
          <WorkspaceBar />

          {/* Existing Problem & Format Filter Hub (all links remain crawlable in DOM) */}
          <div className="mx-auto max-w-5xl">
            <ProblemFormatHub problems={hubProblems} formats={hubFormats} tools={HUB_TOOLS} />
          </div>

          {/* Trust Architecture, Honest Limits & Provenance */}
          <section
            aria-labelledby="trust-architecture-heading"
            className="mx-auto max-w-5xl space-y-6"
          >
            <div>
              <h2
                id="trust-architecture-heading"
                className="text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50"
              >
                How Local Structural Repair Works
              </h2>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                Files stay in your browser while Rust and WebAssembly rebuild broken headers and indexes.
              </p>
            </div>

            <div className="space-y-4">
              <FileAnatomyDiagram />
              <WhereFileGoesDiagram />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-md border border-zinc-200 border-t-4 border-t-emerald-500 bg-white p-5 dark:border-zinc-800 dark:bg-[#111113]">
                <div className="flex items-center gap-2 text-sm font-bold text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  <h3>When to use (Repairable Structure)</h3>
                </div>
                <ul className="mt-3 list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
                  <li>Truncated files cut off mid-write or mid-transfer</li>
                  <li>
                    Missing or damaged indexes (MP4 <code className="font-mono">moov</code> atom,
                    ZIP central directory, PDF <code className="font-mono">xref</code> table)
                  </li>
                  <li>Broken headers, magic bytes, markers, and CRC checksums</li>
                  <li>Files recovered by data-recovery tools in an unreadable state</li>
                </ul>
              </div>

              <div className="rounded-md border border-zinc-200 border-t-4 border-t-amber-500 bg-white p-5 dark:border-zinc-800 dark:bg-[#111113]">
                <div className="flex items-center gap-2 text-sm font-bold text-amber-800 dark:text-amber-300">
                  <XCircle className="h-5 w-5" aria-hidden="true" />
                  <h3>Honest limits (Missing Data)</h3>
                </div>
                <ul className="mt-3 list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
                  <li>Overwritten or zeroed-out bytes (all-zero or 0-byte files)</li>
                  <li>Data never written to disk (e.g., unsaved RAM buffer during a crash)</li>
                  <li>Encrypted or DRM-protected files without decryption keys</li>
                </ul>
              </div>
            </div>

            {/* Official Domain & Open-Source Provenance Callout (directly after the comparison) */}
            <div className="flex flex-col gap-2 rounded-md border border-zinc-200 border-l-4 border-l-emerald-500 bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800 dark:bg-[#111113]">
              <div className="min-w-0">
                <h3 className="flex items-center gap-2 text-sm font-bold text-zinc-950 dark:text-zinc-50">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  Verify Official RepairAnyFile Source
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                  The only official site is{" "}
                  <strong className="font-mono text-zinc-900 dark:text-zinc-100">repairanyfile.com</strong>
                  , built from the MIT-licensed{" "}
                  <a
                    href={GITHUB_REPO_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono font-medium text-emerald-700 underline underline-offset-2 dark:text-emerald-400"
                  >
                    GitHub repo
                  </a>
                  . No upload API, no account, no payment.
                </p>
              </div>
              <Link
                href="/verify"
                className="shrink-0 font-mono text-xs font-medium text-emerald-700 hover:underline dark:text-emerald-400"
              >
                Open DevTools proof →
              </Link>
            </div>
          </section>

          {/* How It Works (3 steps) */}
          <section
            id="how-it-works"
            aria-labelledby="how-it-works-heading"
            className="mx-auto max-w-5xl"
          >
            <h2
              id="how-it-works-heading"
              className="text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50"
            >
              How Local Repair &amp; Verification Works
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-md border border-zinc-200 bg-white p-4 sm:p-5 dark:border-zinc-800 dark:bg-[#111113]">
                <div className="flex items-center gap-2.5">
                  <IconTile icon={FolderOpen} size="sm" />
                  <span className="font-mono text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    Step 1
                  </span>
                </div>
                <h3 className="mt-3 text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                  Select Single or Batch Files
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                  Files are processed sequentially in a local Web Worker. Large
                  WAV, WebP, BMP, GIF, and PDF files stream via File.slice().
                </p>
              </div>
              <div className="rounded-md border border-zinc-200 bg-white p-4 sm:p-5 dark:border-zinc-800 dark:bg-[#111113]">
                <div className="flex items-center gap-2.5">
                  <IconTile icon={Cpu} size="sm" />
                  <span className="font-mono text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    Step 2
                  </span>
                </div>
                <h3 className="mt-3 text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                  Honest Diagnostics &amp; Probe
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                  Rust/WASM repairs headers, CRCs, directories, or xref tables,
                  then verifies media decodability right in your browser.
                </p>
              </div>
              <div className="rounded-md border border-zinc-200 bg-white p-4 sm:p-5 dark:border-zinc-800 dark:bg-[#111113]">
                <div className="flex items-center gap-2.5">
                  <IconTile icon={Download} size="sm" />
                  <span className="font-mono text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    Step 3
                  </span>
                </div>
                <h3 className="mt-3 text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                  Download, Re-encode, or ZIP
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                  Download repaired files individually, export a re-encoded clean
                  image copy via Canvas, or bundle batches into a single ZIP.
                </p>
              </div>
            </div>
          </section>

          {/* Recovery Scenarios */}
          <section
            id="recovery-scenarios"
            aria-labelledby="recovery-scenarios-heading"
            className="mx-auto max-w-5xl"
          >
            <div className="mb-4">
              <h2
                id="recovery-scenarios-heading"
                className="text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50"
              >
                Recovery Scenarios
              </h2>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                Real-world data loss situations—from crashed recordings to SD card errors.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {RECOVERY_SCENARIOS.map((scenario) => (
                <Link
                  key={scenario.slug}
                  href={`/recover/${scenario.slug}`}
                  className="group flex flex-col justify-between rounded-md border border-zinc-200 bg-white p-4 transition-colors hover:border-emerald-500/60 dark:border-zinc-800 dark:bg-[#111113]"
                >
                  <div>
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase text-emerald-700 dark:text-emerald-400">
                      <LifeBuoy className="h-3.5 w-3.5" aria-hidden="true" />
                      Recovery Guide
                    </span>
                    <h3 className="mt-1.5 text-sm font-semibold leading-snug text-zinc-950 group-hover:text-emerald-700 dark:text-zinc-50 dark:group-hover:text-emerald-300">
                      {scenario.headline}
                    </h3>
                    <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                      {renderInlineCode(scenario.cardSummary)}
                    </p>
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    Read guide
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </>
  );
}
