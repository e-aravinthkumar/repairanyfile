import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, FileSearch } from "lucide-react";
import { FileInspector } from "@/components/FileInspector";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Inspect File Structure Free (Local WASM) - RepairAnyFile",
  description:
    "Read-only browser file structure inspector for JPEG markers, PNG chunks, WebP/WAV RIFF chunks, MP4/MOV atoms, and ZIP entries.",
  path: "/inspect",
});

export default function InspectPage() {
  return (
    <>
      <Header />

      <main id="main-content" tabIndex={-1} className="flex-1 px-4 py-12 sm:px-6 focus:outline-none">
        <div className="mx-auto max-w-4xl space-y-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to RepairAnyFile
          </Link>

          <div className="flex items-center gap-3">
            <FileSearch className="h-7 w-7 text-emerald-600" aria-hidden="true" />
            <h1 className="text-3xl font-bold tracking-tight">
              File Structure Inspector
            </h1>
          </div>

          <FileInspector />

          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              What the File Structure Inspector Checks
            </h2>
            <p>
              This read-only inspector reads up to the first 16 MB of your file
              locally inside a Web Worker using Rust compiled to WebAssembly. It
              never modifies your file on disk and never uploads a single byte.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50">
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  Images (JPEG, PNG, WebP, GIF, BMP, TIFF)
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  Verifies magic bytes, JPEG markers (SOI, APP1, DQT, DHT, SOS,
                  EOI), PNG chunk CRCs and IHDR dimensions, RIFF chunk sizes,
                  and GIF trailers.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50">
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  Audio &amp; Video (WAV, MP3, MP4, MOV, AVI)
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  Lists RIFF/WAVE and AVI chunks, checks MP4/MOV/M4A{" "}
                  <code className="font-mono text-xs">ftyp</code>,{" "}
                  <code className="font-mono text-xs">mdat</code>, and{" "}
                  <code className="font-mono text-xs">moov</code> boxes, and
                  validates MP3 frame headers.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50">
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  Documents &amp; Archives (PDF, ZIP, DOCX, XLSX)
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  Checks <code className="font-mono text-xs">%PDF-</code>{" "}
                  headers, <code className="font-mono text-xs">xref</code> and{" "}
                  <code className="font-mono text-xs">%%EOF</code> markers, ZIP
                  local headers, and Central Directory / EOCD records.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50">
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  Structured Data &amp; Databases
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  Reports SQLite 100-byte header geometry (page size and page
                  count) and diagnoses structural syntax issues in JSON, XML,
                  SVG, and CSV files.
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ready to repair? Head back to the{" "}
              <Link
                href="/#supported-formats"
                className="font-medium text-emerald-700 underline hover:text-emerald-800 dark:text-emerald-400"
              >
                supported formats list
              </Link>{" "}
              or verify offline operation on the{" "}
              <Link
                href="/verify"
                className="font-medium text-emerald-700 underline hover:text-emerald-800 dark:text-emerald-400"
              >
                0-bytes-uploaded verification page
              </Link>
              .
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </>
  );
}
