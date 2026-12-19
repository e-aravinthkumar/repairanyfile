"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  FileWarning,
  Home,
  LayoutGrid,
  PanelLeftClose,
  ScanSearch,
  Search,
  ShieldCheck,
  Star,
  Wrench,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { CommandPalette } from "@/components/CommandPalette";
import { useLocalWorkspace } from "@/hooks/useLocalWorkspace";
import type { SearchIndexItem } from "@/data/searchIndex";

interface SidebarCounts {
  formats: number;
  images: number;
  videoAudio: number;
  docsSheets: number;
  archivesData: number;
  fixes: number;
  scenarios: number;
  tools: number;
  guides: number;
}

interface WorkbenchContextValue {
  sidebarOpen: boolean;
  toggleSidebar: () => void;
  openSearch: () => void;
}

const WorkbenchContext = createContext<WorkbenchContextValue>({
  sidebarOpen: true,
  toggleSidebar: () => {},
  openSearch: () => {},
});

export function useWorkbench() {
  return useContext(WorkbenchContext);
}

const SIDEBAR_STORAGE_KEY = "raf_sidebar_open_v1";

function subscribeSidebar(callback: () => void) {
  window.addEventListener("raf-sidebar-change", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("raf-sidebar-change", callback);
    window.removeEventListener("storage", callback);
  };
}

function getSidebarSnapshot(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) !== "0";
  } catch {
    return true;
  }
}

interface WorkbenchShellProps {
  children: ReactNode;
  searchItems: SearchIndexItem[];
  counts: SidebarCounts;
}

