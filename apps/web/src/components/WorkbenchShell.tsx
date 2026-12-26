"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Archive,
  BookOpen,
  FileText,
  FileWarning,
  Film,
  Home,
  Image as ImageIcon,
  LayoutGrid,
  PanelLeftClose,
  ScanSearch,
  Search,
  ShieldCheck,
  Star,
  Wrench,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { CommandPalette } from "@/components/CommandPalette";
import { ThemeToggleRow } from "@/components/ThemeToggle";
import { useLocalWorkspace } from "@/hooks/useLocalWorkspace";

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
  openMobileNav: () => void;
  shortcutLabel: string;
}

const WorkbenchContext = createContext<WorkbenchContextValue>({
  sidebarOpen: true,
  toggleSidebar: () => {},
  openSearch: () => {},
  openMobileNav: () => {},
  shortcutLabel: "Ctrl K",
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

function subscribePlatform() {
  return () => {};
}

function getShortcutSnapshot(): string {
  try {
    const ua = navigator.userAgent || "";
    const plat = navigator.platform || "";
    return /Mac|iPhone|iPad|iPod/i.test(`${plat} ${ua}`) ? "⌘K" : "Ctrl K";
  } catch {
    return "Ctrl K";
  }
}

interface SidebarContentProps {
  pathname: string;
  counts: SidebarCounts;
  shortcutLabel: string;
  onSearch: () => void;
  onSelectCategory: (tabId: string) => void;
  onNavigate?: () => void;
  trailingAction: ReactNode;
  /** Show the theme switch (mobile drawer only; desktop keeps it in the header). */
  showThemeToggle?: boolean;
}

function SidebarContent({
  pathname,
  counts,
  shortcutLabel,
  onSearch,
  onSelectCategory,
  onNavigate,
  trailingAction,
  showThemeToggle = false,
}: SidebarContentProps) {
  const { recent, favorites, hydrated } = useLocalWorkspace();

  const navItemClass = (active: boolean) =>
    `flex min-h-[44px] items-center justify-between gap-2 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors lg:min-h-0 lg:py-1.5 ${
      active
        ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950"
        : "text-zinc-700 hover:bg-zinc-200/70 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800/80 dark:hover:text-zinc-50"
    }`;

  const categories = [
    {
      tabId: "photos",
      label: "Images",
      count: counts.images,
      icon: ImageIcon,
      tile: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
    },
    {
      tabId: "video-audio",
      label: "Video & Audio",
      count: counts.videoAudio,
      icon: Film,
      tile: "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30",
    },
    {
      tabId: "docs-sheets",
      label: "Docs & Sheets",
      count: counts.docsSheets,
      icon: FileText,
      tile: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30",
    },
    {
      tabId: "archives",
      label: "Archives & Data",
      count: counts.archivesData,
      icon: Archive,
      tile: "bg-zinc-500/15 text-zinc-700 dark:text-zinc-300 border-zinc-400/40",
    },
  ];

  return (
    <div className="flex h-full w-60 flex-col">
      {/* Sidebar Brand Bar */}
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-zinc-200 px-3.5 dark:border-zinc-800">
        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center gap-2 font-bold tracking-tight text-zinc-950 dark:text-zinc-50"
        >
          <BrandLogo className="h-7 w-7" />
          <span className="text-[15px]">RepairAnyFile</span>
        </Link>
        {trailingAction}
      </div>

      {/* Search Trigger */}
      <div className="shrink-0 px-3 pt-3">
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            onSearch();
          }}
          className="flex w-full items-center justify-between gap-2 rounded-md border border-zinc-300 bg-white px-2.5 py-2 text-xs text-zinc-600 transition-all hover:-translate-x-[1px] hover:-translate-y-[1px] hover:border-zinc-900 hover:text-zinc-950 hover:shadow-[2px_2px_0_0_#18181b] active:translate-x-0 active:translate-y-0 active:shadow-none dark:border-zinc-700 dark:bg-[#111113] dark:text-zinc-400 dark:hover:border-zinc-500 dark:hover:text-zinc-100 dark:hover:shadow-[2px_2px_0_0_#27272a]"
        >
          <span className="flex items-center gap-2 truncate">
            <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">Search formats &amp; errors</span>
          </span>
          <kbd className="shrink-0 rounded border border-zinc-300 bg-zinc-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400">
            {shortcutLabel}
          </kbd>
        </button>
      </div>

      {/* Scrollable Nav Body */}
      <div className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {/* Primary */}
        <div className="space-y-0.5">
          <Link href="/" onClick={onNavigate} className={navItemClass(pathname === "/")}>
            <span className="flex items-center gap-2">
              <Home className="h-4 w-4" aria-hidden="true" />
              Home
            </span>
          </Link>
          <Link
            href="/#supported-formats"
            onClick={onNavigate}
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
            onClick={onNavigate}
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
            onClick={onNavigate}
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
            onClick={onNavigate}
            className={navItemClass(pathname === "/inspect")}
          >
            <span className="flex items-center gap-2">
              <ScanSearch className="h-4 w-4" aria-hidden="true" />
              Inspect File
            </span>
          </Link>
        </div>

        {/* Categories (filter ProblemFormatHub directly) */}
        <div className="space-y-1">
          <p className="px-2.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            Categories
          </p>
          {categories.map((cat) => {
            const Icon = cat.icon;
            return (
              <button
                key={cat.tabId}
                type="button"
                onClick={() => {
                  onNavigate?.();
                  onSelectCategory(cat.tabId);
                }}
                className="flex min-h-[44px] w-full items-center justify-between rounded-md px-2 py-2 text-left text-[13px] font-medium text-zinc-700 transition-colors hover:bg-zinc-200/70 hover:text-zinc-950 lg:min-h-0 lg:py-1.5 dark:text-zinc-300 dark:hover:bg-zinc-800/80 dark:hover:text-zinc-50"
              >
                <span className="flex items-center gap-2">
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${cat.tile}`}
                  >
                    <Icon className="h-3 w-3" aria-hidden="true" />
                  </span>
                  {cat.label}
                </span>
                <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                  {cat.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Saved / Recent (local only) */}
        {hydrated && (favorites.length > 0 || recent.length > 0) && (
          <div className="space-y-1">
            <p className="px-2.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              {favorites.length > 0 ? "Favorites" : "Recent"}
            </p>
            {(favorites.length > 0 ? favorites : recent)
              .slice(0, 4)
              .map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  className="flex items-center gap-2 truncate rounded-md px-2.5 py-1.5 text-xs text-zinc-600 hover:bg-zinc-200/70 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800/80 dark:hover:text-zinc-50"
                >
                  {favorites.length > 0 && (
                    <Star
                      className="h-3 w-3 shrink-0 fill-amber-400 text-amber-400"
                      aria-hidden="true"
                    />
                  )}
                  <span className="truncate">{item.title}</span>
                </Link>
              ))}
          </div>
        )}

        {/* Guides & Proof */}
        <div className="space-y-0.5">
          <p className="px-2.5 pb-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            Guides &amp; Proof
          </p>
          <Link
            href="/guides"
            onClick={onNavigate}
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
            onClick={onNavigate}
            className={navItemClass(pathname === "/verify")}
          >
            <span className="flex items-center gap-2">
              <ShieldCheck
                className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
                aria-hidden="true"
              />
              Verify 0 Uploads
            </span>
          </Link>
        </div>
      </div>

      {/* Footer Utility Links */}
      <div className="shrink-0 border-t border-zinc-200 px-3 py-2.5 text-xs text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
        {showThemeToggle && <ThemeToggleRow />}
        <div className="flex items-center justify-between px-2 py-1">
          <Link
            href="/benchmark"
            onClick={onNavigate}
            className="hover:text-zinc-950 dark:hover:text-zinc-50"
          >
            Benchmark
          </Link>
          <Link
            href="/changelog"
            onClick={onNavigate}
            className="hover:text-zinc-950 dark:hover:text-zinc-50"
          >
            Changelog
          </Link>
          <Link
            href="/about"
            onClick={onNavigate}
            className="hover:text-zinc-950 dark:hover:text-zinc-50"
          >
            About
          </Link>
        </div>
      </div>
    </div>
  );
}

interface WorkbenchShellProps {
  children: ReactNode;
  counts: SidebarCounts;
}

export function WorkbenchShell({ children, counts }: WorkbenchShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const mobileDialogRef = useRef<HTMLDialogElement>(null);
  const sidebarOpen = useSyncExternalStore(
    subscribeSidebar,
    getSidebarSnapshot,
    () => true,
  );
  const shortcutLabel = useSyncExternalStore(
    subscribePlatform,
    getShortcutSnapshot,
    () => "Ctrl K",
  );
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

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

  const openMobileNav = useCallback(() => {
    setMobileNavOpen(true);
    requestAnimationFrame(() => {
      const dialog = mobileDialogRef.current;
      if (dialog && !dialog.open) dialog.showModal();
    });
  }, []);

  const closeMobileNav = useCallback(() => {
    const dialog = mobileDialogRef.current;
    if (dialog?.open) dialog.close();
    setMobileNavOpen(false);
  }, []);

  const handleSelectCategory = useCallback(
    (tabId: string) => {
      if (pathname === "/") {
        window.dispatchEvent(
          new CustomEvent("raf-select-tab", { detail: tabId }),
        );
        window.history.replaceState(null, "", `/#cat-${tabId}`);
        document
          .getElementById("supported-formats")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      } else {
        router.push(`/#cat-${tabId}`);
      }
    },
    [pathname, router],
  );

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
    () => ({
      sidebarOpen,
      toggleSidebar,
      openSearch,
      openMobileNav,
      shortcutLabel,
    }),
    [sidebarOpen, toggleSidebar, openSearch, openMobileNav, shortcutLabel],
  );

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
          <SidebarContent
            pathname={pathname}
            counts={counts}
            shortcutLabel={shortcutLabel}
            onSearch={openSearch}
            onSelectCategory={handleSelectCategory}
            trailingAction={
              <button
                type="button"
                onClick={toggleSidebar}
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-200/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              >
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              </button>
            }
          />
        </aside>

        {/* Main Content Column */}
        <div className="flex min-w-0 flex-1 flex-col">{children}</div>
      </div>

      {/* Mobile Off-Canvas Sidebar Drawer (matches desktop sidebar 1:1) */}
      <dialog
        ref={mobileDialogRef}
        onCancel={(e) => {
          e.preventDefault();
          closeMobileNav();
        }}
        onClick={(e) => {
          if (e.target === mobileDialogRef.current) closeMobileNav();
        }}
        aria-label="Mobile workspace navigation"
        className="m-0 h-full max-h-none w-60 max-w-[85vw] overflow-x-hidden border-r border-zinc-200 bg-zinc-50 p-0 text-zinc-950 backdrop:bg-zinc-950/50 dark:border-zinc-800 dark:bg-[#0c0c0f] dark:text-zinc-50"
      >
        {mobileNavOpen && (
          <SidebarContent
            pathname={pathname}
            counts={counts}
            shortcutLabel={shortcutLabel}
            onSearch={openSearch}
            onSelectCategory={handleSelectCategory}
            onNavigate={closeMobileNav}
            showThemeToggle
            trailingAction={
              <button
                type="button"
                onClick={closeMobileNav}
                aria-label="Close navigation sidebar"
                className="inline-flex h-11 w-11 items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-200/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            }
          />
        )}
      </dialog>

      <CommandPalette open={searchOpen} onClose={closeSearch} />
    </WorkbenchContext.Provider>
  );
}
