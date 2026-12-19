import type { ReactNode } from "react";

const INLINE_CODE = /(`[^`\n]+`)/g;

/** Renders `backtick` spans in content strings as <code> elements. */
export function renderInlineCode(text: string): ReactNode {
  const parts = text.split(INLINE_CODE);
  if (parts.length === 1) return text;
  return parts.map((part, i) =>
    part.length > 2 && part.startsWith("`") && part.endsWith("`") ? (
      <code
        key={i}
        className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[0.85em] text-slate-800 dark:bg-slate-800 dark:text-slate-200"
      >
        {part.slice(1, -1)}
      </code>
    ) : (
      part
    ),
  );
}

/** Drops the backtick markers for plain-text contexts (JSON-LD, search, meta). */
export function stripInlineCode(text: string): string {
  return text.replace(INLINE_CODE, (m) => m.slice(1, -1));
}