export function WorkbenchShell({
  children,
  searchItems,
  counts,
}: WorkbenchShellProps) {
  const pathname = usePathname();
  const sidebarOpen = useSyncExternalStore(
    subscribeSidebar,
    getSidebarSnapshot,
    () => true,
  );
  const [searchOpen, setSearchOpen] = useState(false);
  const { recent, favorites, hydrated } = useLocalWorkspace();

  const toggleSidebar = useCallback(() => {
    const next = !getSidebarSnapshot();
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "1" : "0");
      window.dispatchEvent(new CustomEvent("raf-sidebar-change"));
    } catch {
      // Ignore storage failures.
    }
  }, []);

  const openSearch = useCallback(() => setSearchOpen(true), []);
  const closeSearch = useCallback(() => setSearchOpen(false), []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const value = useMemo(
    () => ({ sidebarOpen, toggleSidebar, openSearch }),
    [sidebarOpen, toggleSidebar, openSearch],
  );

  const navItemClass = (active: boolean) =>
    `flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition-colors ${
      active
        ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950"
        : "text-zinc-700 hover:bg-zinc-200/60 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-50"
    }`;

  return (
    <WorkbenchContext.Provider value={value}>
      <div className="flex min-h-screen w-full">
        {/* Desktop Collapsible Workbench Sidebar (expanded by default) */}
        <aside
          aria-label="Workspace navigation"
          className={`shrink-0 border-r border-zinc-200 bg-zinc-50/90 dark:border-zinc-800 dark:bg-[#0c0c0f] lg:sticky lg:top-0 lg:h-screen lg:w-60 lg:flex-col ${
            sidebarOpen ? "hidden lg:flex" : "hidden"
          }`}
        >
          <div className="flex h-full w-60 flex-col">
            {/* Sidebar Brand Bar */}
            <div className="flex h-14 shrink-0 items-center justify-between border-b border-zinc-200 px-3.5 dark:border-zinc-800">
              <Link
                href="/"
                className="flex items-center gap-2 font-bold tracking-tight text-zinc-950 dark:text-zinc-50"
              >
                <BrandLogo className="h-7 w-7" />
                <span className="text-[15px]">RepairAnyFile</span>
              </Link>
              <button
                type="button"
                onClick={toggleSidebar}
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-200/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              >
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Search Trigger */}
            <div className="shrink-0 px-3 pt-3">
              <button
                type="button"
                onClick={openSearch}
                className="flex w-full items-center justify-between gap-2 rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs text-zinc-500 transition-colors hover:border-emerald-500/60 hover:text-zinc-900 dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-400 dark:hover:border-emerald-500/50 dark:hover:text-zinc-100"
              >
                <span className="flex items-center gap-2 truncate">
                  <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">Search formats &amp; errors</span>
                </span>
                <kbd className="rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400">
                  ⌘K
                </kbd>
              </button>
            </div>

            {/* Scrollable Nav Body */}
            <div className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
              {/* Primary */}
              <div className="space-y-0.5">
                <Link href="/" className={navItemClass(pathname === "/")}>
                  <span className="flex items-center gap-2">
                    <Home className="h-4 w-4" aria-hidden="true" />
                    Home
                  </span>
                </Link>
                <Link
                  href="/#supported-formats"
                  className={navItemClass(pathname.startsWith("/repair/"))}
                >
                  <span className="flex items-center gap-2">
                    <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                    All Formats
                  </span>
                  <span className="font-mono text-[11px] opacity-75">
                    {counts.formats}
                  </span>
                </Link>
                <Link
                  href="/#error-guides"
                  className={navItemClass(pathname.startsWith("/fix/"))}
                >
                  <span className="flex items-center gap-2">
                    <FileWarning className="h-4 w-4" aria-hidden="true" />
                    Error Guides
                  </span>
                  <span className="font-mono text-[11px] opacity-75">
                    {counts.fixes}
                  </span>
                </Link>
                <Link
                  href="/tools"
                  className={navItemClass(pathname.startsWith("/tools"))}
                >
                  <span className="flex items-center gap-2">
                    <Wrench className="h-4 w-4" aria-hidden="true" />
                    Browser Tools
                  </span>
                  <span className="font-mono text-[11px] opacity-75">
                    {counts.tools}
                  </span>
                </Link>
                <Link
                  href="/inspect"
                  className={navItemClass(pathname === "/inspect")}
                >
                  <span className="flex items-center gap-2">
                    <ScanSearch className="h-4 w-4" aria-hidden="true" />
                    Inspect File
                  </span>
                </Link>
              </div>

              {/* Categories (color-coded to existing palette) */}
              <div className="space-y-1">
                <p className="px-2.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-500">
                  Categories
                </p>
                <Link
                  href="/#supported-formats"
                  className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[13px] text-zinc-700 hover:bg-zinc-200/60 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-50"
                >
                  <span className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-[3px] bg-emerald-500" aria-hidden="true" />
                    Images
                  </span>
                  <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                    {counts.images}
                  </span>
                </Link>
                <Link
                  href="/#supported-formats"
                  className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[13px] text-zinc-700 hover:bg-zinc-200/60 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-50"
                >
                  <span className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-[3px] bg-blue-500" aria-hidden="true" />
                    Video &amp; Audio
                  </span>
                  <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                    {counts.videoAudio}
                  </span>
                </Link>
                <Link
                  href="/#supported-formats"
                  className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[13px] text-zinc-700 hover:bg-zinc-200/60 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-50"
                >
                  <span className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-[3px] bg-amber-500" aria-hidden="true" />
                    Docs &amp; Sheets
                  </span>
                  <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                    {counts.docsSheets}
                  </span>
                </Link>
                <Link
                  href="/#supported-formats"
                  className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[13px] text-zinc-700 hover:bg-zinc-200/60 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-50"
                >
                  <span className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-[3px] bg-zinc-400 dark:bg-zinc-500" aria-hidden="true" />
                    Archives &amp; Data
                  </span>
                  <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                    {counts.archivesData}
                  </span>
                </Link>
              </div>

              {/* Saved / Recent (local only) */}
              {hydrated && (favorites.length > 0 || recent.length > 0) && (
                <div className="space-y-1">
                  <p className="px-2.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-500">
                    {favorites.length > 0 ? "Favorites" : "Recent"}
                  </p>
                  {(favorites.length > 0 ? favorites : recent)
                    .slice(0, 4)
                    .map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        className="flex items-center gap-2 truncate rounded-lg px-2.5 py-1.5 text-xs text-zinc-600 hover:bg-zinc-200/60 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-50"
                      >
                        {favorites.length > 0 && (
                          <Star className="h-3 w-3 shrink-0 fill-amber-400 text-amber-400" aria-hidden="true" />
                        )}
                        <span className="truncate">{item.title}</span>
                      </Link>
                    ))}
                </div>
              )}

              {/* Guides & Compare */}
              <div className="space-y-0.5">
                <p className="px-2.5 pb-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-500">
                  Guides &amp; Proof
                </p>
                <Link
                  href="/guides"
                  className={navItemClass(pathname.startsWith("/guides"))}
                >
                  <span className="flex items-center gap-2">
                    <BookOpen className="h-4 w-4" aria-hidden="true" />
                    Tech Guides
                  </span>
                  <span className="font-mono text-[11px] opacity-75">
                    {counts.guides}
                  </span>
                </Link>
                <Link
                  href="/verify"
                  className={navItemClass(pathname === "/verify")}
                >
                  <span className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    Verify 0 Uploads
                  </span>
                </Link>
              </div>
            </div>

            {/* Footer Utility Links */}
            <div className="shrink-0 space-y-0.5 border-t border-zinc-200 px-3 py-2.5 text-xs text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
              <div className="flex items-center justify-between px-2 py-1">
                <Link href="/benchmark" className="hover:text-zinc-950 dark:hover:text-zinc-50">
                  Benchmark
                </Link>
                <Link href="/changelog" className="hover:text-zinc-950 dark:hover:text-zinc-50">
                  Changelog
                </Link>
                <Link href="/about" className="hover:text-zinc-950 dark:hover:text-zinc-50">
                  About
                </Link>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content Column */}
        <div className="flex min-w-0 flex-1 flex-col">{children}</div>
      </div>

      <CommandPalette
        open={searchOpen}
        onClose={closeSearch}
        items={searchItems}
      />
    </WorkbenchContext.Provider>
  );
}
