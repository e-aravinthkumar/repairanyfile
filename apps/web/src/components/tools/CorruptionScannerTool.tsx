"use client";

import { useId, useState, type DragEvent } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Download, Trash2, Upload, XCircle } from "lucide-react";

type ScanVerdict = "ok" | "warn" | "corrupt";

interface ScanRow {
  id: string;
  name: string;
  size: number;
  verdict: ScanVerdict;
  summary: string;
  zeroPercent: number;
  suggestedHref?: string;
}

const SIGNATURES: { ext: string[]; minBytes: number; match: (b: Uint8Array) => boolean; repairHref: string; label: string }[] = [
  { ext: ["jpg", "jpeg"], minBytes: 3, match: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff, repairHref: "/repair/jpeg", label: "JPEG" },
  { ext: ["png"], minBytes: 8, match: (b) => b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a, repairHref: "/repair/png", label: "PNG" },
  { ext: ["gif"], minBytes: 6, match: (b) => b.length >= 6 && b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38 && (b[4] === 0x37 || b[4] === 0x39) && b[5] === 0x61, repairHref: "/repair/gif", label: "GIF" },
  { ext: ["bmp"], minBytes: 2, match: (b) => b.length >= 2 && b[0] === 0x42 && b[1] === 0x4d, repairHref: "/repair/bmp", label: "BMP" },
  { ext: ["pdf"], minBytes: 5, match: (b) => b.length >= 5 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 && b[4] === 0x2d, repairHref: "/repair/pdf", label: "PDF" },
  { ext: ["zip", "docx", "xlsx", "pptx", "epub"], minBytes: 4, match: (b) => b.length >= 4 && b[0] === 0x50 && b[1] === 0x4b && ((b[2] === 0x03 && b[3] === 0x04) || (b[2] === 0x05 && b[3] === 0x06) || (b[2] === 0x07 && b[3] === 0x08)), repairHref: "/repair/zip", label: "ZIP/OOXML" },
  { ext: ["webp"], minBytes: 12, match: (b) => b.length >= 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50, repairHref: "/repair/webp", label: "WebP" },
  { ext: ["wav"], minBytes: 12, match: (b) => b.length >= 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x41 && b[10] === 0x56 && b[11] === 0x45, repairHref: "/repair/wav", label: "WAV" },
  { ext: ["avi"], minBytes: 12, match: (b) => b.length >= 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x41 && b[9] === 0x56 && b[10] === 0x49 && b[11] === 0x20, repairHref: "/repair/avi", label: "AVI" },
  { ext: ["mp4", "mov", "m4a", "heic"], minBytes: 8, match: (b) => b.length >= 8 && b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70, repairHref: "/repair/mp4", label: "ISOBMFF" },
  { ext: ["sqlite", "db", "sqlite3"], minBytes: 16, match: (b) => b.length >= 16 && new TextDecoder().decode(b.slice(0, 16)) === "SQLite format 3\0", repairHref: "/repair/sqlite", label: "SQLite" },
  { ext: ["tif", "tiff", "dng"], minBytes: 4, match: (b) => b.length >= 4 && ((b[0] === 0x49 && b[1] === 0x49 && b[2] === 0x2a && b[3] === 0x00) || (b[0] === 0x4d && b[1] === 0x4d && b[2] === 0x00 && b[3] === 0x2a)), repairHref: "/repair/tiff", label: "TIFF/DNG" },
  { ext: ["psd"], minBytes: 4, match: (b) => b.length >= 4 && b[0] === 0x38 && b[1] === 0x42 && b[2] === 0x50 && b[3] === 0x53, repairHref: "/repair/psd", label: "PSD" },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getExt(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot >= 0 && dot < name.length - 1 ? name.slice(dot + 1).toLowerCase() : "";
}

function csvCell(raw: string): string {
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

function hasValidEocd(tail: Uint8Array): boolean {
  if (tail.length < 22) return false;
  for (let i = tail.length - 22; i >= 0; i--) {
    if (
      tail[i] === 0x50 &&
      tail[i + 1] === 0x4b &&
      tail[i + 2] === 0x05 &&
      tail[i + 3] === 0x06
    ) {
      const commentLen = tail[i + 20] | (tail[i + 21] << 8);
      if (i + 22 + commentLen === tail.length) {
        return true;
      }
    }
  }
  return false;
}

async function scanFile(file: File): Promise<ScanRow> {
  const id = `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 7)}`;
  if (file.size === 0) {
    return {
      id,
      name: file.name,
      size: 0,
      verdict: "corrupt",
      summary: "Empty 0-byte file (no data written to disk).",
      zeroPercent: 100,
    };
  }

  const SLICE = 64 * 1024;
  const headEnd = Math.min(file.size, SLICE);
  const head = new Uint8Array(await file.slice(0, headEnd).arrayBuffer());

  // Avoid double-counting overlapping regions for small files.
  const tailStart = Math.max(headEnd, file.size - SLICE);
  const tailSlice =
    tailStart >= file.size
      ? new Uint8Array(0)
      : new Uint8Array(await file.slice(tailStart).arrayBuffer());
  const tailForChecks = tailSlice.length > 0 ? tailSlice : head;

  const midStart = Math.floor(Math.max(0, file.size - SLICE) / 2);
  const midClampedStart = Math.max(headEnd, midStart);
  const midClampedEnd = Math.min(tailStart, midStart + SLICE);
  const mid =
    midClampedEnd > midClampedStart
      ? new Uint8Array(await file.slice(midClampedStart, midClampedEnd).arrayBuffer())
      : new Uint8Array(0);

  let sampled = 0;
  let zeros = 0;
  for (const chunk of [head, mid, tailSlice]) {
    sampled += chunk.length;
    for (let i = 0; i < chunk.length; i++) {
      if (chunk[i] === 0) zeros++;
    }
  }
  const zeroPercent =
    sampled > 0
      ? zeros === sampled
        ? 100
        : Math.min(99, Math.round((zeros / sampled) * 100))
      : 0;

  if (zeros === sampled) {
    return {
      id,
      name: file.name,
      size: file.size,
      verdict: "corrupt",
      summary: "All sampled bytes are 0x00 (file was likely wiped or never flushed).",
      zeroPercent: 100,
    };
  }

  const ext = getExt(file.name);
  const expected = SIGNATURES.find((s) => s.ext.includes(ext));
  if (expected && !expected.match(head)) {
    return {
      id,
      name: file.name,
      size: file.size,
      verdict: "corrupt",
      summary: `Header does not match expected ${expected.label} magic bytes (extension .${ext}).`,
      zeroPercent,
      suggestedHref: expected.repairHref,
    };
  }

  const warnings: string[] = [];
  if (zeroPercent >= 75) {
    warnings.push(`${zeroPercent}% zero bytes in sampled slices`);
  }
  if (ext === "pdf" && !new TextDecoder().decode(tailForChecks.slice(-1024)).includes("%%EOF")) {
    warnings.push("missing trailing %%EOF marker");
  }
  if (
    (ext === "jpg" || ext === "jpeg") &&
    !(
      tailForChecks.length >= 2 &&
      tailForChecks[tailForChecks.length - 2] === 0xff &&
      tailForChecks[tailForChecks.length - 1] === 0xd9
    )
  ) {
    warnings.push("missing JPEG EOI (FF D9) end marker");
  }
  if (ext === "png" && !new TextDecoder("latin1").decode(tailForChecks.slice(-32)).includes("IEND")) {
    warnings.push("missing PNG IEND trailer");
  }
  if (["zip", "docx", "xlsx", "pptx", "epub"].includes(ext)) {
    // Valid EOCD + 65,535-byte max comment can sit up to 65,557 bytes from EOF.
    const eocdTailStart = Math.max(0, file.size - 65_557);
    const eocdBuf =
      eocdTailStart >= tailStart && tailSlice.length > 0
        ? tailSlice
        : eocdTailStart === 0
          ? head
          : new Uint8Array(await file.slice(eocdTailStart).arrayBuffer());
    if (!hasValidEocd(eocdBuf)) {
      warnings.push("missing ZIP End of Central Directory (PK\\x05\\x06) trailer");
    }
  }

  if (warnings.length > 0) {
    return {
      id,
      name: file.name,
      size: file.size,
      verdict: "warn",
      summary: warnings.join("; "),
      zeroPercent,
      suggestedHref: expected?.repairHref,
    };
  }

  return {
    id,
    name: file.name,
    size: file.size,
    verdict: "ok",
    summary: expected
      ? `Valid ${expected.label} header and clean sampled blocks.`
      : "No all-zero blocks detected in sampled slices.",
    zeroPercent,
    suggestedHref: expected?.repairHref,
  };
}

export function CorruptionScannerTool() {
  const inputId = useId();
  const [rows, setRows] = useState<ScanRow[]>([]);
  const [scanning, setScanning] = useState(false);
  const [dragging, setDragging] = useState(false);

  const handleFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (!files.length) return;
    setScanning(true);
    try {
      const results: ScanRow[] = [];
      const BATCH = 6;
      for (let i = 0; i < files.length; i += BATCH) {
        const chunk = files.slice(i, i + BATCH);
        const settled = await Promise.all(
          chunk.map(async (f): Promise<ScanRow> => {
            try {
              return await scanFile(f);
            } catch (err) {
              return {
                id: `${f.name}-${f.size}-${f.lastModified}-${Math.random().toString(36).slice(2, 7)}`,
                name: f.name,
                size: f.size,
                verdict: "corrupt",
                summary: err instanceof Error ? `Could not read file: ${err.message}` : "Could not read file.",
                zeroPercent: 0,
              };
            }
          }),
        );
        results.push(...settled);
      }
      setRows((prev) => [...results, ...prev]);
    } finally {
      setScanning(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    if (scanning) return;
    if (e.dataTransfer.files?.length) {
      void handleFiles(e.dataTransfer.files);
    }
  };

  const exportCsv = () => {
    const header = "filename,size_bytes,verdict,zero_percent,summary\n";
    const body = rows
      .map(
        (r) =>
          `${csvCell(r.name)},${r.size},${r.verdict},${r.zeroPercent},${csvCell(r.summary)}`,
      )
      .join("\n");
    const blob = new Blob([header + body], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "corruption-scan-report.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const okCount = rows.filter((r) => r.verdict === "ok").length;
  const warnCount = rows.filter((r) => r.verdict === "warn").length;
  const corruptCount = rows.filter((r) => r.verdict === "corrupt").length;

  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          if (e.currentTarget.contains(e.relatedTarget as Node)) return;
          setDragging(false);
        }}
        onDrop={handleDrop}
        className={`flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-6 text-center transition sm:p-8 ${
          dragging
            ? "border-emerald-500 bg-emerald-500/10"
            : "border-zinc-300 bg-white dark:border-zinc-700 dark:bg-[#111113]"
        }`}
      >
        <Upload className="h-7 w-7 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
        <div className="space-y-1">
          <p className="text-sm font-medium text-slate-900 dark:text-white">
            Drop multiple files to scan for zero-byte &amp; header corruption
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Reads only head/middle/tail 64 KB slices via File.slice() — fast even on large folders and 100% local.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <input
            id={inputId}
            type="file"
            multiple
            disabled={scanning}
            onChange={(e) => {
              if (e.target.files?.length) void handleFiles(e.target.files);
              e.target.value = "";
            }}
            className="peer sr-only"
          />
          <label
            htmlFor={inputId}
            className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 peer-disabled:opacity-60 peer-focus-visible:ring-2 peer-focus-visible:ring-sky-500 peer-focus-visible:ring-offset-2"
          >
            {scanning ? "Scanning locally..." : "Select Files to Scan"}
          </label>
        </div>
      </div>

      {rows.length > 0 && (
        <div className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-[#111113]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2 text-xs font-semibold">
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                OK: {okCount}
              </span>
              <span className="rounded-full bg-amber-50 px-2.5 py-1 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                Warning: {warnCount}
              </span>
              <span className="rounded-full bg-rose-50 px-2.5 py-1 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
                Corrupt: {corruptCount}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={exportCsv}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Export CSV
              </button>
              <button
                type="button"
                onClick={() => setRows([])}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-rose-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Clear
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <tr>
                  <th className="py-2 pr-3 font-semibold">Status</th>
                  <th className="py-2 pr-3 font-semibold">File</th>
                  <th className="py-2 pr-3 font-semibold">Size</th>
                  <th className="py-2 pr-3 font-semibold">Zeros</th>
                  <th className="py-2 pr-3 font-semibold">Diagnostic</th>
                  <th className="py-2 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 pr-3">
                      {r.verdict === "ok" ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-label="OK" />
                      ) : r.verdict === "warn" ? (
                        <AlertTriangle className="h-4 w-4 text-amber-500" aria-label="Warning" />
                      ) : (
                        <XCircle className="h-4 w-4 text-rose-600" aria-label="Corrupt" />
                      )}
                    </td>
                    <td className="max-w-[180px] truncate py-2.5 pr-3 font-mono text-slate-900 dark:text-slate-100" title={r.name}>
                      {r.name}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-slate-600 dark:text-slate-400">
                      {formatBytes(r.size)}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-slate-600 dark:text-slate-400">
                      {r.zeroPercent}%
                    </td>
                    <td className="py-2.5 pr-3 text-slate-700 dark:text-slate-300">
                      {r.summary}
                    </td>
                    <td className="py-2.5">
                      {r.suggestedHref ? (
                        <Link
                          href={r.suggestedHref}
                          className="font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
                        >
                          Repair
                        </Link>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
