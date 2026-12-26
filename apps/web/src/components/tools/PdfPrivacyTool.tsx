"use client";

import { useRef, useState } from "react";
import { Download, ShieldCheck } from "lucide-react";
import { ToolDropzone } from "@/components/tools/ToolDropzone";
import { getSafeInMemoryCapBytes } from "@/lib/repairClient";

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
  hasSignature: boolean;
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

/** Locate byte ranges inside `stream ... endstream` so binary payloads are never altered. */
function findStreamRanges(text: string): Array<[number, number]> {
  const ranges: Array<[number, number]> = [];
  const streamRe = /\bstream(?:\r\n|\n|\r)/g;
  let m: RegExpExecArray | null;
  while ((m = streamRe.exec(text)) !== null) {
    const bodyStart = m.index + m[0].length;
    const endIdx = text.indexOf("endstream", bodyStart);
    if (endIdx === -1) {
      ranges.push([bodyStart, text.length]);
      break;
    }
    ranges.push([bodyStart, endIdx]);
    streamRe.lastIndex = endIdx + 9;
  }
  return ranges;
}

function isInsideRanges(pos: number, ranges: Array<[number, number]>): boolean {
  let lo = 0;
  let hi = ranges.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const [s, e] = ranges[mid];
    if (pos < s) hi = mid - 1;
    else if (pos >= e) lo = mid + 1;
    else return true;
  }
  return false;
}

function scanBalancedLiteral(text: string, openParenIdx: number): number | null {
  let depth = 1;
  for (let i = openParenIdx + 1; i < text.length; i++) {
    const ch = text[i];
    if (ch === "\\") {
      i++; // skip escaped character
      continue;
    }
    if (ch === "(") {
      depth++;
    } else if (ch === ")") {
      depth--;
      if (depth === 0) return i;
    }
  }
  return null;
}

function inspectPdfBytes(filename: string, bytes: Uint8Array): PdfInspection {
  const text = new TextDecoder("latin1").decode(bytes);
  const headText = text.slice(0, 1024);
  const versionMatch = headText.match(/%PDF-(\d\.\d)/);
  const version = versionMatch ? versionMatch[1] : "Unknown";
  const streamRanges = findStreamRanges(text);

  const encrypted = /\/Encrypt\b/.test(text);
  const hasSignature = /\/Type\s*\/Sig\b|\/ByteRange\s*\[/.test(text);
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
    const keyRe = new RegExp(`/${key}(?=[\\s(<\\[/])\\s*([(<])`, "g");
    for (const m of text.matchAll(keyRe)) {
      if (m.index === undefined || isInsideRanges(m.index, streamRanges)) continue;
      const delim = m[1];
      const openIdx = m.index + m[0].length - 1;
      if (delim === "(") {
        const closeIdx = scanBalancedLiteral(text, openIdx);
        if (closeIdx === null) continue;
        const raw = text.slice(openIdx + 1, closeIdx);
        infoItems.push({
          key,
          kind: "literal",
          value: raw.replace(/\\([()\\])/g, "$1"),
          start: openIdx + 1,
          end: closeIdx,
        });
      } else {
        // Ensure it's a hex string `<...>` and not a dictionary `<<...>>`.
        if (text[openIdx + 1] === "<") continue;
        const closeIdx = text.indexOf(">", openIdx + 1);
        if (closeIdx === -1) continue;
        const raw = text.slice(openIdx + 1, closeIdx);
        if (!/^[0-9A-Fa-f\s]*$/.test(raw)) continue;
        infoItems.push({
          key,
          kind: "hex",
          value: raw.trim(),
          start: openIdx + 1,
          end: closeIdx,
        });
      }
    }
  }

  infoItems.sort((a, b) => a.start - b.start);

  return {
    filename,
    size: bytes.length,
    version,
    encrypted,
    hasSignature,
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
      const safeCap = Math.min(getSafeInMemoryCapBytes(), 100 * 1024 * 1024);
      if (file.size > safeCap) {
        const limitMb = Math.round(safeCap / (1024 * 1024));
        throw new Error(`Please select a PDF under ${limitMb} MB for in-browser metadata inspection.`);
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
    // Literal strings are filled with spaces (0x20); hex strings with '0' (0x30) while preserving whitespace.
    const cleaned = new Uint8Array(result.rawBytes);
    for (const item of result.infoItems) {
      const fill = item.kind === "hex" ? 0x30 : 0x20;
      for (let i = item.start; i < item.end; i++) {
        if (
          item.kind === "hex" &&
          (cleaned[i] === 0x20 || cleaned[i] === 0x09 || cleaned[i] === 0x0a || cleaned[i] === 0x0d)
        ) {
          continue;
        }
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

          {(result.hasSignature || result.hasXmp || result.hasObjStm || result.hasIncrementalSaves) && (
            <div
              role="alert"
              className="space-y-1 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200"
            >
              <p className="font-semibold">
                In-place cleaning may be incomplete or affect verification for this PDF
              </p>
              <ul className="list-disc space-y-0.5 pl-4">
                {result.hasSignature && (
                  <li>
                    <strong>Digital signature (<code className="font-mono">/Sig</code> / <code className="font-mono">/ByteRange</code>) detected</strong> — modifying <code className="font-mono">/Info</code> bytes in place will invalidate the PDF&apos;s cryptographic signature.
                  </li>
                )}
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
