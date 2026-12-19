import Link from "next/link";
import { ShieldCheck } from "lucide-react";

interface InspectionTagProps {
  engine: string;
  lastTested?: string;
  modeLabel?: string;
}

export function InspectionTag({
  engine,
  lastTested = "2026-12-19",
  modeLabel = "Local WASM",
}: InspectionTagProps) {
  return (
    <section
      aria-label="Local engine inspection tag"
      className="mx-auto mt-6 max-w-3xl rounded-xl border border-zinc-200 border-l-4 border-l-emerald-500 bg-white p-4 dark:border-zinc-800 dark:bg-[#111113]"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Inspection Tag · Verified Locally
        </span>
        <Link
          href="/verify"
          className="font-mono text-[11px] font-medium text-emerald-700 hover:underline dark:text-emerald-400"
        >
          Verify in DevTools →
        </Link>
      </div>

      <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-lg border border-zinc-200/80 bg-zinc-50 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900/60">
          <dt className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Engine
          </dt>
          <dd className="mt-0.5 truncate font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-100">
            {engine}
          </dd>
        </div>

        <div className="rounded-lg border border-zinc-200/80 bg-zinc-50 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900/60">
          <dt className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Last Tested
          </dt>
          <dd className="mt-0.5 font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-100">
            {lastTested}
          </dd>
        </div>

        <div className="rounded-lg border border-zinc-200/80 bg-zinc-50 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900/60">
          <dt className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Network Upload
          </dt>
          <dd className="mt-0.5 font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            0 bytes
          </dd>
        </div>

        <div className="rounded-lg border border-zinc-200/80 bg-zinc-50 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900/60">
          <dt className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Execution
          </dt>
          <dd className="mt-0.5 font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-100">
            {modeLabel}
          </dd>
        </div>
      </dl>
    </section>
  );
}
