import type { Metadata } from "next";
import Link from "next/link";
import {
  Archive,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Download,
  FileText,
  Film,
  Image as ImageIcon,
  LifeBuoy,
  ShieldCheck,
  UploadCloud,
  XCircle,
} from "lucide-react";
import { Footer } from "@/components/Footer";
import { GitHubIcon } from "@/components/GitHubIcon";
import { Header } from "@/components/Header";
import { JsonLd } from "@/components/JsonLd";
import { ProblemFormatHub } from "@/components/ProblemFormatHub";
import { RepairDropzone } from "@/components/RepairDropzone";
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

export const metadata: Metadata = pageMetadata({
  title: "Repair Corrupted Files Free & Unlimited (No Upload) - RepairAnyFile",
  description: HOME_META_DESCRIPTION,
  path: "/",
});

const QUICK_ACTIONS = [
  { label: "JPEG Repair", href: "/repair/jpeg", dot: "bg-emerald-500" },
  { label: "BMP Repair", href: "/repair/bmp", dot: "bg-emerald-500" },
  { label: "TIFF Repair", href: "/repair/tiff", dot: "bg-emerald-500" },
  { label: "PNG Repair", href: "/repair/png", dot: "bg-emerald-500" },
  { label: "HEIC Repair", href: "/repair/heic", dot: "bg-emerald-500" },
  { label: "MP4 Repair", href: "/repair/mp4", dot: "bg-blue-500" },
  { label: "WAV Repair", href: "/repair/wav", dot: "bg-blue-500" },
  { label: "MP3 Repair", href: "/repair/mp3", dot: "bg-blue-500" },
  { label: "DOCX Repair", href: "/repair/docx", dot: "bg-amber-500" },
  { label: "XLSX Repair", href: "/repair/xlsx", dot: "bg-amber-500" },
  { label: "PDF Repair", href: "/repair/pdf", dot: "bg-amber-500" },
  { label: "ZIP Repair", href: "/repair/zip", dot: "bg-zinc-400" },
  { label: "File Identifier", href: "/tools/file-identifier", dot: "bg-zinc-400" },
  { label: "ZIP Salvage", href: "/tools/zip-salvage", dot: "bg-zinc-400" },
] as const;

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

