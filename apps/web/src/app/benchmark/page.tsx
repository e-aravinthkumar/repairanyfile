import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Terminal } from "lucide-react";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { pageMetadata } from "@/lib/seo";
import { ENGINE_VERSION } from "@/config/site";
import { FORMAT_SEO_PAGES } from "@/data/formats";

export const metadata: Metadata = pageMetadata({
  title: "Open-Source Repair Benchmark - RepairAnyFile",
  description:
    "Reproducible Rust benchmark of the RepairAnyFile engine: one corruption test case per format, plus honest partial-recovery and unrecoverable cases.",
  path: "/benchmark",
});

const BENCHMARK_ROWS: {
  format: string;
  scenario: string;
  status: "Repaired" | "Partial" | "Unrecoverable";
  summary: string;
}[] = [
  { format: "JPEG", scenario: "Missing SOI, DHT & EOI", status: "Repaired", summary: "Restores SOI, injects standard baseline DHT, appends EOI" },
  { format: "PNG", scenario: "Zeroed IHDR CRC & missing IEND", status: "Repaired", summary: "Recomputes CRC32 checksums and appends IEND" },
  { format: "WebP", scenario: "Odd chunk missing RIFF padding", status: "Repaired", summary: "Inserts RIFF 0x00 pad byte and recalculates RIFF size" },
  { format: "GIF", scenario: "Corrupted header & missing 0x3B", status: "Repaired", summary: "Restores GIF89a header and appends 0x3B trailer" },
  { format: "BMP", scenario: "Corrupted BM & bfSize", status: "Repaired", summary: "Restores BM signature and recalculates bfSize" },
  { format: "TIFF", scenario: "Bad magic 42 & next-IFD EOF", status: "Repaired", summary: "Restores magic 42 and terminates out-of-bounds IFD pointer" },
  { format: "ICO", scenario: "Corrupted ICONDIR & entry size", status: "Repaired", summary: "Restores ICONDIR header and clamps entry size" },
  { format: "SVG", scenario: "Unclosed tag & NUL byte", status: "Repaired", summary: "Strips NUL bytes and closes truncated tags" },
  { format: "WAV", scenario: "Zeroed RIFF & data chunk sizes", status: "Repaired", summary: "Recalculates RIFF and audio data chunk sizes" },
  { format: "MP3", scenario: "Leading garbage before MPEG frames", status: "Repaired", summary: "Resynchronizes valid MPEG frames and trims garbage" },
  { format: "MP4", scenario: "Zeroed mdat size with moov intact", status: "Repaired", summary: "Recalculates media atom sizes" },
  { format: "MOV", scenario: "Zeroed mdat size (QuickTime)", status: "Repaired", summary: "Recalculates QuickTime atom sizes" },
  { format: "XLSX", scenario: "Missing Central Directory & EOCD", status: "Repaired", summary: "Carves local ZIP entries and rebuilds Central Directory" },
  { format: "DOCX", scenario: "Missing Central Directory & EOCD", status: "Repaired", summary: "Carves local ZIP entries and rebuilds Central Directory" },
  { format: "PPTX", scenario: "Missing Central Directory & EOCD", status: "Repaired", summary: "Carves local ZIP entries and rebuilds Central Directory" },
  { format: "PDF", scenario: "Leading garbage & missing xref", status: "Partial", summary: "Strips leading garbage and restores %%EOF; single-object minimal PDFs may stay Partial" },
  { format: "CSV", scenario: "Unclosed quote & NUL byte", status: "Repaired", summary: "Strips NUL bytes and balances unclosed quotes" },
  { format: "JSON", scenario: "Trailing comma & unclosed brace", status: "Repaired", summary: "Removes trailing commas and closes truncated brackets" },
  { format: "XML", scenario: "Unclosed tag & NUL byte", status: "Repaired", summary: "Strips NUL bytes and closes open XML tags" },
  { format: "ZIP", scenario: "Missing Central Directory & EOCD", status: "Repaired", summary: "Recovers local entries and rebuilds Central Directory" },
  { format: "JPEG", scenario: "All-zero payload (honest fail)", status: "Unrecoverable", summary: "Rejects zeroed files missing DQT/SOF/SOS headers" },
  { format: "MP4", scenario: "Missing moov atom (honest fail)", status: "Partial", summary: "Fixes mdat size, but warns that missing moov index cannot be invented" },
  { format: "AVI", scenario: "Missing idx1 index & wrong RIFF size", status: "Repaired", summary: "Rebuilds idx1 from movi chunks and recalculates RIFF/movi sizes (refuses OpenDML AVIX / >2 GB)" },
  { format: "M4A", scenario: "Zeroed mdat size with moov intact", status: "Repaired", summary: "Repairs ISOBMFF M4A/M4B container box sizes with inline audio preview" },
  { format: "EPUB", scenario: "Missing Central Directory & EOCD", status: "Repaired", summary: "Rebuilds ZIP EOCD and verifies uncompressed mimetype & META-INF/container.xml" },
  { format: "HEIC", scenario: "Trailing garbage after meta/mdat boxes", status: "Repaired", summary: "Validates ftyp/meta/iloc boxes, strips trailing bytes (Container verified)" },
  { format: "PSD", scenario: "Reserved header byte & section length overflow", status: "Repaired", summary: "Zeroes reserved bytes in 8BPS header and clamps overflowing section lengths" },
  { format: "DNG", scenario: "Bad TIFF magic 42 & IFD EOF", status: "Repaired", summary: "Restores TIFF/EP magic 42 and terminates out-of-bounds IFD0 pointer" },
  { format: "AI", scenario: "Leading garbage & missing EOF", status: "Partial", summary: "Strips garbage before %PDF- and restores %%EOF on PDF-compatible .ai containers" },
];

