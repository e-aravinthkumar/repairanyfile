"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Archive,
  ArrowRight,
  FileText,
  Film,
  Image as ImageIcon,
  Search,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { IconTile, type IconTileTone } from "@/components/IconTile";
import { m } from "motion/react";

export interface HubProblemItem {
  title: string;
  href: string;
  categoryId: string;
  categoryLabel: string;
}

export interface HubFormatItem {
  slug: string;
  name: string;
  extensions: string[];
  categoryId: string;
  categoryLabel: string;
}

export interface HubToolItem {
  label: string;
  href: string;
  hint: string;
  categoryId: string;
}

interface ProblemFormatHubProps {
  problems: HubProblemItem[];
  formats: HubFormatItem[];
  /** Browser tools shown as extra tiles in the formats grid. */
  tools?: HubToolItem[];
}

const TABS = [
  { id: "all", label: "All" },
  { id: "video-audio", label: "Video & Audio" },
  { id: "docs-sheets", label: "Docs & Sheets" },
  { id: "photos", label: "Photos" },
  { id: "archives", label: "Archives & Data" },
];

const TAB_VISUALS: Record<string, { icon: LucideIcon; tone: IconTileTone }> = {
  "video-audio": { icon: Film, tone: "blue" },
  "docs-sheets": { icon: FileText, tone: "amber" },
  photos: { icon: ImageIcon, tone: "emerald" },
  archives: { icon: Archive, tone: "zinc" },
};

function tabVisual(tabId: string) {
  return TAB_VISUALS[tabId] ?? TAB_VISUALS.archives;
}

const VALID_TAB_IDS = new Set(TABS.map((t) => t.id));
const ARCHIVE_AND_DATA_SLUGS = new Set(["zip", "json", "xml", "sqlite"]);

function mapFormatCategoryToTab(catId: string, slug?: string): string {
  if (slug && ARCHIVE_AND_DATA_SLUGS.has(slug)) {
    return "archives";
  }
  const normalized = catId.toLowerCase();
  if (normalized === "video" || normalized === "audio" || normalized === "video-audio") {
    return "video-audio";
  }
  if (
    normalized === "document" ||
    normalized === "documents" ||
    normalized === "spreadsheet" ||
    normalized === "spreadsheets" ||
    normalized === "docs-sheets"
  ) {
    return "docs-sheets";
  }
  if (normalized === "image" || normalized === "images" || normalized === "photos") {
    return "photos";
  }
  return "archives";
}

