import Link from "next/link";
import { Lock } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { MobileNav } from "@/components/MobileNav";
import { SupportButton } from "@/components/SupportButton";

export function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/85">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 font-bold">
          <BrandLogo className="h-8 w-8" />
          <span className="text-lg tracking-tight">RepairAnyFile</span>
        </Link>
        <nav
          aria-label="Primary"
          className="flex items-center gap-4 text-sm font-medium text-slate-600 dark:text-slate-300 lg:gap-5"
        >
          <Link
            href="/#supported-formats"
            className="hidden md:inline-flex items-center whitespace-nowrap transition-colors hover:text-slate-900 dark:hover:text-white"
          >
            Formats
          </Link>
          <Link
            href="/#how-it-works"
            className="hidden md:inline-flex items-center whitespace-nowrap transition-colors hover:text-slate-900 dark:hover:text-white"
          >
            How It Works
          </Link>
          <Link
            href="/#error-guides"
            className="hidden md:inline-flex items-center whitespace-nowrap transition-colors hover:text-slate-900 dark:hover:text-white"
          >
            Error Guides
          </Link>
          <Link
            href="/inspect"
            className="hidden md:inline-flex items-center whitespace-nowrap transition-colors hover:text-slate-900 dark:hover:text-white"
          >
            Inspect
          </Link>
          <Link
            href="/guides"
            className="hidden md:inline-flex items-center whitespace-nowrap transition-colors hover:text-slate-900 dark:hover:text-white"
          >
            Guides
          </Link>
          <Link
            href="/benchmark"
            className="hidden md:inline-flex items-center whitespace-nowrap transition-colors hover:text-slate-900 dark:hover:text-white"
          >
            Benchmark
          </Link>
          <SupportButton />
          <MobileNav />
          <span className="hidden lg:inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            100% Local WASM
          </span>
        </nav>
      </div>
    </header>
  );
}
