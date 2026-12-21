"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  FileCode2,
  LifeBuoy,
  Search,
  Wrench,
  X,
} from "lucide-react";
import type { SearchIndexItem } from "@/data/searchIndex";

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

let cachedItems: SearchIndexItem[] | null = null;
let inflightPromise: Promise<SearchIndexItem[]> | null = null;

function loadSearchIndex(): Promise<SearchIndexItem[]> {
  if (cachedItems) return Promise.resolve(cachedItems);
  if (!inflightPromise) {
    inflightPromise = fetch("/search-index.json")
      .then((res) => (res.ok ? res.json() : []))
      .then((data: SearchIndexItem[]) => {
        cachedItems = Array.isArray(data) ? data : [];
        return cachedItems;
      })
      .catch(() => {
        inflightPromise = null;
        return [];
      });
  }
  return inflightPromise;
}

function KindIcon({ kind }: { kind: SearchIndexItem["kind"] }) {
  switch (kind) {
    case "format":
      return <FileCode2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />;
    case "tool":
      return <Wrench className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />;
    case "recover":
      return <LifeBuoy className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />;
    default:
      return <BookOpen className="h-4 w-4 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />;
  }
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<SearchIndexItem[] | null>(cachedItems);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const loading = open && items === null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      requestAnimationFrame(() => inputRef.current?.focus());
      if (!cachedItems) {
        void loadSearchIndex().then((loaded) => {
          setItems(loaded);
        });
      }
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const results = useMemo(() => {
    const list = items ?? [];
    const q = query.trim().toLowerCase();
    if (!q) {
      return list.slice(0, 12);
    }
    const tokens = q.split(/\s+/).filter(Boolean);
    return list
      .filter((item) => {
        const haystack =
          `${item.title} ${item.description} ${item.category} ${item.keywords}`.toLowerCase();
        return tokens.every((tok) => haystack.includes(tok));
      })
      .slice(0, 18);
  }, [items, query]);

  const activeOptionId =
    results.length > 0 ? `cmd-option-${activeIndex}` : undefined;

  const handleSelect = (item: SearchIndexItem) => {
    setQuery("");
    setActiveIndex(0);
    onClose();
    router.push(item.href);
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      aria-label="Search RepairAnyFile formats, errors, and tools"
      className="m-auto w-[calc(100%-2rem)] max-w-xl rounded-md border border-zinc-900 bg-white p-0 text-zinc-950 shadow-[4px_4px_0_0_#18181b] dark:border-zinc-700 dark:bg-[#111113] dark:text-zinc-50 dark:shadow-[4px_4px_0_0_#27272a]"
    >
      <div className="flex items-center gap-2.5 border-b border-zinc-200 px-3.5 py-3 dark:border-zinc-800">
        <Search className="h-4 w-4 shrink-0 text-zinc-400" aria-hidden="true" />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-label="Search formats, error codes, or tools"
          aria-expanded={open}
          aria-controls="cmd-listbox"
          aria-activedescendant={activeOptionId}
          aria-autocomplete="list"
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              onClose();
            } else if (e.key === "ArrowDown") {
              e.preventDefault();
              setActiveIndex((prev) =>
                results.length ? (prev + 1) % results.length : 0,
              );
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActiveIndex((prev) =>
                results.length ? (prev - 1 + results.length) % results.length : 0,
              );
            } else if (e.key === "Enter" && results[activeIndex]) {
              e.preventDefault();
              handleSelect(results[activeIndex]);
            }
          }}
          placeholder="Search formats, error codes (moov, eocd, 0xc00d36c4), or tools..."
          className="flex-1 bg-transparent text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none dark:text-zinc-50"
        />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close search"
          className="inline-flex h-7 w-7 items-center justify-center rounded border border-zinc-200 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="max-h-[60vh] overflow-y-auto p-1.5">
        {loading ? (
          <p className="px-3 py-8 text-center font-mono text-xs text-zinc-500 dark:text-zinc-400">
            Loading local search index…
          </p>
        ) : results.length === 0 ? (
          <p className="px-3 py-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
            No results for &ldquo;{query}&rdquo;. Try{" "}
            <span className="font-mono text-xs">mp4</span>,{" "}
            <span className="font-mono text-xs">docx</span>, or{" "}
            <span className="font-mono text-xs">eocd</span>.
          </p>
        ) : (
          <ul id="cmd-listbox" role="listbox" aria-label="Search results" className="space-y-0.5">
            {results.map((item, idx) => {
              const active = idx === activeIndex;
              return (
                <li
                  key={`${item.kind}-${item.href}`}
                  id={`cmd-option-${idx}`}
                  role="option"
                  aria-selected={active}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => handleSelect(item)}
                  className={`flex cursor-pointer items-center gap-3 rounded px-2.5 py-2 text-left transition-colors ${
                    active
                      ? "bg-zinc-100 text-zinc-950 dark:bg-zinc-800 dark:text-zinc-50"
                      : "text-zinc-700 hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-800/60"
                  }`}
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-900">
                    <KindIcon kind={item.kind} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">
                      {item.title}
                    </span>
                    <span className="block truncate font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                      {item.category} · {item.description}
                    </span>
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-zinc-400" aria-hidden="true" />
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="flex items-center justify-between border-t border-zinc-200 px-3.5 py-2 font-mono text-[11px] text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
        <span>
          {items && items.length > 0 ? `${items.length} local routes` : "On-demand local index"}
        </span>
        <span>↑↓ · ↵ open · esc close</span>
      </div>
    </dialog>
  );
}
