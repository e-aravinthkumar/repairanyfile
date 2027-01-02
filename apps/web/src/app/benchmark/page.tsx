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
  status: "Repaired" | "Partial" | "Unrecoverable" | "Missed";
  summary: string;
}[] = [
  { format: "JPEG", scenario: "Missing SOI, DHT & EOI", status: "Partial", summary: "Appended missing JPEG end marker (EOI), but the scan data was cut off early so part of the image may appear grey or missing." },
  { format: "PNG", scenario: "Zeroed IHDR CRC & missing IEND", status: "Repaired", summary: "Recomputed CRC32 for 1 PNG chunk(s); Appended valid PNG IEND chunk." },
  { format: "WebP", scenario: "Odd chunk missing RIFF padding", status: "Repaired", summary: "Repaired WebP RIFF container header and chunk structure." },
  { format: "GIF", scenario: "Corrupted header & missing 0x3B", status: "Repaired", summary: "Restored GIF header signature or missing end trailer." },
  { format: "BMP", scenario: "Corrupted BM & bfSize", status: "Repaired", summary: "Repaired BMP file signature or header size fields." },
  { format: "TIFF", scenario: "Bad magic 42 & next-IFD EOF", status: "Repaired", summary: "Repaired TIFF header or Image File Directory (IFD0) pointers." },
  { format: "ICO", scenario: "Corrupted ICONDIR & entry size", status: "Repaired", summary: "Repaired ICO header or icon directory entry sizes." },
  { format: "SVG", scenario: "Unclosed tag & NUL byte", status: "Repaired", summary: "Cleaned invalid SVG characters or closed truncated tags." },
  { format: "WAV", scenario: "Zeroed RIFF & data chunk sizes", status: "Repaired", summary: "Recalculated WAV RIFF and audio data chunk sizes." },
  { format: "MP3", scenario: "Leading garbage before MPEG frames", status: "Repaired", summary: "Resynchronized 3 valid MP3 frames and removed corrupt bytes." },
  { format: "MP4", scenario: "Zeroed mdat size with moov intact", status: "Repaired", summary: "Repaired MP4/MOV container atom sizes." },
  { format: "MOV", scenario: "Zeroed mdat size (QuickTime)", status: "Repaired", summary: "Repaired MP4/MOV container atom sizes." },
  { format: "XLSX", scenario: "Missing Central Directory & EOCD", status: "Repaired", summary: "Recovered 3 file entries and rebuilt the archive directory." },
  { format: "DOCX", scenario: "Missing Central Directory & EOCD", status: "Repaired", summary: "Recovered 3 file entries and rebuilt the archive directory." },
  { format: "PPTX", scenario: "Missing Central Directory & EOCD", status: "Repaired", summary: "Recovered 3 file entries and rebuilt the archive directory." },
  { format: "PDF", scenario: "Missing xref & leading garbage", status: "Partial", summary: "Restored PDF markers, but the cross-reference index table could not be rebuilt." },
  { format: "CSV", scenario: "Unclosed quote & NUL byte", status: "Repaired", summary: "Removed NUL bytes; Auto-closed 1 unclosed quote(s)." },
  { format: "JSON", scenario: "Trailing comma & unclosed brace", status: "Repaired", summary: "Cleaned JSON formatting, removed trailing commas, or closed truncated brackets." },
  { format: "XML", scenario: "Unclosed tag & NUL byte", status: "Repaired", summary: "Cleaned invalid XML characters or closed truncated tags." },
  { format: "ZIP", scenario: "Missing Central Directory & EOCD", status: "Repaired", summary: "Recovered 1 file entry and rebuilt the archive directory." },
  { format: "JPEG", scenario: "All-zero payload (honest fail)", status: "Unrecoverable", summary: "Critical JPEG structural headers are missing; container repair cannot make this image decodable." },
  { format: "MP4", scenario: "Missing moov atom (honest fail)", status: "Partial", summary: "Repaired media atom sizes, but the moov index atom is missing." },
  { format: "AVI", scenario: "Missing idx1 index & wrong RIFF size", status: "Repaired", summary: "Repaired AVI container (2 fixes; 1 indexed chunks)." },
  { format: "M4A", scenario: "Zeroed mdat size with moov intact", status: "Repaired", summary: "Repaired M4A container atom sizes." },
  { format: "EPUB", scenario: "Missing Central Directory & EOCD", status: "Repaired", summary: "Recovered 2 file entries and rebuilt the archive directory." },
  { format: "HEIC", scenario: "Trailing garbage after meta/mdat boxes", status: "Repaired", summary: "Repaired HEIC container (1 fix). Container verified—download to open in Apple Photos or the Windows HEIF extension." },
  { format: "PSD", scenario: "Reserved header byte & section length overflow", status: "Repaired", summary: "Repaired PSD container (2 fixes; 16×16). Download to open in Photoshop, Photopea, or GIMP." },
  { format: "DNG", scenario: "Bad TIFF magic 42 & IFD EOF", status: "Repaired", summary: "Repaired TIFF header or Image File Directory (IFD0) pointers." },
  { format: "AI", scenario: "Leading garbage & missing EOF", status: "Partial", summary: "Restored PDF markers, but the cross-reference index table could not be rebuilt." },
  { format: "WebP", scenario: "Encrypted or random data, no RIFF header (real report #21)", status: "Unrecoverable", summary: "No RIFF/WEBP signature found. This file does not look like a WebP image." },
  { format: "MP3", scenario: "Fake ID3 header followed by Base64 text (real report #22)", status: "Unrecoverable", summary: "No valid MP3 audio frames were found in this file." },
  { format: "PDF", scenario: "One byte missing after header (real file, OPF format-corpus)", status: "Repaired", summary: "Rebuilt the PDF cross-reference index and restored the trailer." },
  { format: "PDF", scenario: "macOS AppleDouble stub saved as .pdf (real file, OPF format-corpus)", status: "Unrecoverable", summary: "No PDF header or indirect objects were found in this file." },
  { format: "XML", scenario: "Stray second BOM before root element (real file, OPF format-corpus)", status: "Missed", summary: "Reported the file as already valid, but XML parsers reject it. Detection gap, not yet fixed." },
];

