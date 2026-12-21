import type { Metadata } from "next";
import Link from "next/link";
import {
  Archive,
  ArrowRight,
  Binary,
  Database,
  FileCode2,
  FileDiff,
  FileSearch,
  FileWarning,
  Film,
  GitCompare,
  Lock,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { JsonLd } from "@/components/JsonLd";
import { pageMetadata } from "@/lib/seo";
import { absoluteUrl, breadcrumbList } from "@/lib/structuredData";

export const metadata: Metadata = pageMetadata({
  title: "Free Browser File Diagnostic & Privacy Tools - RepairAnyFile",
  description:
    "Inspect binary headers, identify unknown file signatures, strip EXIF GPS metadata, verify SHA-256/CRC32 hashes, diff repairs, and salvage ZIP entries locally.",
  path: "/tools",
});

const TOOLS = [
  {
    href: "/inspect",
    title: "File Structure & Hex Inspector",
    description:
      "Inspect JPEG markers, PNG chunks, MP4 atoms, ZIP entries, PDF xref tables, and leading hex bytes without modifying the file.",
    icon: Binary,
    badge: "Diagnostics",
  },
  {
    href: "/tools/file-identifier",
    title: "Magic Bytes & File Type Identifier",
    description:
      "Identify unknown .bin, .tmp, or .chk files by reading binary magic signatures, fix wrong extensions, or repair them inline.",
    icon: FileSearch,
    badge: "Identification",
  },
  {
    href: "/tools/exif-privacy",
    title: "EXIF & Photo Metadata Stripper",
    description:
      "View hidden camera model, timestamps, and GPS coordinates inside JPEG, PNG, and WebP photos—and strip them losslessly in 1 click.",
    icon: ShieldCheck,
    badge: "Privacy",
  },
  {
    href: "/tools/hash-check",
    title: "SHA-256 & CRC32 Checksum Verifier",
    description:
      "Compute SHA-256, SHA-1, SHA-512, and IEEE CRC32 hashes locally and compare against an expected checksum.",
    icon: Lock,
    badge: "Integrity",
  },
  {
    href: "/tools/hex-diff",
    title: "Corrupted vs. Repaired Hex Diff",
    description:
      "See the exact header, table, and trailer bytes modified, inserted, or trimmed by the Rust/WASM repair engine.",
    icon: GitCompare,
    badge: "Developer",
  },
  {
    href: "/tools/zip-salvage",
    title: "Damaged ZIP & Office Entry Extractor",
    description:
      "Browse local PK headers inside corrupted ZIP, XLSX, DOCX, or PPTX archives and extract healthy files individually.",
    icon: Archive,
    badge: "Archives",
  },
  {
    href: "/tools/data-validator",
    title: "JSON, XML & CSV Validator & Fixer",
    description:
      "Validate, auto-repair unclosed braces/tags/quotes, pretty-print JSON, and download clean structured data locally.",
    icon: FileCode2,
    badge: "Data",
  },
  {
    href: "/tools/corruption-scanner",
    title: "Zero-Byte & Corruption Scanner",
    description:
      "Batch-scan recovered files for all-zero blocks, broken magic headers, and missing end markers with CSV export.",
    icon: FileWarning,
    badge: "Batch Scan",
  },
  {
    href: "/tools/pdf-privacy",
    title: "PDF Metadata Cleaner & Inspector",
    description:
      "Inspect PDF version, encryption, /XRef, and /ObjStm status—and blank /Info author, creator, and date fields locally.",
    icon: ShieldCheck,
    badge: "Privacy",
  },
  {
    href: "/tools/media-info",
    title: "Media Container & Atom Info",
    description:
      "Inspect MP4/MOV/M4A faststart moov placement, WAV/AVI RIFF chunks, and MP3 ID3/Xing headers on multi-GB files.",
    icon: Film,
    badge: "Media",
  },
  {
    href: "/tools/sqlite-inspector",
    title: "SQLite Header & Page Health Checker",
    description:
      "Check SQLite 3 header geometry, WAL mode, trailing partial pages, and B-tree page health with a .recover CLI command.",
    icon: Database,
    badge: "Database",
  },
  {
    href: "/tools/file-compare",
    title: "Two-File Byte & Hex Compare",
    description:
      "Compare any two files byte-by-byte with SHA-256 checksums and side-by-side hex and ASCII diffs locally.",
    icon: FileDiff,
    badge: "Diff",
  },
];

export default function ToolsHubPage() {
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      breadcrumbList([
        { name: "Home", path: "/" },
        { name: "Tools", path: "/tools" },
      ]),
      {
        "@type": "CollectionPage",
        name: "RepairAnyFile Browser Tools",
        url: absoluteUrl("/tools"),
      },
    ],
  };

  return (
    <>
      <JsonLd data={schema} />
      <Header />

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 px-4 py-8 sm:px-6 sm:py-12 focus:outline-none"
      >
        <div className="mx-auto max-w-5xl space-y-8">
          <header className="space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/60 dark:text-emerald-300">
              <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
              12 Client-Side Utilities • 0 Bytes Uploaded
            </span>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
              Browser File Diagnostic &amp; Privacy Tools
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
              Every tool below runs 100% locally in your browser using Rust/WebAssembly and WebCrypto. Inspect headers, strip EXIF GPS tags, verify checksums, and salvage damaged archives with zero server uploads.
            </p>
          </header>

          <section aria-label="Available browser tools" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {TOOLS.map((tool) => {
              const Icon = tool.icon;
              return (
                <Link
                  key={tool.href}
                  href={tool.href}
                  className="group flex flex-col justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-emerald-500/60 hover:shadow-sm dark:border-zinc-800 dark:bg-[#111113] dark:hover:border-emerald-500/50"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {tool.badge}
                      </span>
                    </div>
                    <h2 className="text-base font-bold text-slate-900 group-hover:text-emerald-700 dark:text-white dark:group-hover:text-emerald-300">
                      {tool.title}
                    </h2>
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {tool.description}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    Open tool
                    <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </Link>
              );
            })}
          </section>

          <section
            aria-labelledby="tools-how-it-works"
            className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-[#111113]"
          >
            <h2
              id="tools-how-it-works"
              className="text-xl font-bold tracking-tight text-slate-900 dark:text-white"
            >
              How These Browser Tools Work
            </h2>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Every diagnostic, privacy, and salvage utility above executes
              entirely inside your browser tab using Rust compiled to
              WebAssembly and the native WebCrypto API. Your files stay in local
              memory—there are no upload queues, no accounts, and no server-side
              retention.
            </p>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/40">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Diagnose First
                </h3>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Start with the File Identifier or Structure Inspector to
                  confirm the real container format, check magic bytes, and spot
                  truncated trailers or bad checksums before modifying anything.
                </p>
              </div>
              <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/40">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Verify &amp; Protect
                </h3>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Use SHA-256 and CRC32 checks to confirm downloads arrived
                  intact, inspect exact byte changes with Hex Diff, and strip
                  GPS or camera tags losslessly before sharing photos.
                </p>
              </div>
              <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/40">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Salvage Offline
                </h3>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Extract surviving entries from damaged ZIP, DOCX, XLSX, or
                  PPTX archives and fix broken JSON, XML, or CSV syntax—even in
                  Airplane Mode after your first visit.
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </>
  );
}
