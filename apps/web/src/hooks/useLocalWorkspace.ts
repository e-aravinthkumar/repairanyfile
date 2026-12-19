"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

export interface WorkspaceEntry {
  href: string;
  title: string;
  kind: "format" | "fix" | "recover" | "tool" | "guide" | "page";
  category?: string;
}

const RECENT_KEY = "raf_recent_items_v1";
const FAVORITES_KEY = "raf_favorite_items_v1";
const MAX_RECENT = 6;
const EMPTY_JSON = "[]";

function subscribe(callback: () => void) {
  window.addEventListener("raf-workspace-change", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("raf-workspace-change", callback);
    window.removeEventListener("storage", callback);
  };
}

function subscribeHydrated() {
  return () => {};
}

function readRaw(key: string): string {
  try {
    return window.localStorage.getItem(key) ?? EMPTY_JSON;
  } catch {
    return EMPTY_JSON;
  }
}

function parseEntries(raw: string): WorkspaceEntry[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStorage(key: string, items: WorkspaceEntry[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(items));
    window.dispatchEvent(new CustomEvent("raf-workspace-change"));
  } catch {
    // Ignore storage quota or private-mode failures.
  }
}

export function useLocalWorkspace() {
  const recentRaw = useSyncExternalStore(
    subscribe,
    () => readRaw(RECENT_KEY),
    () => EMPTY_JSON,
  );
  const favoritesRaw = useSyncExternalStore(
    subscribe,
    () => readRaw(FAVORITES_KEY),
    () => EMPTY_JSON,
  );
  const hydrated = useSyncExternalStore(
    subscribeHydrated,
    () => true,
    () => false,
  );

  const recent = useMemo(() => parseEntries(recentRaw), [recentRaw]);
  const favorites = useMemo(() => parseEntries(favoritesRaw), [favoritesRaw]);

  const trackRecent = useCallback((entry: WorkspaceEntry) => {
    const current = parseEntries(readRaw(RECENT_KEY));
    const next = [entry, ...current.filter((item) => item.href !== entry.href)].slice(
      0,
      MAX_RECENT,
    );
    writeStorage(RECENT_KEY, next);
  }, []);

  const toggleFavorite = useCallback((entry: WorkspaceEntry) => {
    const current = parseEntries(readRaw(FAVORITES_KEY));
    const exists = current.some((item) => item.href === entry.href);
    const next = exists
      ? current.filter((item) => item.href !== entry.href)
      : [entry, ...current];
    writeStorage(FAVORITES_KEY, next);
  }, []);

  const isFavorite = useCallback(
    (href: string) => favorites.some((item) => item.href === href),
    [favorites],
  );

  return {
    recent,
    favorites,
    hydrated,
    trackRecent,
    toggleFavorite,
    isFavorite,
  };
}
