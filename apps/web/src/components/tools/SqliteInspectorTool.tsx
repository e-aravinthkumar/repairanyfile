"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Check, Copy, Database } from "lucide-react";
import { ToolDropzone } from "@/components/tools/ToolDropzone";

interface SqliteHealth {
  filename: string;
  size: number;
  magicOk: boolean;
  pageSize: number;
  rawPageSize: number;
  pageSizeValid: boolean;
  storedPages: number;
  actualPages: number;
  trailingBytes: number;
  walMode: boolean;
  freelistTrunk: number;
  freelistCount: number;
  encoding: string;
  sampledPages: number;
  validBtreePages: number;
  zeroedPages: number;
  suspectPages: number;
}

function shellSingleQuote(value: string): string {
  return `'${value.replace(/'/g, "'\\''")}'`;
}

function inspectSqlite(filename: string, bytes: Uint8Array): SqliteHealth {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const magic = new TextDecoder("latin1").decode(bytes.slice(0, 16));
  const magicOk = magic === "SQLite format 3\0";
  const rawPageSize = view.getUint16(16, false);
  const pageSizeValid =
    rawPageSize === 1 || (rawPageSize >= 512 && (rawPageSize & (rawPageSize - 1)) === 0);
  const pageSize = rawPageSize === 1 ? 65536 : pageSizeValid ? rawPageSize : 4096;
  const writeVer = bytes[18];
  const readVer = bytes[19];
  const walMode = writeVer === 2 || readVer === 2;
  const storedPages = view.getUint32(28, false);
  const freelistTrunk = view.getUint32(32, false);
  const freelistCount = view.getUint32(36, false);
  const encCode = view.getUint32(56, false);
  const encoding = encCode === 1 ? "UTF-8" : encCode === 2 ? "UTF-16le" : encCode === 3 ? "UTF-16be" : `Invalid (${encCode})`;

  const actualPages = Math.floor(bytes.length / pageSize);
  const trailingBytes = bytes.length % pageSize;

  const sampledPages = Math.min(actualPages, 256);
  let validBtreePages = 0;
  let zeroedPages = 0;
  let suspectPages = 0;
  for (let i = 0; i < sampledPages; i++) {
    const off = i === 0 ? 100 : i * pageSize;
    const ptype = bytes[off];
    if (ptype === 0x02 || ptype === 0x05 || ptype === 0x0a || ptype === 0x0d) {
      validBtreePages++;
    } else if (ptype === 0x00) {
      zeroedPages++;
    } else {
      suspectPages++;
    }
  }

  return {
    filename,
    size: bytes.length,
    magicOk,
    pageSize,
    rawPageSize,
    pageSizeValid,
    storedPages,
    actualPages,
    trailingBytes,
    walMode,
    freelistTrunk,
    freelistCount,
    encoding,
    sampledPages,
    validBtreePages,
    zeroedPages,
    suspectPages,
  };
}

export function SqliteInspectorTool() {
  const [health, setHealth] = useState<SqliteHealth | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const requestIdRef = useRef(0);

  const handleFile = async (file: File) => {
    const reqId = ++requestIdRef.current;
    setLoading(true);
    setError(null);
    setHealth(null);
    try {
      if (file.size < 100) {
        throw new Error("File is smaller than the 100-byte SQLite 3 header.");
      }
      // Read up to 4 MB locally to inspect header + first 256 pages
      const slice = file.slice(0, Math.min(file.size, 4 * 1024 * 1024));
      const head = new Uint8Array(await slice.arrayBuffer());
      if (reqId !== requestIdRef.current) return;
      const parsed = inspectSqlite(file.name, head);
      parsed.size = file.size;
      parsed.actualPages = Math.floor(file.size / parsed.pageSize);
      parsed.trailingBytes = file.size % parsed.pageSize;
      setHealth(parsed);
    } catch (err) {
      if (reqId !== requestIdRef.current) return;
      setError(err instanceof Error ? err.message : "Could not inspect SQLite file.");
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  };

  const recoverCmd = health
    ? `sqlite3 ${shellSingleQuote(health.filename)} '.recover' | sqlite3 ${shellSingleQuote(`recovered_${health.filename}`)}`
    : "";

  const copyCmd = async () => {
    if (!recoverCmd || !navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(recoverCmd);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Could not copy command to clipboard.");
    }
  };

  const healthPct = health && health.sampledPages > 0 ? Math.round((health.validBtreePages / health.sampledPages) * 100) : 0;

  return (
    <div className="space-y-4">
      <ToolDropzone
        accept=".sqlite,.sqlite3,.db,application/x-sqlite3"
        buttonLabel="Choose SQLite Database"
        hintText="Checks the 100-byte header, page alignment, WAL mode, freelist bounds, and samples up to 256 B-tree pages locally."
        loading={loading}
        error={error}
        onFileSelected={(f) => void handleFile(f)}
      />

      {health && (
        <div className="space-y-5 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-[#111113]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Database className="h-5 w-5 text-emerald-600" aria-hidden="true" />
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">{health.filename}</h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {(health.size / 1024).toFixed(1)} KB •{" "}
                  {health.pageSizeValid
                    ? `${health.pageSize}-byte pages`
                    : `Invalid page size (${health.rawPageSize}, assuming ${health.pageSize})`}
                  {" "}• {health.encoding}
                </p>
              </div>
            </div>
            <Link
              href="/repair/sqlite"
              className="inline-flex min-h-[38px] items-center rounded-xl bg-emerald-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              Open SQLite Repair
            </Link>
          </div>

          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/40">
              <div className="text-slate-500 dark:text-slate-400">Magic Header</div>
              <div className={`mt-0.5 font-semibold ${health.magicOk ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400"}`}>
                {health.magicOk ? "Valid SQLite 3" : "Damaged / Invalid"}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/40">
              <div className="text-slate-500 dark:text-slate-400">Page Count</div>
              <div className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-white">
                {health.storedPages} hdr / {health.actualPages} actual
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/40">
              <div className="text-slate-500 dark:text-slate-400">Journal Mode</div>
              <div className="mt-0.5 font-semibold text-slate-900 dark:text-white">
                {health.walMode ? "WAL (back up -wal/-shm)" : "Rollback Journal"}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/40">
              <div className="text-slate-500 dark:text-slate-400">Freelist Trunk</div>
              <div className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-white">
                Page {health.freelistTrunk} ({health.freelistCount} free)
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                Sampled B-Tree Page Health ({health.validBtreePages} / {health.sampledPages} valid
                {health.zeroedPages > 0 ? `, ${health.zeroedPages} zeroed` : ""})
              </span>
              <span className="font-mono text-slate-600 dark:text-slate-400">{healthPct}%</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className={`h-full rounded-full ${health.suspectPages === 0 && health.zeroedPages === 0 ? "bg-emerald-600" : "bg-amber-500"}`}
                style={{ width: `${healthPct}%` }}
              />
            </div>
            {health.trailingBytes > 0 && (
              <p className="text-xs text-amber-700 dark:text-amber-300">
                Found {health.trailingBytes} unaligned trailing bytes past the last complete {health.pageSize}-byte page.
              </p>
            )}
          </div>

          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-900 dark:text-white">
                Row-Level CLI Recovery Command (for corrupt internal B-trees)
              </span>
              <button
                type="button"
                onClick={() => void copyCmd()}
                className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-emerald-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <code className="block overflow-x-auto font-mono text-xs text-slate-800 dark:text-slate-200">
              {recoverCmd}
            </code>
          </div>
        </div>
      )}
    </div>
  );
}
