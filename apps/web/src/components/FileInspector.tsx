"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  CheckCircle2,
  Download,
  FileSearch,
  Loader2,
  ShieldCheck,
  UploadCloud,
  Wrench,
} from "lucide-react";
import type { SampleKind } from "@/lib/sampleKinds";
import type { ClientRepairResult, FileInspectionResult } from "@/types/repair";

const SAMPLE_INSPECT_KINDS: { kind: SampleKind; label: string }[] = [
  { kind: "jpeg", label: "Broken JPEG" },
  { kind: "png", label: "Broken PNG" },
  { kind: "mp4", label: "Broken MP4" },
  { kind: "zip", label: "Broken ZIP" },
];

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function FileInspector() {
  const inputId = useId();
  const resultRef = useRef<HTMLDivElement>(null);
  const [inspectedFile, setInspectedFile] = useState<File | null>(null);
  const [filename, setFilename] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<FileInspectionResult | null>(null);
  const [repairing, setRepairing] = useState(false);
  const [repairError, setRepairError] = useState<string | null>(null);
  const [repairResult, setRepairResult] = useState<ClientRepairResult | null>(null);

  useEffect(() => {
    if (!result || !resultRef.current) return;
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    resultRef.current.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "nearest",
    });
  }, [result]);

  async function runInspect(file: File) {
    setInspectedFile(file);
    setFilename(file.name);
    setLoading(true);
    setError(null);
    setRepairError(null);
    setRepairResult(null);
    try {
      const { inspectFileLocally } = await import("@/lib/repairClient");
      const inspection = await inspectFileLocally(file);
      setResult(inspection);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Inspection failed");
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  async function onSampleClick(kind: SampleKind) {
    const { createSampleCorruptedFile } = await import("@/lib/sampleFiles");
    const file = await createSampleCorruptedFile(kind);
    await runInspect(file);
  }

  async function runInlineRepair() {
    if (!inspectedFile) return;
    setRepairing(true);
    setRepairError(null);
    try {
      const { repairFileLocally } = await import("@/lib/repairClient");
      const output = await repairFileLocally(inspectedFile);
      setRepairResult(output);
    } catch (err) {
      setRepairError(err instanceof Error ? err.message : "Repair failed");
      setRepairResult(null);
    } finally {
      setRepairing(false);
    }
  }

  const liveAnnouncement = repairResult
    ? `Repair finished for ${filename ?? "file"}: ${repairResult.report.plainSummary}`
    : result
      ? `Inspected ${filename ?? "file"}: detected ${result.detectedFormat.toUpperCase()}, ${result.entryCount} structure entries.`
      : "";

  return (
    <div className="space-y-6">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setIsDragging(false);
          }
        }}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const file = e.dataTransfer.files?.[0];
          if (file) void runInspect(file);
        }}
        className={`rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
          isDragging
            ? "border-emerald-500 bg-emerald-50/80 ring-4 ring-emerald-500/20 dark:bg-emerald-950/30"
            : "border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900"
        }`}
      >
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
          {loading ? (
            <Loader2 className="h-6 w-6 animate-spin motion-reduce:animate-none" aria-hidden="true" />
          ) : (
            <UploadCloud className="h-6 w-6" aria-hidden="true" />
          )}
        </div>
        <h2 className="text-lg font-semibold">
          Inspect Any File&apos;s Binary Structure (Read-Only)
        </h2>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
          Reads headers, markers, chunks, atoms, and ZIP entries locally without modifying your file.
        </p>

        <div className="mt-4">
          <input
            id={inputId}
            type="file"
            disabled={loading}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void runInspect(file);
            }}
            className="peer sr-only"
          />
          <label
            htmlFor={inputId}
            className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 peer-disabled:cursor-not-allowed peer-disabled:opacity-60 peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-500 peer-focus-visible:ring-offset-2 dark:peer-focus-visible:ring-offset-slate-900"
          >
            <FileSearch className="h-4 w-4" aria-hidden="true" />
            Choose File to Inspect
          </label>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-600 dark:text-slate-400">
          <span>Try a sample:</span>
          {SAMPLE_INSPECT_KINDS.map((item) => (
            <button
              key={item.kind}
              type="button"
              disabled={loading}
              onClick={() => void onSampleClick(item.kind)}
              className="min-h-[34px] rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 font-medium text-slate-700 transition-colors hover:border-emerald-500 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-slate-100 px-3.5 py-1.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
          <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          <span>Read-only • 0 bytes uploaded</span>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
          {error}
        </div>
      )}

      {result && (
        <div
          ref={resultRef}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h3 className="break-all font-semibold text-slate-900 dark:text-white">
                {filename}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Detected:{" "}
                <span className="font-mono font-semibold uppercase">
                  {result.detectedFormat}
                </span>{" "}
                • {result.sizeBytes.toLocaleString()} bytes • {result.durationMs} ms (WASM v{result.engineVersion})
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {repairResult ? (
                <button
                  type="button"
                  onClick={() =>
                    triggerBlobDownload(
                      repairResult.repairedBlob,
                      `repaired_${filename ?? "file"}`,
                    )
                  }
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Download Repaired File
                </button>
              ) : (
                <button
                  type="button"
                  disabled={repairing || loading || !inspectedFile}
                  onClick={() => void runInlineRepair()}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {repairing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                  ) : (
                    <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {repairing ? "Repairing..." : "Repair This File"}
                </button>
              )}
            </div>
          </div>

          {repairError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
            >
              {repairError}
            </div>
          )}

          {repairResult && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-100">
              <div className="flex items-start gap-2">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <p className="font-semibold">
                    {repairResult.report.plainSummary}
                  </p>
                  <p className="text-emerald-800 dark:text-emerald-300">
                    Status:{" "}
                    <span className="font-mono uppercase">
                      {repairResult.report.status.replaceAll("_", " ")}
                    </span>{" "}
                    • {repairResult.report.originalSize.toLocaleString()} →{" "}
                    {repairResult.report.repairedSize.toLocaleString()} bytes •{" "}
                    {repairResult.durationMs} ms
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="break-all rounded-xl bg-slate-50 p-3 font-mono text-xs text-slate-700 dark:bg-slate-950 dark:text-slate-300">
            <span className="font-semibold text-slate-600 dark:text-slate-400">
              Magic Hex (first 16 B):{" "}
            </span>
            {result.magicHex}
          </div>

          {result.entries.length > 0 ? (
            <div
              tabIndex={0}
              role="region"
              aria-label="File structure entries"
              className="overflow-x-auto rounded-xl border border-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:border-slate-800"
            >
              <table className="w-full text-left text-xs">
                <caption className="sr-only">
                  Binary structure entries for {filename ?? "inspected file"}
                </caption>
                <thead className="bg-slate-50 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  <tr>
                    <th scope="col" className="whitespace-nowrap px-3 py-2 font-semibold">
                      Offset
                    </th>
                    <th scope="col" className="whitespace-nowrap px-3 py-2 font-semibold">
                      Type / Marker
                    </th>
                    <th scope="col" className="whitespace-nowrap px-3 py-2 font-semibold">
                      Length
                    </th>
                    <th scope="col" className="px-3 py-2 font-semibold">
                      Details
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {result.entries.map((entry, idx) => (
                    <tr key={`${entry.offset}-${idx}`}>
                      <td className="whitespace-nowrap px-3 py-2 font-mono">
                        0x{entry.offset.toString(16)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 font-semibold">
                        {entry.kind}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 font-mono">
                        {entry.length} B
                      </td>
                      <td className="px-3 py-2 text-slate-600 dark:text-slate-400">
                        {entry.detail}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs text-slate-600 dark:text-slate-400">
              No container chunk/marker table available for this text or unknown format.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
