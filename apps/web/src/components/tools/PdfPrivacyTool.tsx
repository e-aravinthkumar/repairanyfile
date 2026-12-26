"use client";

import { useRef, useState } from "react";
import { Download, ShieldCheck } from "lucide-react";
import { ToolDropzone } from "@/components/tools/ToolDropzone";

const INFO_KEYS = [
  "Title",
  "Author",
  "Subject",
  "Keywords",
  "Creator",
  "Producer",
  "CreationDate",
  "ModDate",
] as const;

interface PdfMetaItem {
  key: string;
  kind: "literal" | "hex";
  value: string;
  start: number; // byte offset inside '(' or '<'
  end: number;   // exclusive byte offset of ')' or '>'
}

interface PdfInspection {
  filename: string;
  size: number;
  version: string;
  encrypted: boolean;
  hasXrefTable: boolean;
  hasXrefStream: boolean;
  hasObjStm: boolean;
  hasXmp: boolean;
  hasIncrementalSaves: boolean;
  hasEof: boolean;
  pageCountEstimate: number;
  infoItems: PdfMetaItem[];
  rawBytes: Uint8Array;
}

function inspectPdfBytes(filename: string, bytes: Uint8Array): PdfInspection {
  const text = new TextDecoder("latin1").decode(bytes);
  const versionMatch = text.match(/%PDF-(\d\.\d)/);
  const version = versionMatch ? versionMatch[1] : "Unknown";
  const encrypted = /\/Encrypt\b/.test(text);
  const hasXrefTable = /\bxref\b/.test(text);
  const hasXrefStream = /\/XRef\b/.test(text);
  const hasObjStm = /\/ObjStm\b/.test(text);
  const hasXmp = /<x:xmpmeta|<\?xpacket|\/Subtype\s*\/XML\b/.test(text);
  const hasIncrementalSaves = (text.match(/%%EOF/g) ?? []).length > 1;
  const hasEof = text.slice(-1024).includes("%%EOF");
  const pageMatches = text.match(/\/Type\s*\/Page\b(?!s)/g);
  const pageCountEstimate = pageMatches ? pageMatches.length : 0;

  const infoItems: PdfMetaItem[] = [];
  for (const key of INFO_KEYS) {
    // Match every literal string occurrence across all revisions
    const literalRe = new RegExp(`/${key}\\s*\\(([^\\\\)]*(?:\\\\.[^\\\\)]*)*)\\)`, "g");
    for (const m of text.matchAll(literalRe)) {
      if (m.index === undefined) continue;
      const openIdx = text.indexOf("(", m.index);
      if (openIdx === -1) continue;
      const start = openIdx + 1;
      const end = start + m[1].length;
      infoItems.push({
        key,
        kind: "literal",
        value: m[1].replace(/\\([()\\])/g, "$1"),
        start,
        end,
      });
    }

    // Match every hex string occurrence (e.g. UTF-16BE /Author <FEFF...>)
    const hexRe = new RegExp(`/${key}\\s*<([0-9A-Fa-f\\s]*)>`, "g");
    for (const m of text.matchAll(hexRe)) {
      if (m.index === undefined) continue;
      const openIdx = text.indexOf("<", m.index);
      if (openIdx === -1) continue;
      const start = openIdx + 1;
      const end = start + m[1].length;
      infoItems.push({
        key,
        kind: "hex",
        value: m[1].trim(),
        start,
        end,
      });
    }
  }

  infoItems.sort((a, b) => a.start - b.start);

  return {
    filename,
    size: bytes.length,
    version,
    encrypted,
    hasXrefTable,
    hasXrefStream,
    hasObjStm,
    hasXmp,
    hasIncrementalSaves,
    hasEof,
    pageCountEstimate,
    infoItems,
    rawBytes: bytes,
  };
}

