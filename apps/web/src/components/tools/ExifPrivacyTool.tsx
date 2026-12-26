"use client";

import { useRef, useState } from "react";
import { Download, ShieldAlert, ShieldCheck, Trash2 } from "lucide-react";
import { ToolDropzone } from "@/components/tools/ToolDropzone";
import { extractMetadataLocally, stripMetadataLocally } from "@/lib/repairClient";
import type { MetadataExtractionResult, StripMetadataResult } from "@/types/repair";

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function hasSupportedImageSignature(file: File): Promise<boolean> {
  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const isJpeg = head.length >= 2 && head[0] === 0xff && head[1] === 0xd8;
  const isPng =
    head.length >= 8 &&
    head[0] === 0x89 &&
    head[1] === 0x50 &&
    head[2] === 0x4e &&
    head[3] === 0x47 &&
    head[4] === 0x0d &&
    head[5] === 0x0a &&
    head[6] === 0x1a &&
    head[7] === 0x0a;
  const isWebp =
    head.length >= 12 &&
    head[0] === 0x52 &&
    head[1] === 0x49 &&
    head[2] === 0x46 &&
    head[3] === 0x46 &&
    head[8] === 0x57 &&
    head[9] === 0x45 &&
    head[10] === 0x42 &&
    head[11] === 0x50;
  return isJpeg || isPng || isWebp;
}

export function ExifPrivacyTool() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [stripping, setStripping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [metadata, setMetadata] = useState<MetadataExtractionResult | null>(null);
  const [stripped, setStripped] = useState<StripMetadataResult | null>(null);
  const requestIdRef = useRef(0);

  const handleFile = async (target: File) => {
    const reqId = ++requestIdRef.current;
    setFile(target);
    setLoading(true);
    setError(null);
    setMetadata(null);
    setStripped(null);
    try {
      if (target.size === 0) {
        setError("file is empty");
        return;
      }
      if (!(await hasSupportedImageSignature(target))) {
        if (reqId !== requestIdRef.current) return;
        setError(
          "This file does not have a valid JPEG, PNG, or WebP header signature.",
        );
        return;
      }
      const res = await extractMetadataLocally(target);
      if (reqId !== requestIdRef.current) return;
      setMetadata(res);
    } catch (err) {
      if (reqId !== requestIdRef.current) return;
      setError(err instanceof Error ? err.message : "Failed to inspect metadata.");
      setMetadata(null);
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  };

  const handleStrip = async () => {
    if (!file) return;
    const reqId = requestIdRef.current;
    setStripping(true);
    setError(null);
    try {
      const res = await stripMetadataLocally(file);
      if (reqId !== requestIdRef.current) return;
      setStripped(res);
    } catch (err) {
      if (reqId !== requestIdRef.current) return;
      setError(err instanceof Error ? err.message : "Failed to strip metadata.");
    } finally {
      if (reqId === requestIdRef.current) {
        setStripping(false);
      }
    }
  };

  return (
    <div className="space-y-6">
      <ToolDropzone
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        buttonLabel="Inspect Photo Metadata"
        hintText="Supports JPEG, PNG, and WebP. Reads EXIF, GPS, XMP, and text chunks locally."
        loading={loading}
        error={error}
        onFileSelected={handleFile}
      />

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {metadata && file
          ? `Found ${metadata.items.length} metadata entries in ${file.name}.`
          : ""}
      </div>

      {metadata && file && (
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 space-y-1">
              <h2 className="break-all text-lg font-bold text-slate-900 dark:text-white">
                {file.name}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Format: {metadata.detectedFormat.toUpperCase()} • {metadata.strippableSegments} metadata segment(s) • {metadata.durationMs} ms
              </p>
            </div>
            {metadata.hasGps ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-800 dark:bg-rose-950/60 dark:text-rose-200">
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                GPS Location Found
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {metadata.hasMetadata ? "No GPS Detected" : "No Metadata Found"}
              </span>
            )}
          </div>

          {metadata.items.length > 0 ? (
            <div
              tabIndex={0}
              role="region"
              aria-label="Extracted EXIF and metadata tags"
              className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800"
            >
              <table className="w-full text-left text-xs">
                <caption className="sr-only">
                  Metadata tags extracted from {file.name}
                </caption>
                <thead className="bg-slate-50 text-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
                  <tr>
                    <th scope="col" className="px-3 py-2.5 font-semibold whitespace-nowrap">Group</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold whitespace-nowrap">Tag</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {metadata.items.map((item, idx) => (
                    <tr key={`${item.group}-${item.tag}-${idx}`}>
                      <td className="px-3 py-2 font-medium text-slate-700 whitespace-nowrap dark:text-slate-300">
                        {item.group}
                      </td>
                      <td className="px-3 py-2 font-mono text-slate-900 whitespace-nowrap dark:text-white">
                        {item.tag}
                      </td>
                      <td className="break-all px-3 py-2 text-slate-700 dark:text-slate-300">
                        {item.value}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600 dark:bg-slate-800/50 dark:text-slate-300">
              No readable EXIF, XMP, or PNG text metadata tags were found in this file.
            </p>
          )}

          {metadata.strippableSegments > 0 && (
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={stripping}
                onClick={handleStrip}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                {stripping ? "Stripping Metadata..." : "Strip Metadata & Download Clean Copy"}
              </button>
            </div>
          )}

          {stripped && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm dark:border-emerald-900/50 dark:bg-emerald-950/40">
              <div>
                <p className="font-semibold text-emerald-900 dark:text-emerald-200">
                  Removed {stripped.removedSegments} metadata segment(s) losslessly
                </p>
                <p className="text-xs text-emerald-800 dark:text-emerald-300">
                  {stripped.originalSize.toLocaleString()} bytes → {stripped.strippedSize.toLocaleString()} bytes ({stripped.durationMs} ms)
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const ext = file.name.split(".").pop() || "jpg";
                  const stem = file.name.replace(/\.[^.]+$/, "");
                  downloadBlob(stripped.strippedBlob, `${stem}_clean.${ext}`);
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Download Clean Photo
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
