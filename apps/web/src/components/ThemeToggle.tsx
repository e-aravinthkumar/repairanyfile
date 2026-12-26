"use client";

import { Moon, Sun } from "lucide-react";

const STORAGE_KEY = "raf_theme";

function toggleTheme() {
  const next = !document.documentElement.classList.contains("dark");
  document.documentElement.classList.toggle("dark", next);
  document.documentElement.style.colorScheme = next ? "dark" : "light";
  try {
    localStorage.setItem(STORAGE_KEY, next ? "dark" : "light");
  } catch {
    // Ignore storage errors in private browsing
  }
}

export function ThemeToggle() {
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Toggle color theme"
      title="Toggle color theme"
      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:h-9 sm:w-9 dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
    >
      <Sun className="hidden h-4 w-4 dark:block" aria-hidden="true" />
      <Moon className="h-4 w-4 dark:hidden" aria-hidden="true" />
    </button>
  );
}

/** Full-width theme switch used inside the mobile navigation drawer. */
export function ThemeToggleRow() {
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Toggle color theme"
      className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-[13px] font-medium text-zinc-700 transition-colors hover:bg-zinc-200/70 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800/80 dark:hover:text-zinc-50"
    >
      <span className="flex items-center gap-2">
        <Moon className="h-4 w-4 dark:hidden" aria-hidden="true" />
        <Sun className="hidden h-4 w-4 dark:block" aria-hidden="true" />
        <span className="dark:hidden">Dark mode</span>
        <span className="hidden dark:inline">Light mode</span>
      </span>
      <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
        <span className="dark:hidden">Off</span>
        <span className="hidden dark:inline">On</span>
      </span>
    </button>
  );
}
