"use client";

import { useEffect, useMemo, useState } from "react";
import type { FileFormat } from "@/types/repair";

interface PreviewPanelProps {
  format: FileFormat;
  blob: Blob;
  filename: string;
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

export function PreviewPanel({ format, blob, filename }: PreviewPanelProps) {
  const objectUrl = useMemo(() => URL.createObjectURL(blob), [blob]);
  const [csvRows, setCsvRows] = useState<string[][] | null>(null);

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

  if (format === "jpeg" || format === "png" || format === "webp") {
    return (
      <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 p-3 dark:border-slate-800 dark:bg-slate-950">
        <p className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
          Recovered Image Preview
        </p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={objectUrl}
          alt={`Preview of repaired ${filename}`}
          className="mx-auto max-h-80 rounded-lg object-contain"
        />
      </div>
    );
  }

  if (format === "wav" || format === "mp3") {
    return (
      <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
        <p className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
          Recovered Audio Playback
        </p>
        <audio controls src={objectUrl} className="w-full">
          Your browser does not support audio playback.
        </audio>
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
                  <td key={cIdx} className="px-3 py-1.5 text-slate-700 dark:text-slate-300">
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
