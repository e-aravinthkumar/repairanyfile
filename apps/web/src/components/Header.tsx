"use client";

import Link from "next/link";
import { Menu, PanelLeftOpen, Search } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { GitHubIcon } from "@/components/GitHubIcon";
import { SupportButton } from "@/components/SupportButton";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useWorkbench } from "@/components/WorkbenchShell";
import { GITHUB_REPO_URL } from "@/lib/structuredData";

export function Header() {
  const { sidebarOpen, toggleSidebar, openSearch, openMobileNav, shortcutLabel } =
    useWorkbench();

  return (
    <header className="sticky top-0 z-30 h-14 border-b border-zinc-200 bg-[#FAFAFA]/90 backdrop-blur-md dark:border-zinc-800 dark:bg-[#09090B]/90">
      <div className="flex h-full w-full items-center justify-between gap-2 px-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2">
          {/* Mobile sidebar drawer trigger */}
          <button
            type="button"
            onClick={openMobileNav}
            aria-label="Open navigation sidebar"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 dark:border-zinc-700 dark:bg-[#111113] dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50 lg:hidden"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
          </button>

          {/* Desktop sidebar expand trigger */}
          {!sidebarOpen && (
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="hidden h-8 w-8 items-center justify-center rounded-md border border-zinc-300 bg-white text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:border-zinc-700 dark:bg-[#111113] dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-50 lg:inline-flex"
            >
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            </button>
          )}

          <Link
            href="/"
            className={`flex shrink-0 items-center gap-2 font-bold tracking-tight ${
              sidebarOpen ? "lg:hidden" : ""
            }`}
          >
            <BrandLogo className="h-7 w-7" />
            <span className="text-[15px] text-zinc-950 dark:text-zinc-50">
              RepairAnyFile
            </span>
          </Link>

          <Link
            href="/verify"
            className="hidden items-center gap-2 whitespace-nowrap rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-[11px] font-medium text-emerald-700 transition-colors hover:bg-emerald-500/15 dark:text-emerald-300 lg:inline-flex"
          >
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75 motion-reduce:animate-none" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            100% Local · 0 Bytes Uploaded
          </Link>
        </div>

        <nav
          aria-label="Primary utility"
          className="flex shrink-0 items-center gap-1.5 text-sm font-medium text-zinc-600 sm:gap-2 dark:text-zinc-400"
        >
          <button
            type="button"
            onClick={openSearch}
            aria-label="Search formats, error guides, and tools"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center gap-2 rounded-md border border-zinc-300 bg-white text-xs font-medium text-zinc-600 transition-all hover:border-zinc-900 hover:text-zinc-950 hover:shadow-[2px_2px_0_0_#18181b] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none sm:h-9 sm:w-auto sm:px-2.5 dark:border-zinc-700 dark:bg-[#111113] dark:text-zinc-400 dark:hover:border-zinc-500 dark:hover:text-zinc-50 dark:hover:shadow-[2px_2px_0_0_#27272a]"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Search</span>
            <kbd className="hidden rounded border border-zinc-300 bg-zinc-50 px-1 py-0.5 font-mono text-[10px] text-zinc-600 sm:inline dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400">
              {shortcutLabel}
            </kbd>
          </button>

          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="RepairAnyFile on GitHub"
            className="hidden h-9 w-9 items-center justify-center rounded-md border border-zinc-300 bg-white text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 sm:inline-flex dark:border-zinc-700 dark:bg-[#111113] dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
          >
            <GitHubIcon className="h-4 w-4" />
          </a>

          {/* On phones and tablets the theme switch lives in the navigation drawer,
              so the header keeps only menu, logo, search, and one utility icon. */}
          <div className="hidden lg:flex">
            <ThemeToggle />
          </div>
          <SupportButton />
        </nav>
      </div>
    </header>
  );
}
