"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Copy,
  Download,
  FileAudio,
  FileSpreadsheet,
  FileText,
  FileWarning,
  HardDrive,
  HeartHandshake,
  Image as ImageIcon,
  Info,
  Loader2,
  ShieldCheck,
  Trash2,
  UploadCloud,
  Wrench,
  XCircle,
} from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { toast } from "sonner";
import { CountUpNumber } from "@/components/CountUpNumber";
import { ReportBrokenFileLink } from "@/components/ReportBrokenFileLink";
import { FIX_ISSUE_PAGES } from "@/data/fixGuides";
import { renderInlineCode, stripInlineCode } from "@/lib/inlineCode";
import { SAMPLE_LABELS, type SampleKind } from "@/lib/sampleKinds";
import type { ClientRepairResult, QueueItem } from "@/types/repair";

// Everything below is only needed after the visitor selects or drops a file,
// so it is code-split out of the landing bundle and fetched on demand:
// - the repair client (spawns the Web Worker, which in turn fetches the WASM
//   engine from /wasm/ on its first job),
// - sample-file generators, the ZIP bundler, the preview panel, and the
//   sponsorship dialog.
const loadRepairClient = () => import("@/lib/repairClient");
const loadSampleFiles = () => import("@/lib/sampleFiles");
const loadZipBundle = () => import("@/lib/zipBundle");

const PreviewPanel = dynamic(
  () => import("@/components/PreviewPanel").then((mod) => mod.PreviewPanel),
  { ssr: false },
);
const SponsorDialog = dynamic(
  () => import("@/components/SponsorDialog").then((mod) => mod.SponsorDialog),
  { ssr: false },
);

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function isSupporterAlready(): boolean {
  try {
    return localStorage.getItem("repairanyfile_supporter") === "1";
  } catch {
    return false;
  }
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}

function formatDecodeBadge(result: ClientRepairResult): {
  label: string;
  tone: "good" | "warn" | "bad";
} | null {
  const { beforeProbe, afterProbe } = result;
  if (!afterProbe) return null;

  const meta =
    afterProbe.width && afterProbe.height
      ? ` (${afterProbe.width}×${afterProbe.height})`
      : afterProbe.durationSec !== undefined
        ? ` (${afterProbe.durationSec.toFixed(1)}s)`
        : "";

  if (beforeProbe && !beforeProbe.decodable && afterProbe.decodable) {
    return {
      label: `Before: Failed to open -> After: Opens cleanly${meta}`,
      tone: "good",
    };
  }
  if (afterProbe.decodable) {
    return { label: `Opens cleanly${meta}`, tone: "good" };
  }
  return { label: "Decoder check failed", tone: "bad" };
}

/** Window event that asks the page's RepairDropzone to open its file picker. */
export const OPEN_FILE_PICKER_EVENT = "raf-open-file-picker";

interface RepairDropzoneProps {
  targetFormatName?: string;
  accept?: string;
  defaultSample?: SampleKind;
  /** Human-readable list of supported formats, derived from the formats data on the server. */
  supportedFormatsLabel?: string;
}

