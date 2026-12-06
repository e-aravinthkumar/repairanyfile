"use client";

import { useEffect, useMemo, useState } from "react";
import { Download } from "lucide-react";
import { salvageImageViaCanvas } from "@/lib/mediaProbe";
import type { FileFormat, MediaProbeResult } from "@/types/repair";

interface PreviewPanelProps {
  format: FileFormat;
  blob: Blob;
  filename: string;
  afterProbe?: MediaProbeResult;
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
  const stem = dotIdx > 0 ? filename.slice(0, dotIdx) : filename;
  return `clean_${stem}${ext}`;
}

export function PreviewPanel({
  format,
  blob,
  filename,
  afterProbe,
}: PreviewPanelProps) {
  const objectUrl = useMemo(() => URL.createObjectURL(blob), [blob]);
  const [csvRows, setCsvRows] = useState<string[][] | null>(null);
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
    if (format !== "csv") {
      return;
    }
    let cancelled = false;
    void blob.text().then((text) => {
      if (!cancelled) {
        setCsvRows(parseCsvPreview(text));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [blob, format]);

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
      URL.revokeObjectURL(url);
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
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-emerald-500 hover:text-emerald-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                {isSalvaging ? "Re-encoding..." : "Save Clean Copy (Re-encode)"}
              </button>
              {format !== "png" && (
                <button
                  type="button"
                  disabled={isSalvaging}
                  onClick={() => void handleSaveCleanCopy(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 hover:border-emerald-500 disabled:opacity-50 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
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
        {isImageLoaded && !afterProbe?.decodable && !decodeFailed && (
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
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={objectUrl}
            alt={`Preview of ${filename}`}
            onLoad={() => setLoadedUrl(objectUrl)}
            onError={() => setFailedUrl(objectUrl)}
            className="mx-auto max-h-80 rounded-lg object-contain"
          />
        )}
      </div>
    );
  }

  if (format === "wav" || format === "mp3") {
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
            Browser video decoder could not play this file — the `moov` index or
            media stream may be damaged.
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

  if (format === "csv" && csvRows && csvRows.length > 0) {
    const [header, ...body] = csvRows;
    return (
      <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
        <table className="w-full text-left text-xs">
          <caption className="bg-slate-50 px-3 py-2 text-left font-medium text-slate-500 dark:bg-slate-950 dark:text-slate-400">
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
    );
  }

  return null;
}
