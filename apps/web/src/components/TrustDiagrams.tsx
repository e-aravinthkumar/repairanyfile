"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, CloudOff, Laptop, Play, RotateCcw, ShieldCheck } from "lucide-react";

type SegmentKey = "header" | "index" | "payload";

const SEGMENT_DETAILS: Record<
  SegmentKey,
  { label: string; bytes: string; description: string; fixedDescription: string }
> = {
  header: {
    label: "File Info (Header)",
    bytes: "Bytes 0x0000 – 0x0040",
    description:
      "Stores magic signatures (e.g. FF D8 FF, %PDF-, RIFF), dimensions, or sample rates. If corrupted, apps immediately report 'unsupported format'.",
    fixedDescription:
      "Magic signatures and header bounds are validated and restored cleanly without touching your underlying data.",
  },
  index: {
    label: "Broken Index / Trailer",
    bytes: "Tail / Directory Offsets",
    description:
      "ZIP Central Directory, MP4 moov atom, PDF xref table, or JPEG EOI/DHT. When a download or recording crashes, this index is missing or out of bounds.",
    fixedDescription:
      "Rebuilt locally in WebAssembly by scanning intact headers, objects, or frames from byte 0—turning an unreadable file back into a standard container.",
  },
  payload: {
    label: "Your Data (Pixels / Audio / Text)",
    bytes: "95%+ of Total File Size",
    description:
      "Your actual compressed photos, audio samples, video frames, or XML documents. Almost always 100% intact on disk even when the file refuses to open.",
    fixedDescription:
      "Preserved bit-for-bit without lossy re-encoding or uploading a single byte to any external server.",
  },
};

/**
 * Interactive diagram showing why a broken header/index prevents opening
 * while the payload survives, plus a "Simulate Repair" scanline demo.
 */
export function FileAnatomyDiagram() {
  const [selected, setSelected] = useState<SegmentKey>("index");
  const [simState, setSimState] = useState<"broken" | "scanning" | "repaired">("broken");

  useEffect(() => {
    if (simState !== "scanning") return;
    const timer = window.setTimeout(() => setSimState("repaired"), 1200);
    return () => window.clearTimeout(timer);
  }, [simState]);

  const active = SEGMENT_DETAILS[selected];

  return (
    <figure
      aria-label="Diagram showing that corruption usually affects only the small header or index, leaving your data intact"
      className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 dark:border-zinc-800 dark:bg-[#111113]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
            Inside a Corrupted File (Byte 0 → End of File)
          </p>
          <p className="font-mono text-xs text-zinc-600 dark:text-zinc-400">
            Click any segment to inspect • Click Simulate Repair
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setSimState((s) => (s === "repaired" ? "broken" : "scanning"))
          }
          disabled={simState === "scanning"}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-900 transition-colors hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-800 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:border-emerald-500 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300"
        >
          {simState === "repaired" ? (
            <>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Demo
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              {simState === "scanning" ? "Rebuilding..." : "Simulate Repair"}
            </>
          )}
        </button>
      </div>

      {/* Interactive Structural Bar */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
        <button
          type="button"
          onClick={() => setSelected("header")}
          onMouseEnter={() => setSelected("header")}
          className={`sm:col-span-3 flex flex-col items-start justify-center rounded-xl border p-3 text-left transition-all ${
            selected === "header"
              ? "border-blue-500 bg-blue-500/10 ring-2 ring-blue-500/20"
              : "border-zinc-200 bg-zinc-50 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/60"
          }`}
        >
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            0x00 Header
          </span>
          <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
            File Info
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSelected("index")}
          onMouseEnter={() => setSelected("index")}
          className={`relative overflow-hidden sm:col-span-3 flex flex-col items-start justify-center rounded-xl border p-3 text-left transition-all ${
            simState === "repaired"
              ? "border-emerald-500 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200"
              : "border-dashed border-rose-500 bg-rose-500/10 text-rose-900 dark:text-rose-200"
          } ${selected === "index" ? "ring-2 ring-emerald-500/25" : ""}`}
        >
          {simState === "scanning" && (
            <span
              aria-hidden="true"
              className="animate-scanner-sweep pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-emerald-400/40 to-transparent"
            />
          )}
          <span className="relative font-mono text-[11px] font-semibold uppercase tracking-wider">
            {simState === "repaired" ? "✓ Rebuilt Locally" : "⚠ Broken Index"}
          </span>
          <span className="relative text-xs font-semibold">
            {simState === "repaired" ? "Valid Container" : "Missing / Corrupt"}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSelected("payload")}
          onMouseEnter={() => setSelected("payload")}
          className={`sm:col-span-6 flex flex-col items-start justify-center rounded-xl border p-3 text-left transition-all ${
            selected === "payload"
              ? "border-emerald-500 bg-emerald-500/10 ring-2 ring-emerald-500/20"
              : "border-emerald-500/30 bg-emerald-500/5 hover:border-emerald-500/60"
          }`}
        >
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            95%+ Payload Intact
          </span>
          <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
            Your Data (Pixels / Audio / Rows)
          </span>
        </button>
      </div>

      {/* Explanation Card */}
      <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900/50">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold text-zinc-950 dark:text-zinc-50">
            {active.label}
          </p>
          <span className="font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
            {active.bytes}
          </span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
          {simState === "repaired" ? active.fixedDescription : active.description}
        </p>
      </div>

      <figcaption className="sr-only">
        Interactive diagram illustrating how RepairAnyFile rebuilds broken container headers and indices locally while leaving intact payload data untouched.
      </figcaption>
    </figure>
  );
}

