import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { GitHubIcon } from "@/components/GitHubIcon";
import { MobileNav } from "@/components/MobileNav";
import { SupportButton } from "@/components/SupportButton";
import { ThemeToggle } from "@/components/ThemeToggle";
import { GITHUB_REPO_URL } from "@/lib/structuredData";

export function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200 bg-[#FAFAFA]/85 backdrop-blur-md dark:border-zinc-800 dark:bg-[#09090B]/85">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5 font-bold tracking-tight">
          <BrandLogo className="h-8 w-8" />
          <span className="text-base sm:text-lg text-zinc-950 dark:text-zinc-50">
            RepairAnyFile
          </span>
        </Link>

        <nav
          aria-label="Primary"
          className="flex items-center gap-2 sm:gap-3 lg:gap-4 text-sm font-medium text-zinc-600 dark:text-zinc-400"
        >
          <Link
            href="/#supported-formats"
            className="hidden md:inline-flex items-center whitespace-nowrap rounded-md px-2 py-1.5 transition-colors hover:text-zinc-950 dark:hover:text-zinc-50"
          >
            Formats
          </Link>
          <Link
            href="/tools"
            className="hidden md:inline-flex items-center whitespace-nowrap rounded-md px-2 py-1.5 transition-colors hover:text-zinc-950 dark:hover:text-zinc-50"
          >
            Tools
          </Link>
          <Link
            href="/inspect"
            className="hidden lg:inline-flex items-center whitespace-nowrap rounded-md px-2 py-1.5 transition-colors hover:text-zinc-950 dark:hover:text-zinc-50"
          >
            Inspect
          </Link>
          <Link
            href="/guides"
            className="hidden md:inline-flex items-center whitespace-nowrap rounded-md px-2 py-1.5 transition-colors hover:text-zinc-950 dark:hover:text-zinc-50"
          >
            Guides
          </Link>
          <Link
            href="/benchmark"
            className="hidden md:inline-flex items-center whitespace-nowrap rounded-md px-2 py-1.5 transition-colors hover:text-zinc-950 dark:hover:text-zinc-50"
          >
            Benchmark
          </Link>

          <Link
            href="/verify"
            className="hidden xl:inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-xs font-medium text-emerald-700 transition-colors hover:bg-emerald-500/15 dark:text-emerald-300"
          >
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75 motion-reduce:animate-none" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            0 Bytes Uploaded
          </Link>

          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="RepairAnyFile on GitHub"
            className="hidden sm:inline-flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
          >
            <GitHubIcon className="h-4 w-4" />
          </a>

          <ThemeToggle />
          <SupportButton />
          <MobileNav />
        </nav>
      </div>
    </header>
  );
}