export default function BenchmarkPage() {
  const repairedCount = BENCHMARK_ROWS.filter((r) => r.status === "Repaired").length;
  const partialCount = BENCHMARK_ROWS.filter((r) => r.status === "Partial").length;
  const unrecoverableCount = BENCHMARK_ROWS.filter((r) => r.status === "Unrecoverable").length;
  const missedCount = BENCHMARK_ROWS.filter((r) => r.status === "Missed").length;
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
            className="inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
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

          <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
            Unlike closed-source tools that claim &ldquo;100% recovery&rdquo;,
            RepairAnyFile ships a reproducible Rust benchmark harness:{" "}
            {BENCHMARK_ROWS.length} test cases covering {testedFormatCount} of the{" "}
            {FORMAT_SEO_PAGES.length} supported formats. Each tested format gets one corruption
            case{multiCaseFormats.length > 0 && (
              <>
                , and {multiCaseFormats.join(", ")} also get a second, deliberately damaged case
                to show honest failure
              </>
            )}
            . Two cases come from real files users reported, three are real damaged files from the
            Open Preservation Foundation&rsquo;s CC0 format-corpus, and every other case is a
            synthetic corruption. &ldquo;Missed&rdquo; means the engine called a broken file healthy. The counts below are per test case, not per format.
            {untestedFormats.length > 0 && (
              <> {untestedFormats.join(", ")} {untestedFormats.length === 1 ? "has" : "have"} no benchmark case yet.</>
            )}
          </p>

          <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
            Last tested: January 1, 2027 • Engine: WASM v{ENGINE_VERSION}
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
            {missedCount > 0 && (
              <span className="rounded-full border border-zinc-300 bg-zinc-100 px-3 py-1 text-zinc-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                {missedCount} Missed
              </span>
            )}
          </div>

          {/* Mobile stacked cards */}
          <div className="space-y-3 sm:hidden">
            {BENCHMARK_ROWS.map((row) => (
              <div
                key={`${row.format}-${row.scenario}-mobile`}
                className="rounded-md border border-zinc-200 bg-white p-4 text-xs dark:border-zinc-800 dark:bg-[#111113]"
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
                          : row.status === "Unrecoverable"
                            ? "bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                            : "bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200"
                    }`}
                  >
                    {row.status}
                  </span>
                </div>
                <p className="mt-2 font-medium text-zinc-900 dark:text-zinc-100">
                  {row.scenario}
                </p>
                <p className="mt-1 text-zinc-600 dark:text-zinc-400">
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
            className="hidden overflow-x-auto rounded-md border border-zinc-200 bg-white sm:block dark:border-zinc-800 dark:bg-[#111113]"
          >
            <table className="w-full text-left text-xs">
              <caption id="benchmark-table-caption" className="sr-only">
                Open-source repair benchmark results: {BENCHMARK_ROWS.length} test cases across{" "}
                {testedFormatCount} formats
              </caption>
              <thead className="bg-zinc-50 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Format</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Corruption Scenario</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Outcome</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Engine Behavior</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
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
                              : row.status === "Unrecoverable"
                                ? "bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                                : "bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200"
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-zinc-600 dark:text-zinc-400">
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
