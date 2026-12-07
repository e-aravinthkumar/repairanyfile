import Link from "next/link";
import {
  Archive,
  ArrowRight,
  Cpu,
  Download,
  FileAudio,
  FileImage,
  FileSpreadsheet,
  FileWarning,
  ShieldCheck,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { RepairDropzone } from "@/components/RepairDropzone";
import { FIX_ISSUE_PAGES } from "@/data/fixGuides";
import { FORMAT_SEO_PAGES } from "@/data/formats";

const CATEGORY_CARDS: {
  id: string;
  title: string;
  description: string;
  slugs: string[];
  icon: typeof FileImage;
}[] = [
  {
    id: "images",
    title: "Images",
    description:
      "JPEG markers & scan stuffing, PNG CRCs & IDAT checks, WebP RIFF, GIF trailers, BMP headers, and SVG tags.",
    slugs: ["jpeg", "png", "webp", "gif", "bmp", "tiff", "ico", "svg"],
    icon: FileImage,
  },
  {
    id: "audio-video",
    title: "Audio & Video",
    description:
      "WAV RIFF/data sizing with block alignment, MP3 consecutive-frame resync, and MP4/MOV atom repair.",
    slugs: ["wav", "mp3", "mp4", "mov"],
    icon: FileAudio,
  },
  {
    id: "data-sheets",
    title: "Data & Sheets",
    description:
      "XLSX OOXML carving, CSV UTF-8 & quote balancing, JSON trailing commas/braces, and XML tag closure.",
    slugs: ["xlsx", "csv", "json", "xml"],
    icon: FileSpreadsheet,
  },
  {
    id: "docs-archives",
    title: "Docs & Archives",
    description:
      "PDF xref table rebuilding, DOCX/PPTX OOXML recovery, and ZIP bit-3 Data Descriptors.",
    slugs: ["pdf", "docx", "pptx", "zip"],
    icon: Archive,
  },
];

export default function HomePage() {
  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-emerald-600 focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to main content
      </a>

      <Header />

      <main id="main-content" tabIndex={-1} className="flex-1 px-4 py-5 sm:px-6 sm:py-12">
        <div className="mx-auto mb-6 max-w-3xl text-center sm:mb-8">
          <div className="mb-3 inline-flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300">
            <span className="inline-flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {FORMAT_SEO_PAGES.length} Formats
            </span>
            <span aria-hidden="true" className="text-emerald-400">•</span>
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              0 Bytes Uploaded
            </span>
            <span aria-hidden="true" className="hidden sm:inline text-emerald-400">•</span>
            <span className="hidden sm:inline">Free &amp; Open Source</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-5xl">
            Repair Corrupted Files Without Uploading Them
          </h1>
          <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-400 sm:mt-3 sm:text-lg">
            Client-side file recovery powered by Rust and WebAssembly. Your
            photos, audio, PDFs, and Office files never leave your device.
          </p>
        </div>

        <RepairDropzone />

        <section
          id="supported-formats"
          aria-labelledby="supported-formats-heading"
          className="deferred-section mx-auto mt-16 max-w-5xl"
        >
          <div className="mb-8 text-center">
            <h2
              id="supported-formats-heading"
              className="text-2xl font-bold tracking-tight"
            >
              Choose a Dedicated Format Repair Tool
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Select any format below for tailored diagnostics, common error
              symptoms, and recovery limits.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CATEGORY_CARDS.map((card) => {
              const Icon = card.icon;
              const items = card.slugs
                .map((slug) => FORMAT_SEO_PAGES.find((f) => f.slug === slug))
                .filter((f): f is NonNullable<typeof f> => f !== undefined);
              return (
                <div
                  key={card.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
                >
                  <div>
                    <Icon
                      className="mb-3 h-6 w-6 text-emerald-600"
                      aria-hidden="true"
                    />
                    <h3 className="font-semibold">{card.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {card.description}
                    </p>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {items.map((item) => (
                      <Link
                        key={item.slug}
                        href={`/repair/${item.slug}`}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-emerald-500 hover:bg-emerald-50/60 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-emerald-500"
                      >
                        {item.name}
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section
          id="how-it-works"
          aria-labelledby="how-it-works-heading"
          className="deferred-section mx-auto mt-16 max-w-5xl"
        >
          <h2
            id="how-it-works-heading"
            className="text-center text-2xl font-bold tracking-tight"
          >
            How Local Repair &amp; Verification Works
          </h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
                  <UploadCloud className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  Step 1
                </span>
              </div>
              <h3 className="mt-3 font-semibold">Select Single or Batch Files</h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Files are processed sequentially in a local Web Worker. Large
                WAV, WebP, BMP, GIF, and PDF files stream via File.slice().
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
                  <Cpu className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  Step 2
                </span>
              </div>
              <h3 className="mt-3 font-semibold">Honest Diagnostics &amp; Probe</h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Rust/WASM repairs headers, CRCs, directories, or xref tables,
                then verifies media decodability right in your browser.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
                  <Download className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  Step 3
                </span>
              </div>
              <h3 className="mt-3 font-semibold">Download, Re-encode, or ZIP</h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Download repaired files individually, export a re-encoded clean
                image copy via Canvas, or bundle batches into a single ZIP.
              </p>
            </div>
          </div>
        </section>

        <section
          id="error-guides"
          aria-labelledby="error-guides-heading"
          className="deferred-section mx-auto mt-16 max-w-5xl"
        >
          <div className="mb-6 text-center">
            <h2
              id="error-guides-heading"
              className="text-2xl font-bold tracking-tight"
            >
              Common File Error Guides
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Troubleshooting specific error messages? Jump directly to a fix
              guide.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {FIX_ISSUE_PAGES.map((issue) => (
              <Link
                key={issue.slug}
                href={`/fix/${issue.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-emerald-500 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs uppercase text-emerald-700 dark:text-emerald-400">
                    <FileWarning className="h-3.5 w-3.5" aria-hidden="true" />
                    {issue.formatSlug}
                  </span>
                  <h3 className="mt-1 text-sm font-semibold group-hover:text-emerald-700 dark:group-hover:text-emerald-300">
                    {issue.headline}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
                    {issue.symptom}
                  </p>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  Open guide
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
