"use client";

import { useRef, useState } from "react";
import { Check, Copy, ShieldCheck, ShieldX } from "lucide-react";
import { ToolDropzone } from "@/components/tools/ToolDropzone";
import { crc32 } from "@/lib/zipBundle";
import { getSafeInMemoryCapBytes } from "@/lib/repairClient";

interface HashResult {
  filename: string;
  sizeBytes: number;
  sha256: string;
  sha1: string;
  sha512: string;
  crc32Hex: string;
  durationMs: number;
}

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function HashCheckerTool() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<HashResult | null>(null);
  const [expected, setExpected] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  const handleFile = async (file: File) => {
    const reqId = ++requestIdRef.current;
    setLoading(true);
    setError(null);
    setResult(null);
    const start = performance.now();
    try {
      const cap = getSafeInMemoryCapBytes();
      if (file.size > cap) {
        const limitMb = Math.round(cap / (1024 * 1024));
        throw new Error(`Please select a file under ${limitMb} MB for in-browser hashing.`);
      }
      const buf = await file.arrayBuffer();
      if (reqId !== requestIdRef.current) return;
      const [sha256, sha1, sha512] = await Promise.all([
        crypto.subtle.digest("SHA-256", buf),
        crypto.subtle.digest("SHA-1", buf),
        crypto.subtle.digest("SHA-512", buf),
      ]);
      if (reqId !== requestIdRef.current) return;
      const crc = crc32(new Uint8Array(buf)).toString(16).padStart(8, "0");
      setResult({
        filename: file.name,
        sizeBytes: file.size,
        sha256: toHex(sha256),
        sha1: toHex(sha1),
        sha512: toHex(sha512),
        crc32Hex: crc,
        durationMs: Math.round(performance.now() - start),
      });
    } catch (err) {
      if (reqId !== requestIdRef.current) return;
      setError(err instanceof Error ? err.message : "Could not compute file checksums.");
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  };

  const normalizedExpected = expected.trim().toLowerCase();
  const matchesAny =
    normalizedExpected.length >= 8 &&
    result !== null &&
    [result.sha256, result.sha1, result.sha512, result.crc32Hex].some(
      (val) => val.toLowerCase() === normalizedExpected,
    );

  const copyHash = async (key: string, value: string) => {
    if (!navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setError("Could not copy checksum to clipboard.");
    }
  };

  return (
    <div className="space-y-6">
      <ToolDropzone
        buttonLabel="Compute Checksums"
        hintText="Computes SHA-256, SHA-1, SHA-512, and IEEE CRC32 locally via WebCrypto."
        loading={loading}
        error={error}
        onFileSelected={handleFile}
      />

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {result ? `Computed SHA-256 and CRC32 checksums for ${result.filename}.` : ""}
      </div>

      {result && (
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <h2 className="break-all text-lg font-bold text-slate-900 dark:text-white">
              {result.filename}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {result.sizeBytes.toLocaleString()} bytes • {result.durationMs} ms
            </p>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="expected-hash"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Verify against expected checksum (optional)
            </label>
            <input
              id="expected-hash"
              type="text"
              value={expected}
              onChange={(e) => setExpected(e.target.value)}
              placeholder="Paste SHA-256, SHA-1, SHA-512, or CRC32 hash..."
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 font-mono text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            {normalizedExpected.length >= 8 && (
              <p
                className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                  matchesAny
                    ? "text-emerald-700 dark:text-emerald-400"
                    : "text-rose-700 dark:text-rose-400"
                }`}
              >
                {matchesAny ? (
                  <>
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    Exact match confirmed
                  </>
                ) : (
                  <>
                    <ShieldX className="h-4 w-4" aria-hidden="true" />
                    Does not match any computed checksum
                  </>
                )}
              </p>
            )}
          </div>

          <div className="space-y-2">
            {[
              { label: "SHA-256", value: result.sha256 },
              { label: "CRC32 (IEEE)", value: result.crc32Hex },
              { label: "SHA-1", value: result.sha1 },
              { label: "SHA-512", value: result.sha512 },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950"
              >
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    {row.label}
                  </p>
                  <p className="break-all font-mono text-xs text-slate-900 dark:text-slate-100">
                    {row.value}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copyHash(row.label, row.value)}
                  aria-label={`Copy ${row.label} hash`}
                  className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  {copiedKey === row.label ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {copiedKey === row.label ? "Copied" : "Copy"}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