export function ProblemFormatHub({ problems, formats, tools = [] }: ProblemFormatHubProps) {
  const [activeTab, setActiveTab] = useState("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    const applyHash = () => {
      const hash = window.location.hash;
      if (hash.startsWith("#cat-")) {
        const candidate = hash.slice(5);
        if (VALID_TAB_IDS.has(candidate)) {
          setActiveTab(candidate);
        }
      }
    };
    const onSelectTab = (e: Event) => {
      const detail = (e as CustomEvent<string>).detail;
      if (VALID_TAB_IDS.has(detail)) {
        setActiveTab(detail);
      }
    };
    applyHash();
    window.addEventListener("hashchange", applyHash);
    window.addEventListener("raf-select-tab", onSelectTab);
    return () => {
      window.removeEventListener("hashchange", applyHash);
      window.removeEventListener("raf-select-tab", onSelectTab);
    };
  }, []);

  const normalizedQuery = query.trim().toLowerCase();

  const matchingProblems = useMemo(() => {
    return new Set(
      problems
        .filter((p) => {
          const tabMatch =
            activeTab === "all" || mapFormatCategoryToTab(p.categoryId) === activeTab;
          const queryMatch =
            !normalizedQuery ||
            p.title.toLowerCase().includes(normalizedQuery) ||
            p.href.toLowerCase().includes(normalizedQuery) ||
            p.categoryLabel.toLowerCase().includes(normalizedQuery);
          return tabMatch && queryMatch;
        })
        .map((p) => `${p.href}::${p.title}`),
    );
  }, [problems, activeTab, normalizedQuery]);

  const matchingFormats = useMemo(() => {
    return new Set(
      formats
        .filter((f) => {
          const tabMatch =
            activeTab === "all" || mapFormatCategoryToTab(f.categoryId, f.slug) === activeTab;
          const queryMatch =
            !normalizedQuery ||
            f.name.toLowerCase().includes(normalizedQuery) ||
            f.slug.toLowerCase().includes(normalizedQuery) ||
            f.extensions.some((ext) => ext.toLowerCase().includes(normalizedQuery));
          return tabMatch && queryMatch;
        })
        .map((f) => f.slug),
    );
  }, [formats, activeTab, normalizedQuery]);

  const matchingTools = useMemo(() => {
    return new Set(
      tools
        .filter((t) => {
          const tabMatch = activeTab === "all" || t.categoryId === activeTab;
          const queryMatch =
            !normalizedQuery ||
            t.label.toLowerCase().includes(normalizedQuery) ||
            t.hint.toLowerCase().includes(normalizedQuery) ||
            t.href.toLowerCase().includes(normalizedQuery);
          return tabMatch && queryMatch;
        })
        .map((t) => t.href),
    );
  }, [tools, activeTab, normalizedQuery]);

  const filterBar = (
      <div className="flex flex-col gap-3 rounded-md border border-zinc-300 bg-white p-2.5 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-700 dark:bg-[#111113]">
        <div
          role="tablist"
          aria-label="Filter problems and formats by category"
          className="flex flex-wrap items-center gap-1"
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`relative min-h-[36px] rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
                  isActive
                    ? "text-zinc-950 dark:text-zinc-50"
                    : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50"
                }`}
              >
                {isActive && (
                  <m.span
                    layoutId="hub-active-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded bg-zinc-100 ring-1 ring-zinc-300 dark:bg-zinc-800 dark:ring-zinc-600"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search error code or file format"
            placeholder="Search error or format (e.g. moov, xlsx)"
            className="min-h-[38px] w-full rounded border border-zinc-300 bg-zinc-50 pl-9 pr-3 text-xs text-zinc-950 placeholder:text-zinc-500 focus:border-zinc-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 dark:placeholder:text-zinc-400 dark:focus:border-zinc-500"
          />
        </div>
      </div>
  );

  return (
    <div className="space-y-8">

      {/* Formats + tools grid with the search/filter bar directly above it (all links stay in DOM for crawlers) */}
      <section aria-labelledby="supported-formats" className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2
            id="supported-formats"
            className="scroll-mt-20 text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50"
          >
            All {formats.length} Supported Formats
          </h2>
          <span className="font-mono text-xs text-zinc-600 dark:text-zinc-400">
            {matchingFormats.size} shown
          </span>
        </div>

        {filterBar}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {formats.map((f) => {
            const visible = matchingFormats.has(f.slug);
            return (
              <Link
                key={f.slug}
                href={`/repair/${f.slug}`}
                className={`${
                  visible ? "flex" : "hidden"
                } group flex-col justify-between gap-1.5 press-card p-3`}
              >
                <span className="flex items-center gap-2">
                  <IconTile
                    {...tabVisual(mapFormatCategoryToTab(f.categoryId, f.slug))}
                    size="sm"
                  />
                  <span className="text-sm font-bold text-zinc-950 group-hover:text-emerald-700 dark:text-zinc-50 dark:group-hover:text-emerald-300">
                    {f.name}
                  </span>
                </span>
                <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                  {f.extensions.join(" ")}
                </span>
              </Link>
            );
          })}
          {tools.map((t) => {
            const visible = matchingTools.has(t.href);
            return (
              <Link
                key={t.href}
                href={t.href}
                className={`${
                  visible ? "flex" : "hidden"
                } group flex-col justify-between gap-1.5 press-card p-3`}
              >
                <span className="flex items-center gap-2">
                  <IconTile icon={Wrench} tone="zinc" size="sm" />
                  <span className="text-sm font-bold text-zinc-950 group-hover:text-emerald-700 dark:text-zinc-50 dark:group-hover:text-emerald-300">
                    {t.label}
                  </span>
                </span>
                <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                  {t.hint}
                </span>
              </Link>
            );
          })}
        </div>

        {matchingFormats.size === 0 && matchingTools.size === 0 && (
          <p className="rounded-md border border-zinc-200 bg-white p-4 text-sm text-zinc-600 dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-400">
            No formats matched &ldquo;{query}&rdquo;. Try another name or extension, or check the error guides below.
          </p>
        )}
      </section>

      {/* Problem Cards (all links remain in DOM for Googlebot) */}
      <section aria-labelledby="error-guides" className="space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2
            id="error-guides"
            className="text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50"
          >
            Pick Your Exact Problem
          </h2>
          <span className="font-mono text-xs text-zinc-600 dark:text-zinc-400">
            {matchingProblems.size} matching
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {problems.map((p) => {
            const visible = matchingProblems.has(`${p.href}::${p.title}`);
            return (
              <Link
                key={`${p.href}::${p.title}`}
                href={p.href}
                className={`${
                  visible ? "flex" : "hidden"
                } group flex-col justify-between gap-2 press-card p-3.5`}
              >
                <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  {p.categoryLabel}
                </span>
                <span className="text-sm font-semibold leading-snug text-zinc-900 group-hover:text-emerald-700 dark:text-zinc-100 dark:group-hover:text-emerald-300">
                  {p.title}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  Open guide
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </Link>
            );
          })}
        </div>

        {matchingProblems.size === 0 && (
          <p className="rounded-md border border-zinc-200 bg-white p-4 text-sm text-zinc-600 dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-400">
            No error guides matched &ldquo;{query}&rdquo;. Try clearing the filter or drop your file directly into the repair box above.
          </p>
        )}
      </section>
    </div>
  );
}