export function PdfPrivacyTool() {
  const [result, setResult] = useState<PdfInspection | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  const handleFile = async (file: File) => {
    const reqId = ++requestIdRef.current;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      if (file.size === 0) throw new Error("Selected file is empty.");
      if (file.size > 100 * 1024 * 1024) {
        throw new Error("Please select a PDF under 100 MB for in-browser metadata inspection.");
      }
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (reqId !== requestIdRef.current) return;
      const head = new TextDecoder("latin1").decode(bytes.slice(0, 1024));
      if (!head.includes("%PDF-")) {
        throw new Error("No %PDF- header found in the first 1 KB of this file.");
      }
      setResult(inspectPdfBytes(file.name, bytes));
    } catch (err) {
      if (reqId !== requestIdRef.current) return;
      setError(err instanceof Error ? err.message : "Could not inspect PDF.");
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  };

  const handleDownloadCleaned = () => {
    if (!result) return;
    // In-place blanking preserves exact byte length so every xref offset stays valid.
    // Literal strings are filled with spaces (0x20); hex strings with '0' (0x30) to stay valid hex.
    const cleaned = new Uint8Array(result.rawBytes);
    for (const item of result.infoItems) {
      const fill = item.kind === "hex" ? 0x30 : 0x20;
      for (let i = item.start; i < item.end; i++) {
        if (item.kind === "hex" && cleaned[i] === 0x20) continue;
        cleaned[i] = fill;
      }
    }
    const blob = new Blob([cleaned], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `clean_${result.filename}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="space-y-4">
      <ToolDropzone
        accept="application/pdf,.pdf"
        buttonLabel="Choose PDF File"
        hintText="Inspects PDF version, encryption, xref/ObjStm structure, and /Info metadata locally. Zero uploads."
        loading={loading}
        error={error}
        onFileSelected={(f) => void handleFile(f)}
      />

      {result && (
        <div className="space-y-5 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-[#111113]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {result.filename}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                PDF {result.version} • {(result.size / 1024).toFixed(1)} KB • ~{result.pageCountEstimate} page object(s)
              </p>
            </div>
            {result.infoItems.length > 0 && !result.encrypted && (
              <button
                type="button"
                onClick={handleDownloadCleaned}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download Metadata-Cleaned PDF
              </button>
            )}
          </div>

          <div className="grid gap-2 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/40">
              <div className="text-slate-500 dark:text-slate-400">Encryption</div>
              <div className="mt-0.5 font-semibold text-slate-900 dark:text-white">
                {result.encrypted ? "Encrypted" : "None"}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/40">
              <div className="text-slate-500 dark:text-slate-400">XRef Format</div>
              <div className="mt-0.5 font-semibold text-slate-900 dark:text-white">
                {result.hasXrefStream ? "PDF 1.5+ /XRef" : result.hasXrefTable ? "Classic xref" : "Missing"}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/40">
              <div className="text-slate-500 dark:text-slate-400">Object Streams</div>
              <div className="mt-0.5 font-semibold text-slate-900 dark:text-white">
                {result.hasObjStm ? "Present (/ObjStm)" : "None"}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/40">
              <div className="text-slate-500 dark:text-slate-400">%%EOF Trailer</div>
              <div className={`mt-0.5 font-semibold ${result.hasEof ? "text-emerald-700 dark:text-emerald-400" : "text-amber-700 dark:text-amber-400"}`}>
                {result.hasEof ? "Valid" : "Missing"}
              </div>
            </div>
          </div>

          {(result.hasXmp || result.hasObjStm || result.hasIncrementalSaves) && (
            <div
              role="alert"
              className="space-y-1 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200"
            >
              <p className="font-semibold">
                In-place cleaning may be incomplete for this PDF
              </p>
              <ul className="list-disc space-y-0.5 pl-4">
                {result.hasXmp && (
                  <li>
                    <strong>XMP metadata stream detected</strong> — author/creator data inside XMP XML is not stripped by in-place <code className="font-mono">/Info</code> blanking.
                  </li>
                )}
                {result.hasObjStm && (
                  <li>
                    <strong>Compressed object stream (<code className="font-mono">/ObjStm</code>) detected</strong> — metadata stored inside compressed streams cannot be blanked in place.
                  </li>
                )}
                {result.hasIncrementalSaves && (
                  <li>
                    <strong>Multiple revisions detected</strong> — every matching plaintext/hex <code className="font-mono">/Info</code> entry across all revisions will be blanked, though earlier compressed objects may remain.
                  </li>
                )}
              </ul>
              <p className="pt-1 text-[11px] opacity-90">
                For guaranteed full sanitization of XMP or compressed streams, rewrite the PDF with <code className="font-mono">qpdf</code> or <code className="font-mono">exiftool</code> on desktop.
              </p>
            </div>
          )}

          <div className="space-y-2">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
              <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              Detected /Info Metadata ({result.infoItems.length} occurrence{result.infoItems.length === 1 ? "" : "s"})
            </h3>
            {result.infoItems.length === 0 ? (
              <p className="text-xs text-slate-600 dark:text-slate-400">
                No plaintext or hex-encoded /Info fields (Author, Creator, Producer, Title, Dates) were detected.
              </p>
            ) : (
              <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200 text-xs dark:divide-slate-800 dark:border-slate-800">
                {result.infoItems.map((item) => (
                  <div key={`${item.key}-${item.start}`} className="grid grid-cols-3 gap-2 px-3 py-2">
                    <dt className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                      /{item.key}{" "}
                      <span className="font-sans text-[10px] font-normal text-slate-400">
                        ({item.kind})
                      </span>
                    </dt>
                    <dd className="col-span-2 break-all text-slate-600 dark:text-slate-400">
                      {item.value || "(empty)"}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