export function RepairDropzone({
  targetFormatName,
  accept,
  defaultSample,
  supportedFormatsLabel,
}: RepairDropzoneProps = {}) {
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const isRunningRef = useRef(false);
  const queueRef = useRef<QueueItem[]>([]);

  const [isDragging, setIsDragging] = useState(false);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [isBundlingZip, setIsBundlingZip] = useState(false);
  const [zipDownloaded, setZipDownloaded] = useState(false);
  const [zipError, setZipError] = useState<string | null>(null);
  const [loadingSample, setLoadingSample] = useState(false);
  const [statusAnnouncement, setStatusAnnouncement] = useState("");
  const [attachingRefIds, setAttachingRefIds] = useState<Record<string, boolean>>({});
  const [refErrors, setRefErrors] = useState<Record<string, string | null>>({});
  const [rebuiltMoovIds, setRebuiltMoovIds] = useState<Record<string, boolean>>({});
  const [downloadedIds, setDownloadedIds] = useState<Record<string, boolean>>({});
  const [sponsorContext, setSponsorContext] = useState<{
    filename: string;
    recoveredPercentage: number | null;
    durationMs: number;
  } | null>(null);

  function scrollToResults() {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    resultsRef.current?.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start",
    });
  }

  useEffect(() => {
    queueRef.current = queue;
  }, [queue]);

  // Lets a CTA outside the drop zone (the home hero "Select Corrupted File"
  // button) open this picker directly. The event is dispatched synchronously
  // inside the click handler, so the browser still treats it as a user gesture.
  useEffect(() => {
    const openPicker = () => fileInputRef.current?.click();
    window.addEventListener(OPEN_FILE_PICKER_EVENT, openPicker);
    return () => window.removeEventListener(OPEN_FILE_PICKER_EVENT, openPicker);
  }, []);

  async function processQueueSequentially() {
    if (isRunningRef.current) return;
    isRunningRef.current = true;

    try {
      while (true) {
        const nextItem = queueRef.current.find((item) => item.status === "pending");
        if (!nextItem) break;

        setQueue((prev) =>
          prev.map((item) =>
            item.id === nextItem.id ? { ...item, status: "processing" } : item,
          ),
        );

        try {
          const { repairFileLocally } = await loadRepairClient();
          const result = await repairFileLocally(nextItem.file);
          setQueue((prev) =>
            prev.map((item) =>
              item.id === nextItem.id
                ? { ...item, status: "done", result }
                : item,
            ),
          );
          const statusText =
            result.report.status === "healthy"
              ? "no header issues found"
              : result.report.status.replace("_", " ");
          setStatusAnnouncement(`${nextItem.file.name}: ${statusText}.`);
          if (result.report.status === "repaired") {
            toast.success("Repaired locally — 0 bytes uploaded", {
              description: `${nextItem.file.name} (${result.durationMs} ms)`,
            });
          } else if (result.report.status === "partially_repaired") {
            toast.warning("Partially repaired locally — 0 bytes uploaded", {
              description: `${nextItem.file.name} (${result.durationMs} ms)`,
            });
          }
        } catch (err) {
          const message =
            err instanceof Error ? err.message : "Failed to inspect file";
          setQueue((prev) =>
            prev.map((item) =>
              item.id === nextItem.id
                ? { ...item, status: "error", error: message }
                : item,
            ),
          );
          setStatusAnnouncement(`${nextItem.file.name}: ${message}`);
        }
      }
    } finally {
      isRunningRef.current = false;
    }
  }

  function enqueueFiles(files: File[]) {
    if (files.length === 0) return;
    const newItems: QueueItem[] = files.map((file) => ({
      id: crypto.randomUUID(),
      file,
      status: "pending",
    }));
    const updated = [...queueRef.current, ...newItems];
    queueRef.current = updated;
    setQueue(updated);
    setStatusAnnouncement(
      `Inspecting ${files.length} file${files.length === 1 ? "" : "s"}.`,
    );
    requestAnimationFrame(() => {
      scrollToResults();
    });
    void processQueueSequentially();
  }

  async function enqueueSample(kind: SampleKind) {
    if (loadingSample) return;
    setLoadingSample(true);
    try {
      const { createSampleCorruptedFile } = await loadSampleFiles();
      enqueueFiles([await createSampleCorruptedFile(kind)]);
    } catch {
      toast.error("Could not load sample file. Please try again.");
    } finally {
      setLoadingSample(false);
    }
  }

  // Start fetching the repair client as soon as the visitor shows intent
  // (hover/focus/drag), so the first repair doesn't wait on the network.
  function warmRepairEngine() {
    void loadRepairClient();
  }

  function onInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    enqueueFiles(files);
  }

  function onDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    const files = Array.from(event.dataTransfer.files ?? []);
    enqueueFiles(files);
  }

  function onDownloadItem(item: QueueItem) {
    if (!item.result) return;
    const { result } = item;
    const prefix =
      result.report.status === "healthy" ? "checked_" : "repaired_";
    triggerBlobDownload(result.repairedBlob, `${prefix}${item.file.name}`);

    setDownloadedIds((prev) => ({ ...prev, [item.id]: true }));
    setTimeout(() => {
      setDownloadedIds((prev) => ({ ...prev, [item.id]: false }));
    }, 2500);

    const wasRecovered =
      result.report.status === "repaired" ||
      result.report.status === "partially_repaired";
    if (wasRecovered && !isSupporterAlready()) {
      setSponsorContext({
        filename: item.file.name,
        recoveredPercentage: result.report.recoveredPercentage,
        durationMs: result.durationMs,
      });
    }
  }

  async function onAttachReferenceVideo(
    itemId: string,
    brokenFile: File,
    refFile: File,
  ) {
    setAttachingRefIds((prev) => ({ ...prev, [itemId]: true }));
    setRefErrors((prev) => ({ ...prev, [itemId]: null }));
    setStatusAnnouncement(`Rebuilding moov index for ${brokenFile.name}...`);
    try {
      const { repairFileLocally } = await loadRepairClient();
      const result = await repairFileLocally(brokenFile, refFile);
      setQueue((prev) =>
        prev.map((q) =>
          q.id === itemId ? { ...q, status: "done", result } : q,
        ),
      );
      setRebuiltMoovIds((prev) => ({ ...prev, [itemId]: true }));
      setStatusAnnouncement(
        `${brokenFile.name}: ${result.report.status.replace("_", " ")}.`,
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Reference repair failed";
      setRefErrors((prev) => ({ ...prev, [itemId]: message }));
      setStatusAnnouncement(`Reference repair failed for ${brokenFile.name}: ${message}`);
    } finally {
      setAttachingRefIds((prev) => ({ ...prev, [itemId]: false }));
    }
  }

  const recoverableItems = queue.filter(
    (item) =>
      item.status === "done" &&
      item.result &&
      item.result.report.status !== "unrecoverable",
  );

  async function onDownloadAllZip() {
    if (recoverableItems.length < 2) return;
    setIsBundlingZip(true);
    setZipError(null);
    try {
      const entries = recoverableItems.map((item) => ({
        name: `${item.result!.report.status === "healthy" ? "checked_" : "repaired_"}${item.file.name}`,
        blob: item.result!.repairedBlob,
      }));
      const { createStoredZipBlob } = await loadZipBundle();
      const zipBlob = await createStoredZipBlob(entries);
      triggerBlobDownload(zipBlob, "repaired_files.zip");
      setZipDownloaded(true);
      setStatusAnnouncement(
        `Downloaded ZIP with ${recoverableItems.length} files.`,
      );
      setTimeout(() => {
        setZipDownloaded(false);
      }, 2500);

      const anyRecovered = recoverableItems.some(
        (item) =>
          item.result!.report.status === "repaired" ||
          item.result!.report.status === "partially_repaired",
      );
      if (anyRecovered && !isSupporterAlready()) {
        const totalDuration = recoverableItems.reduce(
          (sum, item) => sum + item.result!.durationMs,
          0,
        );
        setSponsorContext({
          filename: "repaired_files.zip",
          recoveredPercentage: null,
          durationMs: totalDuration,
        });
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to bundle ZIP";
      setZipError(message);
      setStatusAnnouncement(`ZIP download failed: ${message}`);
    } finally {
      setIsBundlingZip(false);
    }
  }

  const isAnyProcessing = queue.some((item) => item.status === "processing");

  return (
    <section aria-label="Local file repair workspace" className="w-full max-w-3xl mx-auto">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {statusAnnouncement}
      </div>
      <m.div
        animate={{ scale: isDragging ? 1.012 : 1 }}
        transition={{ type: "spring", stiffness: 400, damping: 28 }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragEnter={warmRepairEngine}
        onPointerEnter={warmRepairEngine}
        onFocusCapture={warmRepairEngine}
        onDragLeave={(e) => {
          if (e.relatedTarget && e.currentTarget.contains(e.relatedTarget as Node)) {
            return;
          }
          setIsDragging(false);
        }}
        onDrop={onDrop}
        className={`relative rounded-md border-2 border-dashed p-4 sm:p-10 text-center transition-colors ${
          isDragging
            ? "border-emerald-500 bg-emerald-500/10 ring-4 ring-emerald-500/20"
            : "border-zinc-300 bg-white shadow-xs hover:border-emerald-500/60 dark:border-zinc-700 dark:bg-[#111113]"
        }`}
      >

        <div className="mx-auto mb-2 sm:mb-4 flex h-10 w-10 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
          {isAnyProcessing ? (
            <Loader2 className="h-5 w-5 sm:h-7 sm:w-7 animate-spin motion-reduce:animate-none" aria-hidden="true" />
          ) : (
            // Local-only repair: a hard drive, not a cloud, because nothing is uploaded.
            <HardDrive className="h-5 w-5 sm:h-7 sm:w-7" aria-hidden="true" />
          )}
        </div>

        <h2 className="text-base sm:text-xl font-semibold text-zinc-900 dark:text-zinc-100">
          {isAnyProcessing
            ? "Repairing files locally..."
            : targetFormatName
              ? `Select or drop ${targetFormatName} files`
              : "Select or drop corrupted files"}
        </h2>
        {targetFormatName && accept ? (
          <p className="mt-1 sm:mt-2 text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
            {`Accepts ${accept} files (or any supported format). Runs 100% locally in your browser.`}
          </p>
        ) : supportedFormatsLabel ? (
          <>
            {/* The full format list wraps to many lines on phones; keep it for larger screens. */}
            <p className="mt-1 text-xs text-zinc-600 sm:hidden dark:text-zinc-400">
              Any supported image, audio, video, document, or archive format.
            </p>
            <p className="mt-2 hidden text-sm text-zinc-600 sm:block dark:text-zinc-400">
              {`${supportedFormatsLabel}.`}
            </p>
          </>
        ) : (
          <p className="mt-1 sm:mt-2 text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
            Any supported image, audio, video, document, or archive format.
          </p>
        )}

        <div className="mt-3 sm:mt-6 flex flex-wrap items-center justify-center gap-3">
          <div className="relative inline-flex w-full sm:w-auto">
            <input
              ref={fileInputRef}
              id={inputId}
              type="file"
              multiple
              accept={accept}
              onChange={onInputChange}
              aria-label={targetFormatName ? `Choose ${targetFormatName} Files` : "Choose Files"}
              className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
            />
            <span
              aria-hidden="true"
              className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-md bg-emerald-700 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors peer-hover:bg-emerald-800 peer-active:bg-emerald-900 peer-focus-visible:ring-2 peer-focus-visible:ring-sky-500 peer-focus-visible:ring-offset-2"
            >
              <Wrench className="h-4 w-4" aria-hidden="true" />
              {targetFormatName ? `Choose ${targetFormatName} Files` : "Choose Files"}
            </span>
          </div>
        </div>

        <div className="mt-3 sm:mt-4 flex flex-wrap items-center justify-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-300">
          <span className="w-full text-xs text-zinc-500 sm:w-auto dark:text-zinc-400">
            {targetFormatName && defaultSample
              ? `No ${targetFormatName} file handy? Try a broken sample:`
              : "No file handy? Try a broken sample:"}
          </span>
          {(defaultSample
            ? [defaultSample]
            : (["jpeg", "png", "wav", "csv", "pdf"] as SampleKind[])
          ).map((kind) => {
            const SampleIcon =
              kind === "jpeg" || kind === "png" || kind === "webp" || kind === "gif" || kind === "bmp"
                ? ImageIcon
                : kind === "wav" || kind === "mp3"
                  ? FileAudio
                  : kind === "csv" || kind === "xlsx"
                    ? FileSpreadsheet
                    : FileText;
            return (
              <button
                key={kind}
                type="button"
                disabled={loadingSample}
                onClick={() => void enqueueSample(kind)}
                data-sample-chip={kind}
                className={`inline-flex min-h-[34px] items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-all active:scale-[0.98] disabled:opacity-50 sm:min-h-[30px] ${
                  defaultSample === kind
                    ? "border-emerald-500 bg-emerald-50 text-emerald-800 dark:border-emerald-400 dark:bg-emerald-950/60 dark:text-emerald-200"
                    : "border-zinc-200 bg-transparent text-zinc-700 hover:border-emerald-500 hover:bg-emerald-50/60 hover:text-emerald-700 dark:border-zinc-700 dark:text-zinc-300 dark:hover:border-emerald-400 dark:hover:bg-zinc-800 dark:hover:text-emerald-300"
                }`}
              >
                <SampleIcon className="h-3 w-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                {SAMPLE_LABELS[kind]}
              </button>
            );
          })}
        </div>

        {queue.length > 0 && (
          <div className="mt-4">
            <button
              type="button"
              onClick={scrollToResults}
              className="inline-flex min-h-[36px] items-center gap-2 rounded-full border border-emerald-300 bg-emerald-50 px-4 py-1.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
            >
              {isAnyProcessing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                  <span>
                    Inspecting {queue.length} file{queue.length === 1 ? "" : "s"}… View below ↓
                  </span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  <span>
                    {queue.length} file{queue.length === 1 ? "" : "s"} ready — View results below ↓
                  </span>
                </>
              )}
            </button>
          </div>
        )}

        <div className="mt-4 sm:mt-5 flex flex-col items-center gap-1.5">
          <div className="inline-flex items-center gap-2 rounded-full bg-zinc-100 dark:bg-zinc-800 px-3 py-1 text-xs font-medium text-zinc-700 sm:px-3.5 sm:py-1.5 dark:text-zinc-300">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 sm:h-4 sm:w-4 dark:text-emerald-400" aria-hidden="true" />
            <span>Rust + WebAssembly • 0 bytes uploaded</span>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Large files over 150 MB may run slowly on mobile.
          </p>
          <details className="group text-xs text-zinc-500 dark:text-zinc-400">
            <summary className="cursor-pointer list-none underline decoration-dotted underline-offset-2 hover:text-zinc-700 dark:hover:text-zinc-200">
              How large files are handled
            </summary>
            <p className="mt-1 max-w-sm">
              WAV, WebP, BMP, GIF, PDF, MP4, MOV &amp; M4A files are streamed in chunks with{" "}
              <code className="font-mono">File.slice()</code>; other formats are
              loaded fully into browser memory.
            </p>
          </details>
        </div>
      </m.div>

      {queue.length > 0 && (
        <div ref={resultsRef} className="mt-6 scroll-mt-20 space-y-4">
          <AnimatePresence initial={false}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              {queue.length} file{queue.length === 1 ? "" : "s"} in session
            </p>
            <div className="flex items-center gap-2">
              {recoverableItems.length >= 2 && (
                <button
                  type="button"
                  disabled={isBundlingZip}
                  onClick={() => void onDownloadAllZip()}
                  className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  {zipDownloaded ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Downloaded ✓
                    </>
                  ) : (
                    <>
                      <Archive className="h-4 w-4" aria-hidden="true" />
                      {isBundlingZip
                        ? "Packaging ZIP..."
                        : `Download All Repaired (${recoverableItems.length})`}
                    </>
                  )}
                </button>
              )}
              <button
                type="button"
                disabled={isAnyProcessing}
                onClick={() => {
                  setQueue([]);
                  setZipError(null);
                  setStatusAnnouncement("Cleared session results.");
                }}
                className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:bg-[#111113] dark:text-zinc-300"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Clear
              </button>
            </div>
          </div>
          {zipError && (
            <p
              role="alert"
              className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
            >
              ZIP download failed: {zipError}
            </p>
          )}

          {queue.map((item) => {
            if (item.status === "pending" || item.status === "processing") {
              return (
                <div
                  key={item.id}
                  className="relative overflow-hidden rounded-md border border-zinc-200 bg-white p-4 sm:p-5 dark:border-zinc-800 dark:bg-[#111113]"
                >
                  {item.status === "processing" && (
                    <div
                      aria-hidden="true"
                      className="animate-scanner-sweep pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-emerald-500/15 to-transparent"
                    />
                  )}
                  <div className="relative flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <Loader2
                        className={`h-5 w-5 shrink-0 text-emerald-600 ${
                          item.status === "processing" ? "animate-spin motion-reduce:animate-none" : "opacity-40"
                        }`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="min-w-0 break-all text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                          {item.file.name}
                        </p>
                        <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                          {formatBytes(item.file.size)} •{" "}
                          {item.status === "processing"
                            ? "Running WASM Pipeline..."
                            : "Queued"}
                        </p>
                      </div>
                    </div>
                  </div>
                  {item.status === "processing" && (
                    <ol className="relative mt-3 grid grid-cols-3 gap-2 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                      <li className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 font-semibold text-emerald-800 dark:text-emerald-300">
                        1. Reading Local Bytes
                      </li>
                      <li className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 font-semibold text-emerald-800 dark:text-emerald-300">
                        2. Rebuilding Structure
                      </li>
                      <li className="rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 dark:border-zinc-800 dark:bg-zinc-900">
                        3. Verifying Decode
                      </li>
                    </ol>
                  )}
                </div>
              );
            }

            if (item.status === "error") {
              return (
                <div
                  key={item.id}
                  role="alert"
                  className="flex items-start justify-between gap-3 rounded-md border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <FileWarning className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="min-w-0 break-all font-semibold">{item.file.name}</p>
                      <p className="mt-0.5 text-xs">{item.error}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setQueue((prev) => prev.filter((q) => q.id !== item.id))
                    }
                    aria-label={`Remove ${item.file.name} from session`}
                    className="rounded-md border border-rose-200 p-2 text-rose-500 hover:bg-rose-100 hover:text-rose-700 dark:border-rose-800 dark:hover:bg-rose-900/60 dark:hover:text-rose-200"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              );
            }

            const result = item.result!;
            const { report } = result;
            const decodeBadge = formatDecodeBadge(result);
            const showSupportBanner =
              report.status === "repaired" ||
              report.status === "partially_repaired";

            const statusLabel =
              report.status === "healthy"
                ? "No Header Issues Found"
                : report.status === "repaired"
                  ? "Repaired"
                  : report.status === "partially_repaired"
                    ? report.recoveredPercentage !== null
                      ? `Partially Repaired (${Math.round(report.recoveredPercentage)}%)`
                      : "Partially Repaired"
                    : "Unrecoverable";

            const showReferencePrompt =
              (report.detectedFormat === "mp4" ||
                report.detectedFormat === "mov" ||
                report.detectedFormat === "m4a") &&
              report.issuesFound.some((i) => i.includes("moov")) &&
              report.status !== "repaired" &&
              !rebuiltMoovIds[item.id];
            const isAttachingRef = Boolean(attachingRefIds[item.id]);
            const refError = refErrors[item.id];
            const refInputId = `ref-video-${item.id}`;

            return (
              <m.div
                key={item.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
                className="rounded-md border border-zinc-200 bg-white p-4 sm:p-6 shadow-sm dark:border-zinc-800 dark:bg-[#111113]"
              >
                {/* 1. Verdict */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex min-w-0 items-center gap-3">
                    {report.status === "repaired" && (
                      <CheckCircle2
                        className="h-6 w-6 shrink-0 text-emerald-600 dark:text-emerald-400"
                        aria-hidden="true"
                      />
                    )}
                    {report.status === "partially_repaired" && (
                      <AlertTriangle
                        className="h-6 w-6 shrink-0 text-amber-500"
                        aria-hidden="true"
                      />
                    )}
                    {report.status === "healthy" && (
                      <Info
                        className="h-6 w-6 shrink-0 text-sky-600 dark:text-sky-400"
                        aria-hidden="true"
                      />
                    )}
                    {report.status === "unrecoverable" && (
                      <XCircle
                        className="h-6 w-6 shrink-0 text-rose-600 dark:text-rose-400"
                        aria-hidden="true"
                      />
                    )}
                    <div className="min-w-0">
                      <h3 className="min-w-0 break-all font-semibold text-zinc-900 dark:text-zinc-100">
                        {item.file.name}
                      </h3>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        Format:{" "}
                        <span className="font-mono uppercase">
                          {report.detectedFormat}
                        </span>{" "}
                        • Verdict:{" "}
                        <m.span
                          initial={{ scale: 0.92 }}
                          animate={{ scale: 1 }}
                          transition={{ type: "spring", stiffness: 400, damping: 24 }}
                          className="ml-0.5 inline-block font-semibold text-zinc-900 dark:text-zinc-100"
                        >
                          {statusLabel}
                        </m.span>{" "}
                        • <span className="font-mono"><CountUpNumber value={result.durationMs} /> ms</span> (
                        <Link
                          href="/changelog"
                          className="underline-offset-2 hover:text-emerald-700 hover:underline dark:hover:text-emerald-400"
                        >
                          WASM v{result.engineVersion}
                        </Link>
                        )
                      </p>
                      {decodeBadge && (
                        <p
                          className={`mt-1 inline-block rounded-md px-2 py-0.5 text-xs font-medium ${
                            decodeBadge.tone === "good"
                              ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                              : "bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
                          }`}
                        >
                          {decodeBadge.label}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {report.status !== "unrecoverable" && (
                      <button
                        type="button"
                        onClick={() => onDownloadItem(item)}
                        className={`inline-flex min-h-[40px] items-center gap-2 rounded-md px-4 py-2 text-sm font-semibold text-white transition-colors ${
                          downloadedIds[item.id]
                            ? "bg-emerald-800 hover:bg-emerald-900"
                            : "bg-emerald-700 hover:bg-emerald-800"
                        }`}
                      >
                        {downloadedIds[item.id] ? (
                          <>
                            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                            Downloaded ✓
                          </>
                        ) : (
                          <>
                            <Download className="h-4 w-4" aria-hidden="true" />
                            {report.status === "healthy"
                              ? `Download Checked (${formatBytes(report.repairedSize)})`
                              : `Download Repaired (${formatBytes(report.repairedSize)})`}
                          </>
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setQueue((prev) => prev.filter((q) => q.id !== item.id))
                      }
                      aria-label={`Remove ${item.file.name} from session`}
                      className="rounded-md border border-zinc-200 p-2 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-700 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* 2. What We Fixed / Why Not Repaired */}
                <div
                  className={`mt-4 rounded-md p-3 text-xs ${
                    report.status === "unrecoverable"
                      ? "bg-rose-50 text-rose-900 dark:bg-rose-950/30 dark:text-rose-200"
                      : "bg-sky-50 text-sky-900 dark:bg-sky-950/30 dark:text-sky-200"
                  }`}
                >
                  <p className="font-semibold">
                    {report.detectedFormat === "unknown"
                      ? `This file type isn't supported yet (${item.file.name.split(".").pop()?.toUpperCase() || "UNKNOWN"}).`
                      : renderInlineCode(report.plainSummary)}
                  </p>
                  {report.detectedFormat === "unknown" && (
                    <p className="mt-1">
                      Need support for this format?{" "}
                      <a
                        href="https://github.com/e-aravinthkumar/repairanyfile/issues"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline font-medium"
                      >
                        Request it on GitHub
                      </a>
                      .
                    </p>
                  )}
                  {report.notes && report.notes.length > 0 && (
                    <ul className="mt-1.5 list-disc pl-4 space-y-0.5">
                      {report.notes.map((note) => (
                        <li key={note}>{renderInlineCode(note)}</li>
                      ))}
                    </ul>
                  )}
                  {(report.status === "unrecoverable" ||
                    report.status === "partially_repaired") &&
                    report.detectedFormat !== "unknown" && (
                      <ReportBrokenFileLink file={item.file} report={report} />
                    )}
                </div>

                {showReferencePrompt && (
                  <div className="mt-3 rounded-md border border-emerald-200 bg-emerald-50/70 p-3 text-xs dark:border-emerald-900/50 dark:bg-emerald-950/30">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-emerald-900 dark:text-emerald-200">
                          {report.detectedFormat === "m4a"
                            ? "Have a working M4A recording from the same device or app?"
                            : "Have a working video from the same camera or OBS profile?"}
                        </p>
                        <p className="mt-0.5 text-emerald-800 dark:text-emerald-300">
                          {report.detectedFormat === "m4a"
                            ? "Select a healthy reference M4A/M4B recording to rebuild the missing "
                            : "Select a healthy reference MP4/MOV to rebuild the missing "}
                          <code className="font-mono">moov</code> index locally.
                        </p>
                      </div>
                      <div className="relative shrink-0">
                        <input
                          id={refInputId}
                          type="file"
                          disabled={isAttachingRef}
                          accept={
                            report.detectedFormat === "m4a"
                              ? "audio/mp4,.m4a,.m4b"
                              : "video/mp4,video/quicktime,.mp4,.mov"
                          }
                          aria-label={
                            report.detectedFormat === "m4a"
                              ? "Select Reference Audio"
                              : "Select Reference Video"
                          }
                          className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 disabled:cursor-wait"
                          onChange={(e) => {
                            const refFile = e.target.files?.[0];
                            e.target.value = "";
                            if (refFile) {
                              void onAttachReferenceVideo(
                                item.id,
                                item.file,
                                refFile,
                              );
                            }
                          }}
                        />
                        <span
                          aria-hidden="true"
                          className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md bg-emerald-700 px-3 py-1.5 font-semibold text-white peer-hover:bg-emerald-800 peer-focus-visible:ring-2 peer-focus-visible:ring-sky-500 peer-focus-visible:ring-offset-2 ${
                            isAttachingRef ? "opacity-60" : ""
                          }`}
                        >
                          {isAttachingRef ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                          ) : (
                            <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          {isAttachingRef
                            ? "Rebuilding moov..."
                            : report.detectedFormat === "m4a"
                              ? "Select Reference Audio"
                              : "Select Reference Video"}
                        </span>
                      </div>
                    </div>
                    {refError && (
                      <p
                        role="alert"
                        className="mt-2 rounded-md bg-rose-50 px-2.5 py-1.5 text-rose-800 dark:bg-rose-950/40 dark:text-rose-200"
                      >
                        {refError}
                      </p>
                    )}
                  </div>
                )}

                {report.status === "unrecoverable" && report.detectedFormat !== "unknown" && (
                  <div className="mt-3 rounded-md bg-rose-50 p-3 text-xs text-rose-900 dark:bg-rose-950/30 dark:text-rose-200">
                    <p className="font-medium">
                      Next steps: If the file came from an SD card or camera, avoid writing new data to that drive and try desktop recovery tools (e.g. PhotoRec or FFmpeg).
                    </p>
                    {FIX_ISSUE_PAGES.filter((g) => g.formatSlug === report.detectedFormat)
                      .slice(0, 2)
                      .map((guide) => (
                        <Link
                          key={guide.slug}
                          href={`/fix/${guide.slug}`}
                          className="mt-1 mr-3 inline-block font-semibold underline underline-offset-2 hover:text-rose-700 dark:hover:text-rose-100"
                        >
                          Read guide: {guide.headline} →
                        </Link>
                      ))}
                  </div>
                )}

                {/* 3. Technical Log (Collapsed) */}
                {(report.issuesFound.length > 0 ||
                  report.actionsTaken.length > 0) && (
                  <details className="mt-3 rounded-md border border-zinc-200 px-3.5 py-2.5 text-xs dark:border-zinc-800">
                    <summary className="flex cursor-pointer items-center justify-between font-mono font-medium text-zinc-600 dark:text-zinc-400">
                      <span>
                        Technical Log (<CountUpNumber value={report.issuesFound.length} /> issue
                        {report.issuesFound.length === 1 ? "" : "s"},{" "}
                        {report.actionsTaken.length} action
                        {report.actionsTaken.length === 1 ? "" : "s"} •{" "}
                        <CountUpNumber value={result.durationMs} /> ms)
                      </span>
                    </summary>
                    <div className="mt-2 flex justify-end">
                      <button
                        type="button"
                        onClick={async () => {
                          const logText = [
                            `File: ${item.file.name}`,
                            `Format: ${report.detectedFormat} | Status: ${report.status} | Time: ${result.durationMs} ms`,
                            ...report.issuesFound.map((x) => `ISSUE: ${stripInlineCode(x)}`),
                            ...report.actionsTaken.map((x) => `ACTION: ${stripInlineCode(x)}`),
                          ].join("\n");
                          try {
                            await navigator.clipboard.writeText(logText);
                            toast.success("Technical log copied");
                          } catch {
                            // Ignore clipboard errors
                          }
                        }}
                        className="inline-flex min-h-[32px] items-center gap-1 rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 font-mono text-xs font-medium text-zinc-700 hover:border-emerald-500 hover:text-emerald-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                      >
                        <Copy className="h-3 w-3" aria-hidden="true" />
                        Copy Log
                      </button>
                    </div>
                    {report.issuesFound.length > 0 && (
                      <div className="mt-2">
                        <p className="font-semibold text-amber-800 dark:text-amber-300">
                          Issues Detected
                        </p>
                        <ul className="mt-1 list-disc pl-4 space-y-0.5 text-zinc-600 dark:text-zinc-300">
                          {report.issuesFound.map((issue) => (
                            <li key={issue}>{renderInlineCode(issue)}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {report.actionsTaken.length > 0 && (
                      <div className="mt-2">
                        <p className="font-semibold text-emerald-800 dark:text-emerald-300">
                          Actions Taken
                        </p>
                        <ul className="mt-1 list-disc pl-4 space-y-0.5 text-zinc-600 dark:text-zinc-300">
                          {report.actionsTaken.map((action) => (
                            <li key={action}>{renderInlineCode(action)}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </details>
                )}

                {report.status !== "unrecoverable" && (
                  <PreviewPanel
                    format={report.detectedFormat}
                    blob={result.repairedBlob}
                    filename={item.file.name}
                    afterProbe={result.afterProbe}
                    isHealthy={report.status === "healthy"}
                  />
                )}

                {showSupportBanner && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-zinc-200 border-l-4 border-l-emerald-500 bg-white px-4 py-3 text-xs dark:border-zinc-800 dark:border-l-emerald-500 dark:bg-[#111113]">
                    <span className="text-zinc-700 dark:text-zinc-300">
                      Recovered locally with 0 bytes uploaded. Optional sponsorship helps keep RepairAnyFile free.
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setSponsorContext({
                          filename: item.file.name,
                          recoveredPercentage: report.recoveredPercentage,
                          durationMs: result.durationMs,
                        })
                      }
                      className="press-card inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-emerald-700 bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700 dark:border-emerald-500 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                    >
                      <HeartHandshake className="h-3.5 w-3.5" aria-hidden="true" />
                      Sponsor
                    </button>
                  </div>
                )}
              </m.div>
            );
          })}
          </AnimatePresence>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-dashed border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-[#111113]/50">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[40px] w-full sm:w-auto items-center justify-center gap-2 rounded-md border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 hover:border-emerald-500 hover:text-emerald-700 dark:border-zinc-700 dark:bg-[#111113] dark:text-zinc-200"
            >
              <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
              + Repair Another File
            </button>
            {recoverableItems.length >= 2 && (
              <button
                type="button"
                disabled={isBundlingZip}
                onClick={() => void onDownloadAllZip()}
                className="inline-flex min-h-[40px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-md bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
              >
                {zipDownloaded ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Downloaded ✓
                  </>
                ) : (
                  <>
                    <Archive className="h-4 w-4" aria-hidden="true" />
                    {isBundlingZip
                      ? "Packaging ZIP..."
                      : `Download All Repaired (${recoverableItems.length})`}
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      )}

      {sponsorContext && (
        <SponsorDialog
          open={true}
          onClose={() => setSponsorContext(null)}
          filename={sponsorContext.filename}
          recoveredPercentage={sponsorContext.recoveredPercentage}
          durationMs={sponsorContext.durationMs}
        />
      )}
    </section>
  );
}
