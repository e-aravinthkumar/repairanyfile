"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

const MENU_ID = "mobile-nav-menu";

const NAV_LINKS = [
  { href: "/#supported-formats", label: "Supported Formats" },
  { href: "/#how-it-works", label: "How It Works" },
  { href: "/#error-guides", label: "Error Guides" },
  { href: "/tools", label: "Browser Tools" },
  { href: "/inspect", label: "Inspect File" },
  { href: "/guides", label: "Tech Guides" },
  { href: "/benchmark", label: "Benchmark" },
];

export function MobileNav() {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLUListElement>(null);

  const closeMenu = () => {
    menuRef.current?.hidePopover();
  };

  return (
    <div className="md:hidden">
      <button
        type="button"
        popoverTarget={MENU_ID}
        popoverTargetAction="toggle"
        aria-controls={MENU_ID}
        aria-expanded={open}
        aria-label={open ? "Close navigation menu" : "Open navigation menu"}
        className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-200 dark:hover:bg-zinc-800"
      >
        {open ? (
          <X className="h-5 w-5" aria-hidden="true" />
        ) : (
          <Menu className="h-5 w-5" aria-hidden="true" />
        )}
      </button>

      <ul
        ref={menuRef}
        id={MENU_ID}
        popover="auto"
        onToggle={(e) => {
          const nextOpen =
            (e.nativeEvent as ToggleEvent).newState === "open";
          setOpen(nextOpen);
        }}
        className="m-0 inset-auto right-4 top-[4.25rem] w-60 max-w-[calc(100vw-2rem)] space-y-0.5 rounded-xl border border-zinc-200 bg-white p-2 text-zinc-700 shadow-lg backdrop:bg-zinc-950/30 dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-200"
      >
        {NAV_LINKS.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={closeMenu}
              className="flex min-h-[44px] items-center rounded-lg px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
