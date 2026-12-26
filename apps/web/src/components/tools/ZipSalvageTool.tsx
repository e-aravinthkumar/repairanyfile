"use client";

import { useRef, useState } from "react";
import { Archive, Download, Wrench } from "lucide-react";
import { ToolDropzone } from "@/components/tools/ToolDropzone";
import { listZipEntriesLocally, repairFileLocally } from "@/lib/repairClient";
import { createSampleCorruptedFile } from "@/lib/sampleFiles";
import type { ZipEntryInfo, ZipListResult } from "@/types/repair";

const SAMPLES = [{ label: "Broken ZIP", sampleKind: "zip" }];
const MAX_EXTRACT_BYTES = 100 * 1024 * 1024; // 100 MB safety cap against zip bombs

function safeEntryFilename(entryName: string, index: number): string {
  const leaf = entryName.split(/[\\/]/).pop() || "";
  if (!leaf || leaf === "." || leaf === "..") {
    return `entry_${index}.bin`;
  }
  return leaf;
}

async function hasPkLocalHeader(file: File): Promise<boolean> {
  const scanLen = Math.min(file.size, 4 * 1024 * 1024);
  const buf = new Uint8Array(await file.slice(0, scanLen).arrayBuffer());
  for (let i = 0; i + 3 < buf.length; i++) {
    if (buf[i] === 0x50 && buf[i + 1] === 0x4b && buf[i + 2] === 0x03 && buf[i + 3] === 0x04) {
      return true;
    }
  }
  return false;
}

async function decompressDeflateBounded(rawBytes: Uint8Array, maxBytes: number): Promise<Uint8Array> {
  const ds = new DecompressionStream("deflate-raw");
  const writer = ds.writable.getWriter();
  const writePromise = writer.write(new Uint8Array(rawBytes)).then(() => writer.close());
  // Prevent unhandled rejection if reader fails/cancels before write settles.
  writePromise.catch(() => {});

  const reader = ds.readable.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value) {
        total += value.byteLength;
        if (total > maxBytes) {
          await reader.cancel("Entry exceeded safe extraction limit").catch(() => {});
          throw new Error(
            `Decompressed entry exceeds the ${Math.round(maxBytes / (1024 * 1024))} MB safety limit.`,
          );
        }
        chunks.push(value);
      }
    }
  } finally {
    reader.releaseLock();
  }
  await writePromise;

  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

