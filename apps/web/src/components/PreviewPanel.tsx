"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Copy, Download } from "lucide-react";
import { toast } from "sonner";
import { salvageImageViaCanvas } from "@/lib/mediaProbe";
import type { FileFormat, MediaProbeResult } from "@/types/repair";

interface PreviewPanelProps {
  format: FileFormat;
  blob: Blob;
  filename: string;
  afterProbe?: MediaProbeResult;
  isHealthy?: boolean;
}

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      cells.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current);
  return cells;
}

function parseCsvPreview(text: string): string[][] {
  return text
    .split(/\r?\n/)
    .filter((line) => line.length > 0)
    .slice(0, 15)
    .map((line) => splitCsvLine(line).slice(0, 8));
}

function cleanFilename(filename: string, ext: ".jpg" | ".png"): string {
  const dotIdx = filename.lastIndexOf(".");
  const stem = dotIdx > 0 ? filename.slice(0, dotIdx) : dotIdx === 0 ? "image" : filename || "image";
  return `clean_${stem}${ext}`;
}

export function PreviewPanel({
  format,
  blob,
  filename,
  afterProbe,
  isHealthy = false,
}: PreviewPanelProps) {
  const objectUrl = useMemo(() => URL.createObjectURL(blob), [blob]);
  const [csvRows, setCsvRows] = useState<string[][] | null>(null);
  const [textSnippet, setTextSnippet] = useState<string | null>(null);
  const [isTruncated, setIsTruncated] = useState(false);
  const [copied, setCopied] = useState(false);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const [isSalvaging, setIsSalvaging] = useState(false);
  const [salvageError, setSalvageError] = useState<string | null>(null);
  const decodeFailed = failedUrl === objectUrl;
  const isImageLoaded = loadedUrl === objectUrl;

  useEffect(() => {
    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [objectUrl]);

  useEffect(() => {
    if (format !== "csv" && format !== "json" && format !== "xml") {
      return;
    }
    let cancelled = false;
    const sliceLimit = 16 * 1024;
    void blob
      .slice(0, sliceLimit)
      .text()
      .then((text) => {
        if (cancelled) return;
        if (format === "csv") {
          const allLines = text.split(/\r?\n/).filter((line) => line.length > 0);
          setCsvRows(parseCsvPreview(text));
          setTextSnippet(null);
          setIsTruncated(blob.size > sliceLimit || allLines.length > 15);
        } else if (format === "json") {
          let output: string;
          // Preserve raw text when large integers (16+ digits) could be rounded by JSON.parse.
          const hasLargeInt = /:\s*-?\d{16,}(?=[,\s}\]])/.test(text);
          if (hasLargeInt) {
            output = text;
          } else {
            try {
              output = JSON.stringify(JSON.parse(text), null, 2);
            } catch {
              output = text;
            }
          }
          setTextSnippet(output.slice(0, 4000));
          setCsvRows(null);
          setIsTruncated(blob.size > sliceLimit || output.length > 4000);
        } else {
          setTextSnippet(text.slice(0, 4000));
          setCsvRows(null);
          setIsTruncated(blob.size > sliceLimit || text.length > 4000);
        }
      })
      .catch(() => {
        if (cancelled) return;
        setCsvRows(null);
        setTextSnippet("(Preview unavailable — could not read file bytes.)");
      });
    return () => {
      cancelled = true;
    };
  }, [blob, format]);

  async function handleCopyPreview(content: string) {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      toast.success("Copied preview to clipboard");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  }

  async function handleSaveCleanCopy(forcePng = false) {
    setSalvageError(null);
    setIsSalvaging(true);
    try {
      const isJpeg = !forcePng && format === "jpeg";
      const targetMime = isJpeg ? "image/jpeg" : "image/png";
      const cleanBlob = await salvageImageViaCanvas(blob, targetMime);
      const url = URL.createObjectURL(cleanBlob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = cleanFilename(filename, isJpeg ? ".jpg" : ".png");
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 1000);
    } catch (err) {
      setSalvageError(
        err instanceof Error ? err.message : "Canvas re-encoding failed",
      );
    } finally {
      setIsSalvaging(false);
    }
  }

  if (
    format === "jpeg" ||
    format === "png" ||
    format === "webp" ||
    format === "gif" ||
    format === "bmp" ||
    format === "ico" ||
    format === "svg"
  ) {
    const canSalvage = (afterProbe?.decodable || isImageLoaded) && !decodeFailed;
    const hasTransparency =
      format === "png" || format === "webp" || format === "ico";
    const checkerboardStyle = hasTransparency
      ? {
          backgroundImage:
            "linear-gradient(45deg, #cbd5e1 25%, transparent 25%), linear-gradient(-45deg, #cbd5e1 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #cbd5e1 75%), linear-gradient(-45deg, transparent 75%, #cbd5e1 75%)",
          backgroundSize: "16px 16px",
          backgroundPosition: "0 0, 0 8px, 8px -8px, -8px 0px",
        }
      : undefined;
    return (
      <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 p-3 dark:border-slate-800 dark:bg-slate-950">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Image Preview
          </p>
          {canSalvage && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={isSalvaging}
                onClick={() => void handleSaveCleanCopy(false)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:border-emerald-500 hover:text-emerald-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                {isSalvaging ? "Re-encoding..." : "Save Clean Copy (Re-encode)"}
              </button>
              {format !== "png" && (
                <button
                  type="button"
                  disabled={isSalvaging}
                  onClick={() => void handleSaveCleanCopy(true)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800 hover:border-emerald-500 disabled:opacity-50 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Salvage as PNG
                </button>
              )}
            </div>
          )}
        </div>
        {salvageError && (
          <p className="mb-2 rounded-lg bg-rose-50 p-2 text-xs text-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
            {salvageError}
          </p>
        )}
        {isImageLoaded && format !== "svg" && !afterProbe?.decodable && !decodeFailed && (
          <p className="mb-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
            Partially decoded — use &ldquo;Salvage as PNG&rdquo; above to lock in the recovered pixels.
          </p>
        )}
        {decodeFailed ? (
          <p className="rounded-lg bg-rose-50 p-3 text-xs text-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
            Browser decoder could not render this image — the compressed pixel
            bitstream is damaged beyond container-level repair.
          </p>
        ) : (
          <div
            style={checkerboardStyle}
            className={`group flex justify-center overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800 ${hasTransparency ? "bg-white dark:bg-[#111113]" : ""}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={objectUrl}
              alt={`Preview of ${filename}`}
              width={afterProbe?.width}
              height={afterProbe?.height}
              onLoad={() => setLoadedUrl(objectUrl)}
              onError={() => setFailedUrl(objectUrl)}
              className="mx-auto h-auto w-auto max-h-80 rounded-lg object-contain transition-transform duration-300 group-hover:scale-[1.015]"
            />
          </div>
        )}
      </div>
    );
  }

  if (format === "heic") {
    return (
      <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200">
        Container verified, download to open in Apple Photos or the Windows HEIF extension.
      </div>
    );
  }

  if (format === "psd" || format === "dng" || format === "ai") {
    const apps =
      format === "psd"
        ? "Photoshop, Photopea, or GIMP"
        : format === "dng"
          ? "Lightroom, Camera Raw, or Darktable"
          : "Adobe Illustrator or a PDF viewer";
    return (
      <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200">
        Container verified — browsers cannot preview {format.toUpperCase()} inline. Download to open in {apps}.
      </div>
    );
  }

  if (format === "wav" || format === "mp3" || format === "m4a") {
    return (
      <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
        <p className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
          Audio Playback
        </p>
        {decodeFailed ? (
          <p className="rounded-lg bg-rose-50 p-3 text-xs text-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
            Browser audio decoder could not play this file — the audio stream may
            be damaged beyond header repair.
          </p>
        ) : (
          <audio
            controls
            src={objectUrl}
            onError={() => setFailedUrl(objectUrl)}
            className="w-full"
          >
            Your browser does not support audio playback.
          </audio>
        )}
      </div>
    );
  }

  if (format === "mp4" || format === "mov") {
    return (
      <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
        <p className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
          Video Playback
        </p>
        {decodeFailed ? (
          <p className="rounded-lg bg-rose-50 p-3 text-xs text-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
            Browser video decoder could not play this file — the{" "}
            <code className="font-mono">moov</code> index or media stream may be
            damaged.
          </p>
        ) : (
          <video
            controls
            src={objectUrl}
            onError={() => setFailedUrl(objectUrl)}
            className="mx-auto max-h-80 w-full rounded-lg bg-black"
          >
            Your browser does not support video playback.
          </video>
        )}
      </div>
    );
  }

  if (
    (format === "csv" && csvRows === null) ||
    ((format === "json" || format === "xml") && textSnippet === null)
  ) {
    return (
      <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
        Loading {format.toUpperCase()} preview…
      </div>
    );
  }

  if (format === "csv" && csvRows && csvRows.length > 0) {
    const [header, ...body] = csvRows;
    const csvPreviewText = csvRows
      .map((r) =>
        r
          .map((cell) =>
            /[",\r\n]/.test(cell) ? `"${cell.replaceAll('"', '""')}"` : cell,
          )
          .join(","),
      )
      .join("\n");
    return (
      <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
          <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
            CSV Preview (first {csvRows.length} rows{isTruncated ? " — truncated" : ""})
          </p>
          <button
            type="button"
            onClick={() => void handleCopyPreview(csvPreviewText)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-emerald-500 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                Copied ✓
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy Preview
              </>
            )}
          </button>
        </div>
        <div
          tabIndex={0}
          role="region"
          aria-label={`CSV preview of ${filename}`}
          className="overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          <table className="w-full text-left text-xs">
            <caption className="sr-only">
              CSV Preview (first {csvRows.length} rows)
            </caption>
            <thead className="bg-slate-100 dark:bg-slate-800">
              <tr>
                {header.map((cell, idx) => (
                  <th key={idx} scope="col" className="px-3 py-2 font-semibold">
                    {cell}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {body.map((row, rIdx) => (
                <tr key={rIdx}>
                  {row.map((cell, cIdx) => (
                    <td
                      key={cIdx}
                      className="px-3 py-1.5 text-slate-700 dark:text-slate-300"
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if ((format === "json" || format === "xml") && textSnippet !== null) {
    return (
      <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-3 py-2 dark:border-slate-800">
          <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
            {format.toUpperCase()} Preview (first 4 KB{isTruncated ? " — truncated" : ""})
          </p>
          <button
            type="button"
            onClick={() => void handleCopyPreview(textSnippet)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-emerald-500 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                Copied ✓
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy Preview
              </>
            )}
          </button>
        </div>
        <pre
          tabIndex={0}
          role="region"
          aria-label={`${format.toUpperCase()} preview of ${filename}`}
          className="max-h-72 overflow-auto p-3 font-mono text-xs leading-relaxed text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:text-slate-200"
        >
          <code>{textSnippet}</code>
        </pre>
      </div>
    );
  }

  if (format === "pdf") {
    return (
      <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
        <p className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
          PDF Preview
        </p>
        <object
          data={objectUrl}
          type="application/pdf"
          title={`PDF preview of ${filename}`}
          className="h-80 w-full rounded-lg border border-slate-200 bg-white dark:border-slate-800"
        >
          <p className="rounded-lg bg-slate-100 p-3 text-xs text-slate-600 dark:bg-slate-900 dark:text-slate-300">
            Inline PDF preview is not supported in this browser — tap{" "}
            <strong>{isHealthy ? "Download Checked" : "Download Repaired"}</strong> above to open the PDF.
          </p>
        </object>
      </div>
    );
  }

  return null;
}