const CATEGORY_CARDS = [
  {
    id: "photos",
    label: "Images",
    count: SIDEBAR_COUNTS.images,
    icon: ImageIcon,
    accent: "border-t-emerald-500",
    tile: "bg-emerald-500/15 text-emerald-700 border-emerald-500/30 dark:text-emerald-400",
    description: "JPEG, PNG, WebP, GIF, BMP, TIFF, ICO, SVG, HEIC, PSD & DNG headers.",
    href: "/#cat-photos",
  },
  {
    id: "video-audio",
    label: "Video & Audio",
    count: SIDEBAR_COUNTS.videoAudio,
    icon: Film,
    accent: "border-t-blue-500",
    tile: "bg-blue-500/15 text-blue-700 border-blue-500/30 dark:text-blue-400",
    description: "MP4, MOV, AVI, M4A, WAV & MP3 container, moov, idx1 & frame repair.",
    href: "/#cat-video-audio",
  },
  {
    id: "docs-sheets",
    label: "Docs & Sheets",
    count: SIDEBAR_COUNTS.docsSheets,
    icon: FileText,
    accent: "border-t-amber-500",
    tile: "bg-amber-500/15 text-amber-700 border-amber-500/30 dark:text-amber-400",
    description: "PDF, DOCX, XLSX, PPTX, EPUB, AI & CSV structural recovery.",
    href: "/#cat-docs-sheets",
  },
  {
    id: "archives",
    label: "Archives & Data",
    count: SIDEBAR_COUNTS.archivesData,
    icon: Archive,
    accent: "border-t-zinc-500",
    tile: "bg-zinc-500/15 text-zinc-700 border-zinc-400/40 dark:text-zinc-300",
    description: "ZIP, JSON, XML & SQLite directory, bracket, and header repair.",
    href: "/#cat-archives",
  },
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
        {/* 2-Column Workbench Hero */}
        <section className="border-b border-zinc-200 bg-dot-grid px-4 py-8 sm:px-6 lg:py-10 dark:border-zinc-800">
          <div className="mx-auto grid max-w-5xl items-center gap-8 lg:grid-cols-[1.02fr_1fr]">
            <div className="text-left">
              <div className="mb-3 inline-flex flex-wrap items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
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

              <h1 className="text-3xl font-bold leading-[1.12] tracking-tight text-zinc-950 sm:text-4xl lg:text-[2.65rem] dark:text-zinc-50">
                Repair Corrupted Files{" "}
                <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                  Without Uploading
                </span>{" "}
                Them
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-600 sm:text-base dark:text-zinc-400">
                Client-side file recovery powered by Rust and WebAssembly. Your
                photos, audio, video, PDFs, and Office files are repaired directly
                in browser memory—nothing leaves your device.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <Link
                  href="/#supported-formats"
                  className="inline-flex items-center gap-1.5 rounded-md border border-emerald-800 bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-[2px_2px_0_0_#064e3b] transition-all hover:bg-emerald-700 active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
                >
                  Browse {FORMAT_SEO_PAGES.length} formats
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/verify"
                  className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-3.5 py-2 text-sm font-medium text-zinc-800 transition-all hover:border-zinc-900 hover:text-zinc-950 hover:shadow-[2px_2px_0_0_#18181b] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none dark:border-zinc-700 dark:bg-[#111113] dark:text-zinc-200 dark:hover:border-zinc-500 dark:hover:text-zinc-50 dark:hover:shadow-[2px_2px_0_0_#27272a]"
                >
                  Verify 0 uploads
                </Link>
                <a
                  href={GITHUB_REPO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-2 py-2 text-xs font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50"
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
          {/* Quick Actions Pill Cloud */}
          <section aria-labelledby="quick-actions-heading" className="mx-auto max-w-5xl">
            <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2">
              <h2
                id="quick-actions-heading"
                className="text-sm font-bold tracking-tight text-zinc-950 dark:text-zinc-50"
              >
                Quick actions
              </h2>
              <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                100% Free · Instant Launch · Zero Uploads
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {QUICK_ACTIONS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="inline-flex items-center gap-2 rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 transition-all hover:-translate-x-[1px] hover:-translate-y-[1px] hover:border-zinc-900 hover:shadow-[2px_2px_0_0_#18181b] active:translate-x-0 active:translate-y-0 active:shadow-none dark:border-zinc-700 dark:bg-[#111113] dark:text-zinc-200 dark:hover:border-zinc-500 dark:hover:shadow-[2px_2px_0_0_#27272a]"
                >
                  <span className={`h-2 w-2 rounded-[2px] ${item.dot}`} aria-hidden="true" />
                  {item.label}
                </Link>
              ))}
            </div>
          </section>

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

          {/* Category Hub Cards */}
          <section aria-labelledby="categories-heading" className="mx-auto max-w-5xl">
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
              <h2
                id="categories-heading"
                className="text-lg font-bold tracking-tight text-zinc-950 dark:text-zinc-50"
              >
                Browse by file category
              </h2>
              <Link
                href="/#supported-formats"
                className="text-xs font-medium text-emerald-700 hover:underline dark:text-emerald-400"
              >
                Jump to all {FORMAT_SEO_PAGES.length} formats →
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {CATEGORY_CARDS.map((cat) => {
                const Icon = cat.icon;
                return (
                  <Link
                    key={cat.id}
                    href={cat.href}
                    className={`group flex flex-col justify-between rounded-md border border-zinc-300 border-t-4 ${cat.accent} bg-white p-4 transition-all hover:-translate-x-[1px] hover:-translate-y-[1px] hover:border-zinc-900 hover:shadow-[3px_3px_0_0_#18181b] active:translate-x-0 active:translate-y-0 active:shadow-none dark:border-zinc-700 dark:bg-[#111113] dark:hover:border-zinc-500 dark:hover:shadow-[3px_3px_0_0_#27272a]`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`inline-flex h-8 w-8 items-center justify-center rounded border ${cat.tile}`}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="font-mono text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                          {cat.count}
                        </span>
                      </div>
                      <h3 className="mt-3 text-sm font-bold text-zinc-950 dark:text-zinc-50">
                        {cat.label}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                        {cat.description}
                      </p>
                    </div>
                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      Explore hub
                      <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Existing Problem & Format Filter Hub (all links remain crawlable in DOM) */}
          <div className="mx-auto max-w-5xl">
            <ProblemFormatHub problems={hubProblems} formats={hubFormats} />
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
              <div className="rounded-xl border border-zinc-200 border-t-4 border-t-emerald-500 bg-white p-5 dark:border-zinc-800 dark:bg-[#111113]">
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

              <div className="rounded-xl border border-zinc-200 border-t-4 border-t-amber-500 bg-white p-5 dark:border-zinc-800 dark:bg-[#111113]">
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

            {/* Official Domain & Open-Source Provenance Card */}
            <div className="rounded-xl border border-zinc-200 border-l-4 border-l-emerald-500 bg-white p-5 dark:border-zinc-800 dark:bg-[#111113]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-sm font-bold text-zinc-950 dark:text-zinc-50">
                  <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  Verify Official RepairAnyFile Source
                </h3>
                <Link
                  href="/verify"
                  className="font-mono text-xs font-medium text-emerald-700 hover:underline dark:text-emerald-400"
                >
                  Open DevTools proof →
                </Link>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                The only official site is{" "}
                <strong className="font-mono text-zinc-900 dark:text-zinc-100">
                  repairanyfile.com
                </strong>
                , backed by the MIT-licensed repository at{" "}
                <a
                  href={GITHUB_REPO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono font-medium text-emerald-700 underline underline-offset-2 dark:text-emerald-400"
                >
                  github.com/e-aravinthkumar/repairanyfile
                </a>
                . RepairAnyFile has no upload API, requires no account or payment to repair files, and is unaffiliated with any third-party download wrapper of a similar name.
              </p>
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
              <div className="rounded-xl border border-zinc-200 bg-white p-4 sm:p-5 dark:border-zinc-800 dark:bg-[#111113]">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                    <UploadCloud className="h-4 w-4" aria-hidden="true" />
                  </span>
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
              <div className="rounded-xl border border-zinc-200 bg-white p-4 sm:p-5 dark:border-zinc-800 dark:bg-[#111113]">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                    <Cpu className="h-4 w-4" aria-hidden="true" />
                  </span>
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
              <div className="rounded-xl border border-zinc-200 bg-white p-4 sm:p-5 dark:border-zinc-800 dark:bg-[#111113]">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                    <Download className="h-4 w-4" aria-hidden="true" />
                  </span>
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
                  className="group flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-4 transition-colors hover:border-emerald-500/60 dark:border-zinc-800 dark:bg-[#111113]"
                >
                  <div>
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase text-emerald-700 dark:text-emerald-400">
                      <LifeBuoy className="h-3.5 w-3.5" aria-hidden="true" />
                      Recovery Guide
                    </span>
                    <h3 className="mt-1.5 text-sm font-semibold leading-snug text-zinc-950 group-hover:text-emerald-700 dark:text-zinc-50 dark:group-hover:text-emerald-300">
                      {scenario.headline}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs text-zinc-600 dark:text-zinc-400">
                      {scenario.situation}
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
