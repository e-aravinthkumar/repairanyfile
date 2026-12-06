"use client";

import { useId, useRef, useState } from "react";
import {
  CheckCircle2,
  Download,
  FileWarning,
  Heart,
  Loader2,
  ShieldCheck,
  UploadCloud,
  Wrench,
} from "lucide-react";
import { repairFileLocally, type ClientRepairResult } from "@/lib/repairClient";
import { createSampleCorruptedFile, type SampleKind } from "@/lib/sampleFiles";
import { PreviewPanel } from "@/components/PreviewPanel";
import { DonationModal } from "@/components/DonationModal";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function isSupporterAlready(): boolean {
  try {
    return localStorage.getItem("repairanyfile_supporter") === "1";
  } catch {
    return false;
  }
}

export function RepairDropzone() {
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedName, setSelectedName] = useState<string | null>(null);
  const [result, setResult] = useState<ClientRepairResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [donationOpen, setDonationOpen] = useState(false);

  async function handleFile(file: File) {
    setError(null);
    setResult(null);
    setDonationOpen(false);
    setSelectedName(file.name);
    setIsProcessing(true);

    try {
      const repaired = await repairFileLocally(file);
      setResult(repaired);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to inspect file");
    } finally {
      setIsProcessing(false);
    }
  }

  function onInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) {
      void handleFile(file);
    }
  }

  function onDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void handleFile(file);
    }
  }

  function onDownload() {
    if (!result || !selectedName) return;
    const url = URL.createObjectURL(result.repairedBlob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `repaired_${selectedName}`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);

    const wasRecovered =
      result.report.status === "repaired" ||
      result.report.status === "partially_repaired";
    if (wasRecovered && !isSupporterAlready()) {
      setDonationOpen(true);
    }
  }

  const showSupportBanner =
    result !== null &&
    (result.report.status === "repaired" ||
      result.report.status === "partially_repaired");

  return (
    <section aria-label="Local file repair workspace" className="w-full max-w-3xl mx-auto">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
        className={`relative rounded-2xl border-2 border-dashed p-8 sm:p-12 text-center transition-colors ${
          isDragging
            ? "border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30"
            : "border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
        }`}
      >
        <input
          ref={fileInputRef}
          id={inputId}
          type="file"
          onChange={onInputChange}
          className="sr-only"
        />

        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
          {isProcessing ? (
            <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" />
          ) : (
            <UploadCloud className="h-7 w-7" aria-hidden="true" />
          )}
        </div>

        <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
          {isProcessing
            ? `Repairing ${selectedName ?? "file"} locally...`
            : "Drop a corrupted file to repair"}
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Supports JPEG, PNG, WebP, WAV, MP3, XLSX, CSV, and ZIP. Runs 100% in your
          browser via WebAssembly.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <label
            htmlFor={inputId}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 focus-within:ring-2 focus-within:ring-emerald-500 focus-within:ring-offset-2"
          >
            <Wrench className="h-4 w-4" aria-hidden="true" />
            Choose File
          </label>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>No file handy? Try a broken sample:</span>
          {(
            [
              { kind: "png", label: "Broken PNG" },
              { kind: "wav", label: "Broken WAV" },
              { kind: "csv", label: "Broken CSV" },
            ] as { kind: SampleKind; label: string }[]
          ).map((sample) => (
            <button
              key={sample.kind}
              type="button"
              disabled={isProcessing}
              onClick={() => void handleFile(createSampleCorruptedFile(sample.kind))}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-700 hover:border-emerald-500 hover:text-emerald-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {sample.label}
            </button>
          ))}
        </div>

        <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-slate-100 dark:bg-slate-800 px-3.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
          <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <span>0 bytes uploaded • Zero server storage</span>
        </div>
      </div>

      <div aria-live="polite" className="mt-6">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
          >
            <FileWarning className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold">Unable to process file</p>
              <p className="mt-1">{error}</p>
            </div>
          </div>
        )}

        {result && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <CheckCircle2
                  className="h-6 w-6 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                    {selectedName}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Format:{" "}
                    <span className="font-mono uppercase">
                      {result.report.detectedFormat}
                    </span>{" "}
                    • Status:{" "}
                    <span className="font-medium capitalize">
                      {result.report.status.replace("_", " ")}
                    </span>{" "}
                    • {result.durationMs} ms (WASM v{result.engineVersion})
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onDownload}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-700"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Download ({formatBytes(result.report.repairedSize)})
              </button>
            </div>

            {result.report.issuesFound.length > 0 && (
              <div className="mt-4 rounded-xl bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                <p className="font-semibold mb-1">Issues Detected</p>
                <ul className="list-disc pl-4 space-y-0.5">
                  {result.report.issuesFound.map((issue) => (
                    <li key={issue}>{issue}</li>
                  ))}
                </ul>
              </div>
            )}

            {result.report.actionsTaken.length > 0 && (
              <ul className="mt-4 space-y-1 border-t border-slate-100 pt-4 text-sm text-slate-600 dark:border-slate-800 dark:text-slate-300">
                {result.report.actionsTaken.map((action) => (
                  <li key={action} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    <span>{action}</span>
                  </li>
                ))}
              </ul>
            )}

            <PreviewPanel
              format={result.report.detectedFormat}
              blob={result.repairedBlob}
              filename={selectedName ?? "file"}
            />

            {showSupportBanner && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs dark:border-emerald-900/50 dark:bg-emerald-950/30">
                <span className="text-emerald-900 dark:text-emerald-200">
                  Saved your file locally with zero uploads. Want to help keep
                  RepairAnyFile free?
                </span>
                <button
                  type="button"
                  onClick={() => setDonationOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700"
                >
                  <Heart className="h-3.5 w-3.5" aria-hidden="true" />
                  Support Project
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {result && selectedName && (
        <DonationModal
          open={donationOpen}
          onClose={() => setDonationOpen(false)}
          filename={selectedName}
          recoveredPercentage={result.report.recoveredPercentage}
          durationMs={result.durationMs}
        />
      )}
    </section>
  );
}
