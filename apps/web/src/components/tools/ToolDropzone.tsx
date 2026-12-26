"use client";

import { useId, useState, type DragEvent } from "react";
import { AlertCircle, Upload } from "lucide-react";

export interface ToolSampleButton {
  label: string;
  sampleKind: string;
}

interface ToolDropzoneProps {
  accept?: string;
  buttonLabel?: string;
  hintText: string;
  loading?: boolean;
  error?: string | null;
  samples?: ToolSampleButton[];
  onFileSelected: (file: File) => void;
  onSampleClick?: (sampleKind: string) => void;
}

/** Shared accessible drag-and-drop file selector for browser-local tools. */
export function ToolDropzone({
  accept,
  buttonLabel = "Choose File",
  hintText,
  loading = false,
  error = null,
  samples = [],
  onFileSelected,
  onSampleClick,
}: ToolDropzoneProps) {
  const inputId = useId();
  const [dragging, setDragging] = useState(false);

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!dragging) setDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    if (loading) return;
    const file = e.dataTransfer.files?.[0];
    if (file) onFileSelected(file);
  };

  return (
    <div className="space-y-4">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-6 text-center transition sm:p-8 ${
          dragging
            ? "border-emerald-500 bg-emerald-500/10"
            : "border-zinc-300 bg-white dark:border-zinc-700 dark:bg-[#111113]"
        }`}
      >
        <Upload
          className="h-7 w-7 text-emerald-600 dark:text-emerald-400"
          aria-hidden="true"
        />
        <div className="space-y-1">
          <p className="text-sm font-medium text-slate-900 dark:text-white">
            Drop a file here or choose from your device
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {hintText}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <input
            id={inputId}
            type="file"
            accept={accept}
            disabled={loading}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onFileSelected(file);
              e.target.value = "";
            }}
            className="peer sr-only"
          />
          <label
            htmlFor={inputId}
            className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 peer-disabled:cursor-not-allowed peer-disabled:opacity-60 peer-focus-visible:ring-2 peer-focus-visible:ring-sky-500 peer-focus-visible:ring-offset-2"
          >
            {loading ? "Processing locally..." : buttonLabel}
          </label>
        </div>

        {samples.length > 0 && onSampleClick && (
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Try sample:
            </span>
            {samples.map((sample) => (
              <button
                key={sample.sampleKind}
                type="button"
                disabled={loading}
                onClick={() => onSampleClick(sample.sampleKind)}
                className="min-h-[36px] rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 transition hover:border-emerald-500 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-emerald-400 dark:hover:text-emerald-300"
              >
                {sample.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
