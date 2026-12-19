"use client";

import Link from "next/link";
import { Clock, Star } from "lucide-react";
import { useLocalWorkspace } from "@/hooks/useLocalWorkspace";

export function WorkspaceBar() {
  const { recent, favorites, hydrated } = useLocalWorkspace();

  return (
    <section
      id="workspace"
      aria-label="Recent and favorite tools"
      className="mx-auto grid max-w-5xl gap-3 sm:grid-cols-2"
    >
      <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-[#111113]">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
            <Clock className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
            Recently used
          </h2>
          <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
            Local only
          </span>
        </div>
        {hydrated && recent.length > 0 ? (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {recent.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-800 transition-colors hover:border-emerald-500/60 hover:text-emerald-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-emerald-500/50 dark:hover:text-emerald-300"
              >
                {item.title}
              </Link>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
            No recent pages yet — open any format repair page or browser tool and it will appear here automatically.
          </p>
        )}
      </div>

      <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-[#111113]">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
            <Star className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
            Your favorites
          </h2>
          <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
            {hydrated ? favorites.length : 0} saved
          </span>
        </div>
        {hydrated && favorites.length > 0 ? (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {favorites.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-900 transition-colors hover:border-amber-500/60 dark:text-amber-200"
              >
                {item.title}
              </Link>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
            Star your most-used formats or tools from their page header to pin them here and in the left sidebar.
          </p>
        )}
      </div>
    </section>
  );
}
