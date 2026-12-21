"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArrowDown, ArrowLeft, Star, Upload } from "lucide-react";
import {
  useLocalWorkspace,
  type WorkspaceEntry,
} from "@/hooks/useLocalWorkspace";

interface PageWorkspaceActionsProps {
  entry: WorkspaceEntry;
  repairTargetId?: string;
  repairLabel?: string;
  relatedHref?: string;
  relatedLabel?: string;
  parentHref?: string;
  parentLabel?: string;
}

export function PageWorkspaceActions({
  entry,
  repairTargetId,
  repairLabel = "Select file to repair",
  relatedHref,
  relatedLabel = "Related",
  parentHref,
  parentLabel,
}: PageWorkspaceActionsProps) {
  const { trackRecent, toggleFavorite, isFavorite, hydrated } =
    useLocalWorkspace();
  const { href, title, kind, category } = entry;
  const saved = hydrated && isFavorite(href);

  useEffect(() => {
    trackRecent({ href, title, kind, category });
  }, [href, title, kind, category, trackRecent]);

  const handleJumpToRepair = () => {
    if (!repairTargetId) return;
    const container = document.getElementById(repairTargetId);
    if (!container) return;
    container.scrollIntoView({ behavior: "smooth", block: "start" });
    // Focus the dropzone's own file input (first one: the reference-clip input
    // only appears later inside results), so the label shows its focus ring
    // and Enter/Space opens the picker.
    const fileInput = container.querySelector<HTMLInputElement>(
      'input[type="file"]',
    );
    if (fileInput) {
      window.setTimeout(() => fileInput.focus({ preventScroll: true }), 280);
    }
  };

  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      {repairTargetId && (
        <button
          type="button"
          onClick={handleJumpToRepair}
          className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-md border border-emerald-800 bg-emerald-700 px-4 text-xs font-semibold text-white shadow-[2px_2px_0_0_#064e3b] transition-all hover:bg-emerald-800 active:translate-x-[1px] active:translate-y-[1px] active:shadow-none sm:h-8 sm:w-auto"
        >
          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
          {repairLabel}
        </button>
      )}

      <button
        type="button"
        onClick={() => toggleFavorite({ href, title, kind, category })}
        aria-pressed={saved}
        className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-all active:translate-x-[1px] active:translate-y-[1px] ${
          saved
            ? "border-amber-500/50 bg-amber-500/10 text-amber-800 shadow-[2px_2px_0_0_#f59e0b] dark:text-amber-200"
            : "border-zinc-300 bg-white text-zinc-700 hover:border-zinc-900 hover:text-zinc-950 hover:shadow-[2px_2px_0_0_#18181b] active:shadow-none dark:border-zinc-700 dark:bg-[#111113] dark:text-zinc-300 dark:hover:border-zinc-500 dark:hover:text-zinc-50 dark:hover:shadow-[2px_2px_0_0_#27272a]"
        }`}
      >
        <Star
          className={`h-3.5 w-3.5 ${saved ? "fill-amber-500 text-amber-500" : ""}`}
          aria-hidden="true"
        />
        {saved ? "Saved" : "Save"}
      </button>

      {relatedHref && (
        <a
          href={relatedHref}
          className="inline-flex h-8 items-center gap-1 rounded-md border border-zinc-300 bg-white px-3 text-xs font-medium text-zinc-700 transition-all hover:border-zinc-900 hover:text-zinc-950 hover:shadow-[2px_2px_0_0_#18181b] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none dark:border-zinc-700 dark:bg-[#111113] dark:text-zinc-300 dark:hover:border-zinc-500 dark:hover:text-zinc-50 dark:hover:shadow-[2px_2px_0_0_#27272a]"
        >
          {relatedLabel}
          <ArrowDown className="h-3 w-3" aria-hidden="true" />
        </a>
      )}

      {parentHref && parentLabel && (
        <Link
          href={parentHref}
          className="inline-flex h-8 items-center gap-1 rounded-md border border-zinc-300 bg-white px-3 text-xs font-medium text-zinc-700 transition-all hover:border-zinc-900 hover:text-zinc-950 hover:shadow-[2px_2px_0_0_#18181b] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none dark:border-zinc-700 dark:bg-[#111113] dark:text-zinc-300 dark:hover:border-zinc-500 dark:hover:text-zinc-50 dark:hover:shadow-[2px_2px_0_0_#27272a]"
        >
          <ArrowLeft className="h-3 w-3" aria-hidden="true" />
          {parentLabel}
        </Link>
      )}
    </div>
  );
}