function downloadBytes(bytes: Uint8Array, filename: string) {
  const safe = new Uint8Array(bytes.length);
  safe.set(bytes);
  const blob = new Blob([safe], { type: "application/octet-stream" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ZipSalvageTool() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [zipList, setZipList] = useState<ZipListResult | null>(null);
  const [hasPkSignature, setHasPkSignature] = useState(false);
  const [rebuilding, setRebuilding] = useState(false);
  const requestIdRef = useRef(0);

  const handleFile = async (target: File) => {
    const reqId = ++requestIdRef.current;
    setFile(target);
    setLoading(true);
    setError(null);
    setHasPkSignature(false);
    try {
      const hasSig = await hasPkLocalHeader(target);
      if (reqId !== requestIdRef.current) return;
      setHasPkSignature(hasSig);
      const res = await listZipEntriesLocally(target);
      if (reqId !== requestIdRef.current) return;
      setZipList(res);
    } catch (err) {
      if (reqId !== requestIdRef.current) return;
      setError(err instanceof Error ? err.message : "Could not scan ZIP entries.");
      setZipList(null);
      setHasPkSignature(false);
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  };

  const extractEntry = async (entry: ZipEntryInfo) => {
    if (!file) return;
    try {
      const rawBuf = await file
        .slice(entry.dataOffset, entry.dataOffset + entry.dataLength)
        .arrayBuffer();
      const rawBytes = new Uint8Array(rawBuf);
      const baseName = safeEntryFilename(entry.name, entry.index);

      if (entry.method === 0) {
        downloadBytes(rawBytes, baseName);
        return;
      }

      if (entry.method === 8 && typeof DecompressionStream !== "undefined") {
        const decompressed = await decompressDeflateBounded(rawBytes, MAX_EXTRACT_BYTES);
        downloadBytes(decompressed, baseName);
        return;
      }

      downloadBytes(rawBytes, `${baseName}.raw`);
    } catch (err) {
      setError(
        err instanceof Error
          ? `Could not extract ${entry.name}: ${err.message}`
          : `Could not extract ${entry.name}.`,
      );
    }
  };

  const rebuildArchive = async () => {
    if (!file) return;
    const reqId = requestIdRef.current;
    setRebuilding(true);
    setError(null);
    try {
      const res = await repairFileLocally(file);
      if (reqId !== requestIdRef.current) return;
      const url = URL.createObjectURL(res.repairedBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `repaired_${file.name}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      if (reqId !== requestIdRef.current) return;
      setError(err instanceof Error ? err.message : "Archive rebuild failed.");
    } finally {
      setRebuilding(false);
    }
  };

  return (
    <div className="space-y-6">
      <ToolDropzone
        accept=".zip,.xlsx,.docx,.pptx,application/zip"
        buttonLabel="Scan Archive Entries"
        hintText="Works on .zip, .xlsx, .docx, and .pptx — even when Central Directory / EOCD is missing."
        loading={loading}
        error={error}
        samples={SAMPLES}
        onFileSelected={handleFile}
        onSampleClick={async () => handleFile(await createSampleCorruptedFile("zip"))}
      />

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {zipList && file
          ? `Found ${zipList.entryCount} archive entries in ${file.name}.`
          : ""}
      </div>

      {zipList && file && (
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <Archive className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                <h2 className="break-all text-lg font-bold text-slate-900 dark:text-white">
                  {file.name}
                </h2>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {zipList.entryCount} local header entries • Central Directory:{" "}
                {zipList.hasCentralDirectory ? "Present" : "Missing (carving mode)"} • {zipList.durationMs} ms
              </p>
            </div>
            {zipList.entryCount > 0 && (
              <button
                type="button"
                disabled={rebuilding}
                onClick={rebuildArchive}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
              >
                <Wrench className="h-4 w-4" aria-hidden="true" />
                {rebuilding ? "Rebuilding ZIP..." : "Rebuild Full Archive"}
              </button>
            )}
          </div>

          {zipList.entries.length > 0 ? (
            <div
              tabIndex={0}
              role="region"
              aria-label="ZIP archive entries"
              className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800"
            >
              <table className="w-full text-left text-xs">
                <caption className="sr-only">Carved ZIP entries inside {file.name}</caption>
                <thead className="bg-slate-50 text-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
                  <tr>
                    <th scope="col" className="px-3 py-2.5 font-semibold">Entry Name</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold whitespace-nowrap">Method</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold whitespace-nowrap">Size</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold whitespace-nowrap">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {zipList.entries.map((entry) => (
                    <tr key={`${entry.index}-${entry.headerOffset}`}>
                      <td className="break-all px-3 py-2 font-mono text-slate-900 dark:text-white">
                        {entry.name || "(unnamed)"}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap text-slate-600 dark:text-slate-300">
                        {entry.method === 0 ? "Stored" : entry.method === 8 ? "Deflate" : `M${entry.method}`}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap text-slate-600 dark:text-slate-300">
                        {(entry.uncompressedSize || entry.dataLength).toLocaleString()} B
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        {entry.extractable ? (
                          <button
                            type="button"
                            onClick={() => extractEntry(entry)}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:border-emerald-500 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                          >
                            <Download className="h-3.5 w-3.5" aria-hidden="true" />
                            Extract
                          </button>
                        ) : (
                          <span className="text-slate-500 dark:text-slate-400">
                            {entry.encrypted ? "Encrypted" : "Directory / Partial"}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600 dark:bg-slate-800/50 dark:text-slate-300">
              {hasPkSignature
                ? "Found a PK\\x03\\x04 ZIP header signature, but it is truncated or incomplete — no complete local file entry could be parsed."
                : "No PK\\x03\\x04 local file headers were found in this file."}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
