"use client";

import { useId, useState } from "react";
import { CheckCircle2, GitCompare, Upload } from "lucide-react";

interface DiffRow {
  offset: number;
  hexA: string;
  hexB: string;
  asciiA: string;
  asciiB: string;
}

interface CompareResult {
  nameA: string;
  nameB: string;
  sizeA: number;
  sizeB: number;
  shaA: string;
  shaB: string;
  identical: boolean;
  comparedBytes: number;
  diffBytes: number;
  truncated: boolean;
  rows: DiffRow[];
}

function toHex(b: number | undefined): string {
  return b === undefined ? "--" : b.toString(16).padStart(2, "0").toUpperCase();
}

function toAscii(b: number | undefined): string {
  if (b === undefined) return " ";
  return b >= 32 && b <= 126 ? String.fromCharCode(b) : ".";
}

async function sha256Hex(buffer: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(digest))
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
}

export function FileCompareTool() {
  const idA = useId();
  const idB = useId();
  const [fileA, setFileA] = useState<File | null>(null);
  const [fileB, setFileB] = useState<File | null>(null);
  const [result, setResult] = useState<CompareResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runCompare = async () => {
    if (!fileA || !fileB) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const LIMIT = 50 * 1024 * 1024;
      if (fileA.size > LIMIT || fileB.size > LIMIT) {
        throw new Error("Please select files under 50 MB each for byte-by-byte diffing.");
      }
      const [bufA, bufB] = await Promise.all([fileA.arrayBuffer(), fileB.arrayBuffer()]);
      const [shaA, shaB] = await Promise.all([sha256Hex(bufA), sha256Hex(bufB)]);
      const a = new Uint8Array(bufA);
      const b = new Uint8Array(bufB);
      const maxLen = Math.max(a.length, b.length);
      let diffBytes = 0;
      const rows: DiffRow[] = [];
      let truncated = false;

      for (let off = 0; off < maxLen; off += 16) {
        let rowDiff = false;
        for (let i = 0; i < 16 && off + i < maxLen; i++) {
          if (a[off + i] !== b[off + i]) {
            diffBytes++;
            rowDiff = true;
          }
        }
        if (rowDiff) {
          if (rows.length < 64) {
            const hexA: string[] = [];
            const hexB: string[] = [];
            let asciiA = "";
            let asciiB = "";
            for (let i = 0; i < 16 && off + i < maxLen; i++) {
              hexA.push(toHex(a[off + i]));
              hexB.push(toHex(b[off + i]));
              asciiA += toAscii(a[off + i]);
              asciiB += toAscii(b[off + i]);
            }
            rows.push({
              offset: off,
              hexA: hexA.join(" "),
              hexB: hexB.join(" "),
              asciiA,
              asciiB,
            });
          } else {
            truncated = true;
          }
        }
      }

      setResult({
        nameA: fileA.name,
        nameB: fileB.name,
        sizeA: a.length,
        sizeB: b.length,
        shaA,
        shaB,
        identical: shaA === shaB && a.length === b.length,
        comparedBytes: maxLen,
        diffBytes,
        truncated,
        rows,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not compare files.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-zinc-300 bg-white p-5 text-center dark:border-zinc-700 dark:bg-[#111113]">
          <Upload className="h-5 w-5 text-emerald-600" aria-hidden="true" />
          <p className="text-xs font-semibold text-slate-900 dark:text-white">
            File A (Original / Reference)
          </p>
          <p className="max-w-full truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
            {fileA ? `${fileA.name} (${fileA.size.toLocaleString()} B)` : "No file selected"}
          </p>
          <input
            id={idA}
            type="file"
            className="peer sr-only"
            onChange={(e) => {
              setFileA(e.target.files?.[0] ?? null);
              setResult(null);
              e.target.value = "";
            }}
          />
          <label
            htmlFor={idA}
            className="inline-flex min-h-[38px] cursor-pointer items-center rounded-xl border border-slate-300 bg-slate-50 px-4 py-1.5 text-xs font-semibold text-slate-800 hover:border-emerald-500 peer-focus-visible:ring-2 peer-focus-visible:ring-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            Select File A
          </label>
        </div>

        <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-zinc-300 bg-white p-5 text-center dark:border-zinc-700 dark:bg-[#111113]">
          <Upload className="h-5 w-5 text-emerald-600" aria-hidden="true" />
          <p className="text-xs font-semibold text-slate-900 dark:text-white">
            File B (Modified / Backup)
          </p>
          <p className="max-w-full truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
            {fileB ? `${fileB.name} (${fileB.size.toLocaleString()} B)` : "No file selected"}
          </p>
          <input
            id={idB}
            type="file"
            className="peer sr-only"
            onChange={(e) => {
              setFileB(e.target.files?.[0] ?? null);
              setResult(null);
              e.target.value = "";
            }}
          />
          <label
            htmlFor={idB}
            className="inline-flex min-h-[38px] cursor-pointer items-center rounded-xl border border-slate-300 bg-slate-50 px-4 py-1.5 text-xs font-semibold text-slate-800 hover:border-emerald-500 peer-focus-visible:ring-2 peer-focus-visible:ring-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            Select File B
          </label>
        </div>
      </div>

      <div className="flex justify-center">
        <button
          type="button"
          disabled={!fileA || !fileB || loading}
          onClick={() => void runCompare()}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-700 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <GitCompare className="h-4 w-4" aria-hidden="true" />
          {loading ? "Comparing locally..." : "Compare Files"}
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-200">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-[#111113]">
          {result.identical ? (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
              <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
              Files are 100% byte-for-byte identical ({result.sizeA.toLocaleString()} bytes).
            </div>
          ) : (
            <div className="rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              Found {result.diffBytes.toLocaleString()} differing byte(s) across {result.comparedBytes.toLocaleString()} bytes
              {result.sizeA !== result.sizeB && ` (size delta: ${result.sizeB - result.sizeA > 0 ? "+" : ""}${result.sizeB - result.sizeA} B)`}.
            </div>
          )}

          <div className="grid gap-2 text-xs sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/40">
              <div className="font-semibold text-slate-700 dark:text-slate-300">SHA-256 ({result.nameA})</div>
              <div className="mt-0.5 break-all font-mono text-[11px] text-slate-600 dark:text-slate-400">{result.shaA}</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/40">
              <div className="font-semibold text-slate-700 dark:text-slate-300">SHA-256 ({result.nameB})</div>
              <div className="mt-0.5 break-all font-mono text-[11px] text-slate-600 dark:text-slate-400">{result.shaB}</div>
            </div>
          </div>

          {result.rows.length > 0 && (
            <div className="space-y-2 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left font-mono text-[11px]">
                <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <tr>
                    <th className="py-2 pr-3 font-sans font-semibold">Offset</th>
                    <th className="py-2 pr-3 font-sans font-semibold">File A (Hex)</th>
                    <th className="py-2 pr-3 font-sans font-semibold">File B (Hex)</th>
                    <th className="py-2 font-sans font-semibold">ASCII (A / B)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {result.rows.map((r) => (
                    <tr key={r.offset}>
                      <td className="py-1.5 pr-3 text-slate-500">0x{r.offset.toString(16).padStart(6, "0")}</td>
                      <td className="py-1.5 pr-3 text-rose-700 dark:text-rose-300">{r.hexA}</td>
                      <td className="py-1.5 pr-3 text-emerald-700 dark:text-emerald-300">{r.hexB}</td>
                      <td className="py-1.5 text-slate-600 dark:text-slate-400">
                        {r.asciiA} / {r.asciiB}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {result.truncated && (
                <p className="font-sans text-xs text-slate-500 dark:text-slate-400">
                  Showing first 64 differing 16-byte rows.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