/**
 * Side-by-side animated SVG flow comparing local WebAssembly execution vs. cloud uploaders.
 */
export function WhereFileGoesDiagram() {
  return (
    <figure className="grid gap-4 md:grid-cols-2">
      {/* Local WebAssembly Flow */}
      <div className="space-y-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-5 dark:bg-emerald-950/20">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <p className="text-sm font-bold text-emerald-950 dark:text-emerald-100">
              RepairAnyFile (100% In-Browser)
            </p>
          </div>
          <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
            0 B Uploaded
          </span>
        </div>

        <svg
          viewBox="0 0 360 88"
          role="img"
          aria-label="Tight local browser loop: Your File goes directly to local WebAssembly Worker and downloads back to your device with zero server upload"
          className="h-auto w-full"
        >
          <rect x="6" y="18" width="96" height="52" rx="10" className="fill-white stroke-emerald-500/50 dark:fill-[#111113]" strokeWidth="1.5" />
          <text x="54" y="42" textAnchor="middle" className="fill-zinc-900 dark:fill-zinc-100 text-[11px] font-semibold">
            Your File
          </text>
          <text x="54" y="57" textAnchor="middle" className="fill-zinc-500 dark:fill-zinc-400 text-[9px]">
            On Device
          </text>

          <path
            d="M 102 36 H 254"
            fill="none"
            className="stroke-emerald-500 animate-svg-flow"
            strokeWidth="2"
          />
          <path
            d="M 254 52 H 102"
            fill="none"
            className="stroke-emerald-500 animate-svg-flow"
            strokeWidth="2"
          />

          <rect x="256" y="18" width="98" height="52" rx="10" className="fill-emerald-600" />
          <text x="305" y="42" textAnchor="middle" className="fill-white text-[11px] font-semibold">
            Local WASM
          </text>
          <text x="305" y="57" textAnchor="middle" className="fill-emerald-100 text-[9px]">
            Browser RAM
          </text>
        </svg>

        <div className="flex items-center gap-2 text-xs text-emerald-900 dark:text-emerald-200">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <span>Works offline after initial page load; zero server queue.</span>
        </div>
      </div>

      {/* Typical Cloud Uploader Flow */}
      <div className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-[#111113]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CloudOff className="h-4 w-4 text-rose-500" aria-hidden="true" />
            <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              Typical Cloud Repair Sites
            </p>
          </div>
          <span className="rounded-full bg-rose-500/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-rose-700 dark:text-rose-300">
            Slow &amp; Exposed
          </span>
        </div>

        <svg
          viewBox="0 0 360 88"
          role="img"
          aria-label="Slow external round-trip: file is uploaded over the internet to a remote server before downloading back"
          className="h-auto w-full"
        >
          <rect x="6" y="18" width="96" height="52" rx="10" className="fill-zinc-50 stroke-zinc-300 dark:fill-zinc-900 dark:stroke-zinc-700" strokeWidth="1.5" />
          <text x="54" y="42" textAnchor="middle" className="fill-zinc-900 dark:fill-zinc-100 text-[11px] font-semibold">
            Your File
          </text>
          <text x="54" y="57" textAnchor="middle" className="fill-zinc-500 dark:fill-zinc-400 text-[9px]">
            Upload Wait
          </text>

          <path
            d="M 102 36 H 254"
            fill="none"
            className="stroke-rose-400 animate-svg-flow-slow"
            strokeWidth="2"
          />
          <path
            d="M 254 52 H 102"
            fill="none"
            className="stroke-zinc-400 animate-svg-flow-slow"
            strokeWidth="2"
          />

          <rect x="256" y="18" width="98" height="52" rx="10" className="fill-zinc-100 stroke-rose-400/60 dark:fill-zinc-900" strokeWidth="1.5" />
          <text x="305" y="42" textAnchor="middle" className="fill-zinc-900 dark:fill-zinc-100 text-[11px] font-semibold">
            Remote Cloud
          </text>
          <text x="305" y="57" textAnchor="middle" className="fill-rose-600 dark:fill-rose-400 text-[9px]">
            Paywall / Logs
          </text>
        </svg>

        <div className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
          <Laptop className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Uploads private photos/docs, adds size caps and paywalls.</span>
        </div>
      </div>

      <figcaption className="sr-only">
        Comparison between RepairAnyFile local WebAssembly processing and traditional cloud upload repair tools.
      </figcaption>
    </figure>
  );
}
