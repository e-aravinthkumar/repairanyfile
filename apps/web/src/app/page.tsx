import Link from "next/link";
import {
  Archive,
  ArrowRight,
  FileAudio,
  FileImage,
  FileSpreadsheet,
  Heart,
  Lock,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { RepairDropzone } from "@/components/RepairDropzone";
import {
  FIX_ISSUE_PAGES,
  FORMAT_SEO_PAGES,
  type FormatCategory,
} from "@/data/formats";

const CATEGORY_CARDS: {
  category: FormatCategory;
  title: string;
  description: string;
  icon: typeof FileImage;
}[] = [
  {
    category: "image",
    title: "Images",
    description:
      "JPEG markers & scan stuffing, PNG CRCs & IDAT checks, WebP RIFF, GIF trailers, and BMP headers.",
    icon: FileImage,
  },
  {
    category: "audio",
    title: "Audio",
    description:
      "WAV RIFF/data sizing with block alignment & streaming, plus MP3 consecutive-frame resync.",
    icon: FileAudio,
  },
  {
    category: "document",
    title: "Documents & Sheets",
    description:
      "PDF xref table rebuilding, XLSX/DOCX/PPTX OOXML carving, and CSV UTF-8/quote cleanup.",
    icon: FileSpreadsheet,
  },
  {
    category: "archive",
    title: "Archives",
    description:
      "ZIP Local File Header carving, bit-3 Data Descriptors, and Central Directory reconstruction.",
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

      <header className="border-b border-slate-200 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <BrandLogo className="h-8 w-8" />
            <span className="text-lg font-bold tracking-tight">RepairAnyFile</span>
          </div>
          <nav
            aria-label="Primary"
            className="flex items-center gap-5 text-sm font-medium text-slate-600 dark:text-slate-300"
          >
            <a
              href="#supported-formats"
              className="hidden sm:inline hover:text-slate-900 dark:hover:text-white"
            >
              Formats
            </a>
            <a
              href="#how-it-works"
              className="hidden sm:inline hover:text-slate-900 dark:hover:text-white"
            >
              How It Works
            </a>
            <a
              href="#error-guides"
              className="hidden sm:inline hover:text-slate-900 dark:hover:text-white"
            >
              Error Guides
            </a>
            <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
              <Lock className="h-4 w-4" aria-hidden="true" />
              100% Local WASM
            </span>
          </nav>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1 px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-3xl text-center mb-10">
          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">
            Repair Corrupted Files Without Uploading Them
          </h1>
          <p className="mt-4 text-base text-slate-600 dark:text-slate-400 sm:text-lg">
            Free, open-source file recovery powered by Rust and WebAssembly. Your
            photos, audio recordings, PDFs, and Office documents never leave your
            device.
          </p>
        </div>

        <RepairDropzone />

        <section
          id="supported-formats"
          aria-labelledby="supported-formats-heading"
          className="mx-auto mt-16 max-w-5xl"
        >
          <div className="text-center mb-8">
            <h2
              id="supported-formats-heading"
              className="text-2xl font-bold tracking-tight"
            >
              Choose a Dedicated Format Repair Tool
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Select any format below for tailored diagnostics, common error symptoms,
              and recovery limits.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CATEGORY_CARDS.map((card) => {
              const Icon = card.icon;
              const items = FORMAT_SEO_PAGES.filter(
                (f) => f.category === card.category,
              );
              return (
                <div
                  key={card.category}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <Icon
                      className="h-6 w-6 text-emerald-600 mb-3"
                      aria-hidden="true"
                    />
                    <h3 className="font-semibold">{card.title}</h3>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                      {card.description}
                    </p>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {items.map((item) => (
                      <Link
                        key={item.slug}
                        href={`/repair/${item.slug}`}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-emerald-500 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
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
          className="mx-auto mt-16 max-w-5xl"
        >
          <h2
            id="how-it-works-heading"
            className="text-center text-2xl font-bold tracking-tight"
          >
            How Local Repair &amp; Verification Works
          </h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
                1
              </span>
              <h3 className="mt-3 font-semibold">Drop Single or Batch Files</h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Files are processed sequentially in a local Web Worker. Large
                WAV, WebP, BMP, GIF, and PDF files stream via File.slice().
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
                2
              </span>
              <h3 className="mt-3 font-semibold">Honest Diagnostics &amp; Probe</h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Rust/WASM repairs headers, CRCs, directories, or xref tables,
                then verifies media decodability right in your browser.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
                3
              </span>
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
          className="mx-auto mt-16 max-w-5xl"
        >
          <div className="text-center mb-6">
            <h2
              id="error-guides-heading"
              className="text-2xl font-bold tracking-tight"
            >
              Common File Error Guides
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Troubleshooting specific error messages? Jump directly to a fix guide.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {FIX_ISSUE_PAGES.map((issue) => (
              <Link
                key={issue.slug}
                href={`/fix/${issue.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 hover:border-emerald-500 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <span className="font-mono text-xs uppercase text-emerald-700 dark:text-emerald-400">
                    {issue.formatSlug}
                  </span>
                  <h3 className="mt-1 text-sm font-semibold group-hover:text-emerald-700 dark:group-hover:text-emerald-300">
                    {issue.headline}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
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

      <footer className="border-t border-slate-200 py-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <p className="inline-flex items-center gap-1.5">
          Open source &amp; free forever • Powered by voluntary contributions
          <Heart className="h-4 w-4 text-rose-500" aria-hidden="true" />
        </p>
      </footer>
    </>
  );
}
