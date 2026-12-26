"use client";

import Link from "next/link";
import { Clock, Star } from "lucide-react";
import { useLocalWorkspace } from "@/hooks/useLocalWorkspace";

/**
 * Compact strip of the visitor's local favorites and recent pages.
 * Renders nothing until there is something to show: favorites are hidden when
 * empty, recent pages are hidden when there is no history, and when both have
 * items they share one horizontal strip.
 */
export function WorkspaceBar() {
  const { recent, favorites, hydrated } = useLocalWorkspace();

  if (!hydrated) return null;

  const favoriteHrefs = new Set(favorites.map((item) => item.href));
  // Avoid listing a page twice when it is both a favorite and recent.
  const recentOnly = recent.filter((item) => !favoriteHrefs.has(item.href));

  if (favorites.length === 0 && recentOnly.length === 0) return null;

  return (
    <section
      id="workspace"
      aria-label="Your favorite and recent tools"
      className="mx-auto max-w-5xl"
    >
      <div className="flex items-center gap-2 overflow-x-auto rounded-md border border-zinc-200 bg-white px-3 py-2 [scrollbar-width:thin] dark:border-zinc-800 dark:bg-[#111113]">
        {favorites.length > 0 && (
          <>
            <span className="flex shrink-0 items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
              Favorites
            </span>
            {favorites.map((item) => (
              <Link
                key={`fav-${item.href}`}
                href={item.href}
                className="shrink-0 whitespace-nowrap rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-900 transition-colors hover:border-amber-500/60 dark:text-amber-200"
              >
                {item.title}
              </Link>
            ))}
          </>
        )}
        {favorites.length > 0 && recentOnly.length > 0 && (
          <span aria-hidden="true" className="mx-1 h-4 w-px shrink-0 bg-zinc-200 dark:bg-zinc-700" />
        )}
        {recentOnly.length > 0 && (
          <>
            <span className="flex shrink-0 items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Recent
            </span>
            {recentOnly.map((item) => (
              <Link
                key={`recent-${item.href}`}
                href={item.href}
                className="shrink-0 whitespace-nowrap rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-800 transition-colors hover:border-emerald-500/60 hover:text-emerald-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-emerald-500/50 dark:hover:text-emerald-300"
              >
                {item.title}
              </Link>
            ))}
          </>
        )}
      </div>
    </section>
  );
}
