import { Download, Laptop, Server, ShieldCheck } from "lucide-react";

export function BrokenIndexDiagram() {
  return (
    <figure className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
        Why Corrupted Files Are Usually Recoverable
      </h3>
      <div className="mt-4 overflow-x-auto">
        <svg
          viewBox="0 0 680 120"
          className="h-auto w-full min-w-[440px]"
          role="img"
          aria-label="File structure diagram from byte 0 to end of file showing file info, broken index highlighted, and intact user data as the largest block"
        >
          <text x="8" y="20" className="fill-slate-500 dark:fill-slate-400 text-[11px] font-mono">
            byte 0
          </text>
          <text
            x="672"
            y="20"
            textAnchor="end"
            className="fill-slate-500 dark:fill-slate-400 text-[11px] font-mono"
          >
            end of file
          </text>

          {/* Block 1: File Info */}
          <rect
            x="8"
            y="32"
            width="108"
            height="54"
            rx="8"
            className="fill-slate-100 stroke-slate-300 dark:fill-slate-800 dark:stroke-slate-700"
            strokeWidth="1.5"
          />
          <text
            x="62"
            y="56"
            textAnchor="middle"
            className="fill-slate-800 text-[12px] font-semibold dark:fill-slate-100"
          >
            File Info
          </text>
          <text
            x="62"
            y="73"
            textAnchor="middle"
            className="fill-slate-500 text-[10px] dark:fill-slate-400"
          >
            Header / Magic
          </text>

          {/* Block 2: Broken Index */}
          <rect
            x="124"
            y="32"
            width="136"
            height="54"
            rx="8"
            className="fill-rose-50 stroke-rose-500 dark:fill-rose-950/50 dark:stroke-rose-400"
            strokeWidth="2"
            strokeDasharray="5 3"
          />
          <text
            x="192"
            y="56"
            textAnchor="middle"
            className="fill-rose-700 text-[12px] font-bold dark:fill-rose-300"
          >
            Broken Index
          </text>
          <text
            x="192"
            y="73"
            textAnchor="middle"
            className="fill-rose-600 text-[10px] dark:fill-rose-400"
          >
            xref / moov / CRC
          </text>

          {/* Block 3: Your Data (Largest) */}
          <rect
            x="268"
            y="32"
            width="404"
            height="54"
            rx="8"
            className="fill-emerald-50 stroke-emerald-500 dark:fill-emerald-950/40 dark:stroke-emerald-500"
            strokeWidth="1.5"
          />
          <text
            x="470"
            y="56"
            textAnchor="middle"
            className="fill-emerald-900 text-[13px] font-bold dark:fill-emerald-200"
          >
            Your Data (Intact Payload — Largest Block)
          </text>
          <text
            x="470"
            y="73"
            textAnchor="middle"
            className="fill-emerald-700 text-[10px] dark:fill-emerald-400"
          >
            Pixels, audio samples, video frames, text, or archived entries
          </text>

          {/* Repair arrow note */}
          <text
            x="192"
            y="107"
            textAnchor="middle"
            className="fill-emerald-700 text-[10px] font-semibold dark:fill-emerald-400"
          >
            ↑ Rebuilt locally by WASM
          </text>
        </svg>
      </div>
      <figcaption className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
        Every file is mostly your data wrapped around a small index. Corruption
        usually breaks the small index, not your data. RepairAnyFile rebuilds
        that structure locally.
      </figcaption>
    </figure>
  );
}

export function WhereFileGoesDiagram() {
  return (
    <figure className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
        Where Your File Goes
      </h3>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            RepairAnyFile — In Your Browser
          </div>
          <ol className="mt-3 space-y-2 text-xs text-emerald-950 dark:text-emerald-100">
            <li className="flex items-center gap-2">
              <span className="rounded bg-white/80 px-2 py-0.5 font-mono font-semibold dark:bg-slate-900">
                1. Your Disk
              </span>
              <span aria-hidden="true">→</span>
              <span>Selected via browser</span>
            </li>
            <li className="flex items-center gap-2">
              <span className="rounded bg-white/80 px-2 py-0.5 font-mono font-semibold dark:bg-slate-900">
                2. Browser Memory (WASM)
              </span>
              <span aria-hidden="true">→</span>
              <span>Repaired locally</span>
            </li>
            <li className="flex items-center gap-2">
              <span className="rounded bg-white/80 px-2 py-0.5 font-mono font-semibold dark:bg-slate-900">
                3. Back to Your Disk
              </span>
              <span aria-hidden="true">•</span>
              <span className="font-semibold">0 bytes leave your device</span>
            </li>
          </ol>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">
            <Server className="h-4 w-4 shrink-0" aria-hidden="true" />
            Typical Upload Tools
          </div>
          <ol className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-400">
            <li className="flex items-center gap-2">
              <Laptop className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Your Disk → Uploaded to External Server</span>
            </li>
            <li className="flex items-center gap-2">
              <Server className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Stored &amp; processed remotely (often with MB/daily limits)</span>
            </li>
            <li className="flex items-center gap-2">
              <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Sent back over the internet after paywall or queue</span>
            </li>
          </ol>
        </div>
      </div>
      <figcaption className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
        RepairAnyFile processes files exclusively in local browser memory with zero network uploads, unlike server-based repair tools.
      </figcaption>
    </figure>
  );
}
