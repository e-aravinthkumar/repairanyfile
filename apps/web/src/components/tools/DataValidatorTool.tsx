"use client";

import { useRef, useState } from "react";
import { Check, Copy, Download, FileCode2 } from "lucide-react";
import { ToolDropzone } from "@/components/tools/ToolDropzone";
import { repairFileLocally } from "@/lib/repairClient";
import { createSampleCorruptedFile, type SampleKind } from "@/lib/sampleFiles";
import type { ClientRepairResult } from "@/types/repair";

const SAMPLES = [
  { label: "Broken JSON", sampleKind: "json" },
  { label: "Broken CSV", sampleKind: "csv" },
  { label: "Broken XML", sampleKind: "xml" },
];

const ALLOWED_DATA_FORMATS = new Set(["json", "xml", "csv", "svg"]);
const MAX_PRETTY_PRINT_BYTES = 1024 * 1024; // 1 MB
const PREVIEW_CHAR_LIMIT = 20_000;

export function DataValidatorTool() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ClientRepairResult | null>(null);
  const [previewText, setPreviewText] = useState("");
  const [previewTruncated, setPreviewTruncated] = useState(false);
  const [copied, setCopied] = useState(false);
  const requestIdRef = useRef(0);

  const handleFile = async (target: File) => {
    const reqId = ++requestIdRef.current;
    setFile(target);
    setLoading(true);
    setError(null);
    setResult(null);
    setPreviewText("");
    setPreviewTruncated(false);
    try {
      const res = await repairFileLocally(target);
      if (reqId !== requestIdRef.current) return;
      if (!ALLOWED_DATA_FORMATS.has(res.report.detectedFormat)) {
        setError(
          "Unsupported file type for Data Validator. Please select a valid JSON, XML, CSV, or SVG file.",
        );
        return;
      }
      if (res.report.status === "unrecoverable") {
        setResult(res);
        return;
      }
      const rawText = await res.repairedBlob.text();
      if (reqId !== requestIdRef.current) return;
      let formatted = rawText;
      if (
        res.report.detectedFormat === "json" &&
        res.repairedBlob.size <= MAX_PRETTY_PRINT_BYTES
      ) {
        try {
          formatted = JSON.stringify(JSON.parse(rawText), null, 2);
        } catch {
          formatted = rawText;
        }
      }
      setPreviewTruncated(formatted.length > PREVIEW_CHAR_LIMIT);
      setPreviewText(formatted.slice(0, PREVIEW_CHAR_LIMIT));
      setResult(res);
    } catch (err) {
      if (reqId !== requestIdRef.current) return;
      const message = err instanceof Error ? err.message : "";
      if (!message || /unknown wasm repair error/i.test(message)) {
        setError("Could not recognize this file as JSON, XML, CSV, or SVG.");
      } else {
        setError(message);
      }
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  };

  const handleCopy = async () => {
    if (!result || result.report.status === "unrecoverable" || !navigator.clipboard?.writeText) {
      return;
    }
    try {
      const exactText = await result.repairedBlob.text();
      await navigator.clipboard.writeText(exactText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Could not copy output to clipboard.");
    }
  };

  const handleDownload = () => {
    if (!file || !result || result.report.status === "unrecoverable") return;
    const url = URL.createObjectURL(result.repairedBlob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `clean_${file.name}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const isRecoverable = result ? result.report.status !== "unrecoverable" : false;

  return (
    <div className="space-y-6">
      <ToolDropzone
        accept=".json,.xml,.csv,.svg,application/json,text/csv,application/xml"
        buttonLabel="Validate & Repair Data File"
        hintText="Supports JSON, XML, CSV, and SVG. Fixes unclosed braces/tags/quotes and strips NUL bytes locally."
        loading={loading}
        error={error}
        samples={SAMPLES}
        onFileSelected={handleFile}
        onSampleClick={async (kind) =>
          handleFile(await createSampleCorruptedFile(kind as SampleKind))
        }
      />

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {result && file
          ? `Validated ${file.name}: ${result.report.status.replace("_", " ")}.`
          : ""}
      </div>

      {result && file && (
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <FileCode2 className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                <h2 className="break-all text-lg font-bold text-slate-900 dark:text-white">
                  {file.name}
                </h2>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {result.report.detectedFormat.toUpperCase()} • {result.report.status.replace("_", " ")} • {result.durationMs} ms
              </p>
            </div>
            {isRecoverable && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                  {copied ? "Copied" : "Copy Clean Output"}
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Download Clean File
                </button>
              </div>
            )}
          </div>

          <p className="text-sm text-slate-700 dark:text-slate-300">
            {result.report.plainSummary}
          </p>

          {isRecoverable && (
            <pre
              tabIndex={0}
              role="region"
              aria-label="Cleaned data output preview"
              className="max-h-96 overflow-auto rounded-xl bg-slate-950 p-4 font-mono text-xs text-emerald-200"
            >
              {previewText}
              {previewTruncated ? "\n\n... (preview truncated; download for full file)" : ""}
            </pre>
          )}
        </section>
      )}
    </div>
  );
}