export default function BenchmarkPage() {
  const repairedCount = BENCHMARK_ROWS.filter((r) => r.status === "Repaired").length;
  const partialCount = BENCHMARK_ROWS.filter((r) => r.status === "Partial").length;
  const unrecoverableCount = BENCHMARK_ROWS.filter((r) => r.status === "Unrecoverable").length;
  const caseCounts = new Map<string, number>();
  for (const r of BENCHMARK_ROWS) caseCounts.set(r.format, (caseCounts.get(r.format) ?? 0) + 1);
  const testedFormatCount = caseCounts.size;
  const multiCaseFormats = [...caseCounts].filter(([, n]) => n > 1).map(([f]) => f);
  const untestedFormats = FORMAT_SEO_PAGES.filter(
    (f) => !caseCounts.has(BENCHMARK_ROWS.find((r) => r.format.toLowerCase() === f.slug)?.format ?? ""),
  ).map((f) => f.name);

  return (
    <>
      <Header />

      <main id="main-content" tabIndex={-1} className="flex-1 px-4 py-8 sm:px-6 sm:py-12 focus:outline-none">
        <article className="mx-auto max-w-4xl space-y-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to RepairAnyFile
          </Link>

          <div className="flex items-center gap-3">
            <Terminal className="h-7 w-7 shrink-0 text-emerald-600" aria-hidden="true" />
            <h1 className="text-3xl font-bold tracking-tight">
              Open-Source Repair Benchmark
            </h1>
          </div>

          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Unlike closed-source tools that claim &ldquo;100% recovery&rdquo;,
            RepairAnyFile ships a reproducible Rust benchmark harness:{" "}
            {BENCHMARK_ROWS.length} test cases covering {testedFormatCount} of the{" "}
            {FORMAT_SEO_PAGES.length} supported formats. Each tested format gets one corruption
            case{multiCaseFormats.length > 0 && (
              <>
                , and {multiCaseFormats.join(" and ")} also get a second, deliberately damaged case
                to show honest failure
              </>
            )}
            . The counts below are per test case, not per format.
            {untestedFormats.length > 0 && (
              <> {untestedFormats.join(", ")} {untestedFormats.length === 1 ? "has" : "have"} no benchmark case yet.</>
            )}
          </p>

          <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
            Last tested: December 19, 2026 • Engine: WASM v{ENGINE_VERSION}
          </p>

          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/50 dark:text-emerald-300">
              {repairedCount} Repaired
            </span>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/50 dark:text-amber-300">
              {partialCount} Partial
            </span>
            <span className="rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-300">
              {unrecoverableCount} Unrecoverable
            </span>
          </div>

          {/* Mobile stacked cards */}
          <div className="space-y-3 sm:hidden">
            {BENCHMARK_ROWS.map((row) => (
              <div
                key={`${row.format}-${row.scenario}-mobile`}
                className="rounded-2xl border border-slate-200 bg-white p-4 text-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center justify-between gap-2">
                  <Link
                    href={`/repair/${row.format.toLowerCase()}`}
                    className="font-mono text-sm font-semibold text-emerald-700 underline-offset-2 hover:underline dark:text-emerald-400"
                  >
                    {row.format}
                  </Link>
                  <span
                    className={`inline-block rounded-full px-2 py-0.5 font-semibold ${
                      row.status === "Repaired"
                        ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                        : row.status === "Partial"
                          ? "bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                          : "bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                    }`}
                  >
                    {row.status}
                  </span>
                </div>
                <p className="mt-2 font-medium text-slate-900 dark:text-slate-100">
                  {row.scenario}
                </p>
                <p className="mt-1 text-slate-600 dark:text-slate-400">
                  {row.summary}
                </p>
              </div>
            ))}
          </div>

          {/* Desktop accessible table */}
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="benchmark-table-caption"
            className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white sm:block dark:border-slate-800 dark:bg-slate-900"
          >
            <table className="w-full text-left text-xs">
              <caption id="benchmark-table-caption" className="sr-only">
                Open-source repair benchmark results: {BENCHMARK_ROWS.length} test cases across{" "}
                {testedFormatCount} formats
              </caption>
              <thead className="bg-slate-50 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Format</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Corruption Scenario</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Outcome</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Engine Behavior</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {BENCHMARK_ROWS.map((row) => (
                  <tr key={`${row.format}-${row.scenario}`}>
                    <th scope="row" className="px-4 py-2.5 font-mono font-semibold">
                      <Link
                        href={`/repair/${row.format.toLowerCase()}`}
                        className="text-emerald-700 underline-offset-2 hover:underline dark:text-emerald-400"
                      >
                        {row.format}
                      </Link>
                    </th>
                    <td className="px-4 py-2.5">{row.scenario}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 font-semibold ${
                          row.status === "Repaired"
                            ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : row.status === "Partial"
                              ? "bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                              : "bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400">
                      {row.summary}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      </main>

      <Footer />
    </>
  );
}
