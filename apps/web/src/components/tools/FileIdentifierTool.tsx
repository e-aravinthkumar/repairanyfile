"use client";

import { useRef, useState } from "react";
import { Download, FileSearch, Wrench } from "lucide-react";
import { ToolDropzone } from "@/components/tools/ToolDropzone";
import { inspectFileLocally, repairFileLocally } from "@/lib/repairClient";
import { createSampleCorruptedFile, type SampleKind } from "@/lib/sampleFiles";
import type { ClientRepairResult, FileInspectionResult } from "@/types/repair";

const SAMPLES = [
  { label: "Broken JPEG (.bin)", sampleKind: "jpeg" },
  { label: "Broken PNG", sampleKind: "png" },
  { label: "Broken ZIP", sampleKind: "zip" },
];

const FORMAT_MIME: Record<string, { ext: string; mime: string }> = {
  jpeg: { ext: "jpg", mime: "image/jpeg" },
  png: { ext: "png", mime: "image/png" },
  webp: { ext: "webp", mime: "image/webp" },
  gif: { ext: "gif", mime: "image/gif" },
  bmp: { ext: "bmp", mime: "image/bmp" },
  tiff: { ext: "tiff", mime: "image/tiff" },
  ico: { ext: "ico", mime: "image/x-icon" },
  svg: { ext: "svg", mime: "image/svg+xml" },
  wav: { ext: "wav", mime: "audio/wav" },
  mp3: { ext: "mp3", mime: "audio/mpeg" },
  mp4: { ext: "mp4", mime: "video/mp4" },
  mov: { ext: "mov", mime: "video/quicktime" },
  avi: { ext: "avi", mime: "video/x-msvideo" },
  m4a: { ext: "m4a", mime: "audio/mp4" },
  heic: { ext: "heic", mime: "image/heic" },
  psd: { ext: "psd", mime: "image/vnd.adobe.photoshop" },
  dng: { ext: "dng", mime: "image/x-adobe-dng" },
  ai: { ext: "ai", mime: "application/pdf" },
  pdf: { ext: "pdf", mime: "application/pdf" },
  zip: { ext: "zip", mime: "application/zip" },
  epub: { ext: "epub", mime: "application/epub+zip" },
  xlsx: { ext: "xlsx", mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" },
  docx: { ext: "docx", mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" },
  pptx: { ext: "pptx", mime: "application/vnd.openxmlformats-officedocument.presentationml.presentation" },
  csv: { ext: "csv", mime: "text/csv" },
  json: { ext: "json", mime: "application/json" },
  xml: { ext: "xml", mime: "application/xml" },
  sqlite: { ext: "sqlite", mime: "application/x-sqlite3" },
};

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function FileIdentifierTool() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<FileInspectionResult | null>(null);
  const [repairing, setRepairing] = useState(false);
  const [repaired, setRepaired] = useState<ClientRepairResult | null>(null);
  const requestIdRef = useRef(0);

  const analyzeFile = async (target: File) => {
    const reqId = ++requestIdRef.current;
    setFile(target);
    setLoading(true);
    setError(null);
    setResult(null);
    setRepaired(null);
    try {
      // Strip the extension so WASM inspects pure magic bytes instead of falling back to the filename.
      const magicOnlyFile =
        target.size === 0
          ? target
          : new File([target], "file", { type: "application/octet-stream" });
      const inspection = await inspectFileLocally(magicOnlyFile);
      if (reqId !== requestIdRef.current) return;
      setResult(inspection);
    } catch (err) {
      if (reqId !== requestIdRef.current) return;
      setError(err instanceof Error ? err.message : "Could not identify file.");
      setResult(null);
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  };

  const handleSample = async (kind: string) => {
    const sample = await createSampleCorruptedFile(kind as SampleKind);
    const masked =
      kind === "jpeg"
        ? new File([sample], "unknown_file.bin", { type: "application/octet-stream" })
        : sample;
    await analyzeFile(masked);
  };

  const handleDownloadRenamed = () => {
    if (!file || !result) return;
    const meta = FORMAT_MIME[result.detectedFormat];
    if (!meta) return;
    const dot = file.name.lastIndexOf(".");
    const stem = dot > 0 ? file.name.slice(0, dot) : file.name.startsWith(".") ? "identified_file" : file.name || "identified_file";
    triggerBlobDownload(new Blob([file], { type: meta.mime }), `${stem}.${meta.ext}`);
  };

  const handleRepair = async () => {
    if (!file) return;
    const reqId = requestIdRef.current;
    setRepairing(true);
    setError(null);
    try {
      const detected = result ? FORMAT_MIME[result.detectedFormat] : undefined;
      const fileForRepair =
        detected && result && result.detectedFormat !== "unknown"
          ? new File([file], `file.${detected.ext}`, { type: detected.mime })
          : file;
      const res = await repairFileLocally(fileForRepair);
      if (reqId !== requestIdRef.current) return;
      setRepaired(res);
    } catch (err) {
      if (reqId !== requestIdRef.current) return;
      setError(err instanceof Error ? err.message : "Repair failed.");
    } finally {
      if (reqId === requestIdRef.current) {
        setRepairing(false);
      }
    }
  };

  const detectedMeta = result ? FORMAT_MIME[result.detectedFormat] : undefined;

  return (
    <div className="space-y-6">
      <ToolDropzone
        buttonLabel="Identify File Type"
        hintText="Works on .bin, .tmp, .chk, or extensionless files — reads magic bytes locally."
        loading={loading}
        error={error}
        samples={SAMPLES}
        onFileSelected={analyzeFile}
        onSampleClick={handleSample}
      />

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {result && file
          ? `Identified ${file.name} as ${result.detectedFormat.toUpperCase()}.`
          : ""}
      </div>

      {result && file && (
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <FileSearch className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                <h2 className="break-all text-lg font-bold text-slate-900 dark:text-white">
                  {file.name}
                </h2>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {result.sizeBytes.toLocaleString()} bytes • {result.durationMs} ms (WASM v{result.engineVersion})
              </p>
            </div>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold uppercase text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
              Detected: {result.detectedFormat}
            </span>
          </div>

          {(() => {
            const dot = file.name.lastIndexOf(".");
            const ext = dot >= 0 ? file.name.slice(dot + 1).toLowerCase() : "";
            const extAliasMap: Record<string, string> = {
              jpeg: "jpg",
              tif: "tiff",
              heif: "heic",
              psb: "psd",
              m4b: "m4a",
              tsv: "csv",
              db: "sqlite",
              sqlite3: "sqlite",
            };
            const canonicalExt = extAliasMap[ext] ?? ext;
            const knownExt =
              ext &&
              !["bin", "tmp", "chk", "dat", "unknown"].includes(ext) &&
              Object.values(FORMAT_MIME).some(
                (m) => m.ext === canonicalExt || m.ext === ext,
              );
            const matches =
              result.detectedFormat !== "unknown" &&
              detectedMeta &&
              (detectedMeta.ext === canonicalExt || detectedMeta.ext === ext);
            if (!knownExt || matches) return null;
            return (
              <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
                Extension mismatch: filename ends in <code>.{ext}</code>, but leading magic bytes do not match a {ext.toUpperCase()} signature.
              </p>
            );
          })()}

          <div className="rounded-xl bg-slate-950 p-4 font-mono text-xs text-emerald-300">
            <p className="mb-1 text-[11px] uppercase tracking-wider text-slate-400">
              Leading Magic Bytes (Hex)
            </p>
            <p className="break-all">{result.magicHex}</p>
          </div>

          <div className="flex flex-wrap gap-3">
            {detectedMeta && (
              <button
                type="button"
                onClick={handleDownloadRenamed}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Download as .{detectedMeta.ext}
              </button>
            )}
            {result.detectedFormat !== "unknown" && (
              <button
                type="button"
                disabled={repairing}
                onClick={handleRepair}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
              >
                <Wrench className="h-4 w-4" aria-hidden="true" />
                {repairing ? "Repairing..." : "Repair This File"}
              </button>
            )}
          </div>

          {repaired && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm dark:border-emerald-900/50 dark:bg-emerald-950/40">
              <div className="space-y-0.5">
                <p className="font-semibold text-emerald-900 dark:text-emerald-200">
                  Verdict: {repaired.report.status.replace("_", " ")} ({repaired.durationMs} ms)
                </p>
                <p className="text-xs text-emerald-800 dark:text-emerald-300">
                  {repaired.report.plainSummary}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  triggerBlobDownload(
                    repaired.repairedBlob,
                    `${file.name.replace(/\.[^.]+$/, "") || "repaired_file"}_repaired.${detectedMeta?.ext ?? "bin"}`,
                  )
                }
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Download Repaired
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
