"use client";

import { useRef, useState } from "react";
import { GitCompare } from "lucide-react";
import { ToolDropzone } from "@/components/tools/ToolDropzone";
import { diffRepairLocally } from "@/lib/repairClient";
import { createSampleCorruptedFile, type SampleKind } from "@/lib/sampleFiles";
import type { RepairDiffResult } from "@/types/repair";

const SAMPLES = [
  { label: "Broken JPEG", sampleKind: "jpeg" },
  { label: "Broken PNG", sampleKind: "png" },
  { label: "Broken WAV", sampleKind: "wav" },
];

export function HexDiffTool() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [diff, setDiff] = useState<RepairDiffResult | null>(null);
  const requestIdRef = useRef(0);

  const handleFile = async (target: File) => {
    const reqId = ++requestIdRef.current;
    setFile(target);
    setLoading(true);
    setError(null);
    setDiff(null);
    try {
      const res = await diffRepairLocally(target);
      if (reqId !== requestIdRef.current) return;
      setDiff(res);
    } catch (err) {
      if (reqId !== requestIdRef.current) return;
      setError(err instanceof Error ? err.message : "Could not generate byte diff.");
      setDiff(null);
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  };

  return (
    <div className="space-y-6">
      <ToolDropzone
        buttonLabel="Compare Corrupted vs. Repaired Bytes"
        hintText="Runs local WASM repair and shows exact hex & ASCII byte changes."
        loading={loading}
        error={error}
        samples={SAMPLES}
        onFileSelected={handleFile}
        onSampleClick={async (kind) =>
          handleFile(await createSampleCorruptedFile(kind as SampleKind))
        }
      />

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {diff && file
          ? `Computed ${diff.hunks.length} byte diff hunks for ${file.name}.`
          : ""}
      </div>

      {diff && file && (
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <GitCompare className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                <h2 className="break-all text-lg font-bold text-slate-900 dark:text-white">
                  {file.name}
                </h2>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {diff.originalSize.toLocaleString()} bytes → {diff.repairedSize.toLocaleString()} bytes • {diff.durationMs} ms (WASM v{diff.engineVersion})
              </p>
            </div>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
              {diff.detectedFormat} • {diff.status.replace("_", " ")}
            </span>
          </div>

          <p className="text-sm text-slate-700 dark:text-slate-300">
            {diff.plainSummary}
          </p>

          {diff.hunks.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600 dark:bg-slate-800/50 dark:text-slate-300">
              No byte differences were produced (the file was already healthy or unrecoverable).
            </p>
          ) : (
            <div className="space-y-3">
              {diff.hunks.map((hunk, idx) => (
                <div
                  key={`${hunk.offset}-${idx}`}
                  className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800"
                >
                  <div className="flex items-center justify-between bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    <span>
                      Offset 0x{hunk.offset.toString(16).toUpperCase().padStart(6, "0")} ({hunk.offset})
                    </span>
                    <span className="uppercase">{hunk.kind}</span>
                  </div>
                  <div className="grid gap-2 bg-slate-950 p-3 font-mono text-xs sm:grid-cols-2">
                    <div className="space-y-1">
                      <p className="text-[11px] uppercase text-rose-400">Before</p>
                      <p className="break-all text-rose-200">
                        {hunk.beforeHex || "(none)"}
                      </p>
                      {hunk.asciiBefore && (
                        <p className="break-all text-slate-400">
                          ASCII: {hunk.asciiBefore}
                        </p>
                      )}
                    </div>
                    <div className="space-y-1">
                      <p className="text-[11px] uppercase text-emerald-400">After</p>
                      <p className="break-all text-emerald-200">
                        {hunk.afterHex || "(removed)"}
                      </p>
                      {hunk.asciiAfter && (
                        <p className="break-all text-slate-400">
                          ASCII: {hunk.asciiAfter}
                        </p>
                      )}
                    </div>
                  </div>
                  {(hunk.totalTailBytes !== undefined || hunk.totalTrimmedBytes !== undefined) && (
                    <p className="border-t border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                      {hunk.totalTailBytes !== undefined
                        ? `Total inserted: ${hunk.totalTailBytes.toLocaleString()} bytes${hunk.totalTailBytes > 32 ? " (showing first 32 B)" : ""}`
                        : `Total trimmed: ${hunk.totalTrimmedBytes?.toLocaleString()} bytes${(hunk.totalTrimmedBytes ?? 0) > 32 ? " (showing first 32 B)" : ""}`}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
