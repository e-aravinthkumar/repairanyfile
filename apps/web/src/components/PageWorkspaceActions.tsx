"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArrowDown, ArrowLeft, Star } from "lucide-react";
import {
  useLocalWorkspace,
  type WorkspaceEntry,
} from "@/hooks/useLocalWorkspace";

interface PageWorkspaceActionsProps {
  entry: WorkspaceEntry;
  relatedHref?: string;
  relatedLabel?: string;
  parentHref?: string;
  parentLabel?: string;
}

export function PageWorkspaceActions({
  entry,
  relatedHref,
  relatedLabel = "Related",
  parentHref,
  parentLabel,
}: PageWorkspaceActionsProps) {
  const { trackRecent, toggleFavorite, isFavorite, hydrated } =
    useLocalWorkspace();
  const saved = hydrated && isFavorite(entry.href);

  useEffect(() => {
    trackRecent(entry);
  }, [entry.href, entry.title, entry.kind, entry.category, trackRecent]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => toggleFavorite(entry)}
        aria-pressed={saved}
        className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors ${
          saved
            ? "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-200"
            : "border-zinc-200 bg-white text-zinc-700 hover:border-amber-500/50 hover:text-zinc-950 dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-300 dark:hover:text-zinc-50"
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
          className="inline-flex h-8 items-center gap-1 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 transition-colors hover:border-emerald-500/50 hover:text-emerald-700 dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-300 dark:hover:text-emerald-300"
        >
          {relatedLabel}
          <ArrowDown className="h-3 w-3" aria-hidden="true" />
        </a>
      )}

      {parentHref && parentLabel && (
        <Link
          href={parentHref}
          className="inline-flex h-8 items-center gap-1 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 transition-colors hover:border-emerald-500/50 hover:text-emerald-700 dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-300 dark:hover:text-emerald-300"
        >
          <ArrowLeft className="h-3 w-3" aria-hidden="true" />
          {parentLabel}
        </Link>
      )}
    </div>
  );
}
