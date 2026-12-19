import type { LucideIcon } from "lucide-react";

export type IconTileTone = "emerald" | "blue" | "amber" | "zinc";

const TONES: Record<IconTileTone, string> = {
  emerald:
    "bg-emerald-200 text-emerald-950 dark:bg-emerald-400 dark:text-zinc-950",
  blue: "bg-sky-200 text-sky-950 dark:bg-sky-400 dark:text-zinc-950",
  amber: "bg-amber-200 text-amber-950 dark:bg-amber-400 dark:text-zinc-950",
  zinc: "bg-zinc-200 text-zinc-900 dark:bg-zinc-300 dark:text-zinc-950",
};

const SIZES = {
  sm: { box: "h-8 w-8", icon: "h-4 w-4" },
  md: { box: "h-10 w-10", icon: "h-5 w-5" },
} as const;

interface IconTileProps {
  icon: LucideIcon;
  tone?: IconTileTone;
  size?: keyof typeof SIZES;
  className?: string;
}

/**
 * Solid icon tile: 2px dark border, 6px radius, thick stroke.
 * Tilts slightly when its parent `.group` is hovered (skipped for reduced motion).
 */
export function IconTile({
  icon: Icon,
  tone = "emerald",
  size = "md",
  className = "",
}: IconTileProps) {
  const s = SIZES[size];
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-md border-2 border-zinc-900 dark:border-zinc-950 ${s.box} ${TONES[tone]} transition-transform duration-150 motion-safe:group-hover:-rotate-6 ${className}`}
    >
      <Icon className={s.icon} strokeWidth={2.25} />
    </span>
  );
}
