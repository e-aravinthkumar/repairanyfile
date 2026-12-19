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
  items: SearchIndexItem[];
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

export function CommandPalette({ open, onClose, items }: CommandPaletteProps) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setQuery("");
      setActiveIndex(0);
      dialog.showModal();
      requestAnimationFrame(() => inputRef.current?.focus());
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return items.slice(0, 12);
    }
    const tokens = q.split(/\s+/).filter(Boolean);
    return items
      .filter((item) => {
        const haystack =
          `${item.title} ${item.description} ${item.category} ${item.keywords}`.toLowerCase();
        return tokens.every((tok) => haystack.includes(tok));
      })
      .slice(0, 18);
  }, [items, query]);

  const handleSelect = (item: SearchIndexItem) => {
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
      className="m-auto w-full max-w-xl rounded-2xl border border-zinc-200 bg-white p-0 text-zinc-950 shadow-2xl dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-50"
    >
      <div className="flex items-center gap-2.5 border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
        <Search className="h-4 w-4 shrink-0 text-zinc-400" aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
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
          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-zinc-200 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="max-h-[60vh] overflow-y-auto p-2">
        {results.length === 0 ? (
          <p className="px-3 py-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
            No results for &ldquo;{query}&rdquo;. Try a format like{" "}
            <span className="font-mono text-xs">mp4</span>,{" "}
            <span className="font-mono text-xs">docx</span>, or an error like{" "}
            <span className="font-mono text-xs">eocd</span>.
          </p>
        ) : (
          <ul role="listbox" aria-label="Search results" className="space-y-0.5">
            {results.map((item, idx) => {
              const active = idx === activeIndex;
              return (
                <li key={`${item.kind}-${item.href}`} role="option" aria-selected={active}>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => handleSelect(item)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                      active
                        ? "bg-zinc-100 text-zinc-950 dark:bg-zinc-800 dark:text-zinc-50"
                        : "text-zinc-700 hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-800/60"
                    }`}
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-900">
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
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="flex items-center justify-between border-t border-zinc-200 px-4 py-2 font-mono text-[11px] text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
        <span>{items.length} local routes indexed</span>
        <span>↑↓ navigate · ↵ open · esc close</span>
      </div>
    </dialog>
  );
}
