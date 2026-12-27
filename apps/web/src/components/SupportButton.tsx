"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { HeartHandshake } from "lucide-react";

// The sponsorship dialog is only fetched and rendered after the visitor asks for
// it, so it never appears in the prerendered HTML and its code is not part of
// the initial page bundle.
const loadSponsorDialog = () => import("@/components/SponsorDialog");
const SponsorDialog = dynamic(
  () => loadSponsorDialog().then((mod) => mod.SponsorDialog),
  { ssr: false },
);

export function SupportButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        // Warm the dialog chunk on hover/touch/focus so it opens without a visible delay.
        onPointerEnter={() => void loadSponsorDialog()}
        onPointerDown={() => void loadSponsorDialog()}
        onFocus={() => void loadSponsorDialog()}
        aria-haspopup="dialog"
        aria-label="Sponsor RepairAnyFile"
        className="inline-flex h-11 w-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-zinc-300 bg-white text-xs font-medium text-zinc-700 transition-colors hover:border-emerald-500 hover:bg-emerald-50/50 hover:text-emerald-800 active:bg-emerald-100/60 sm:h-9 sm:w-auto sm:px-3 dark:border-zinc-700 dark:bg-[#111113] dark:text-zinc-300 dark:hover:border-emerald-500 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300"
      >
        <HeartHandshake className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
        <span className="hidden sm:inline">Sponsor</span>
      </button>
      {open && (
        <SponsorDialog
          open={true}
          onClose={() => setOpen(false)}
          filename="RepairAnyFile"
          recoveredPercentage={null}
          durationMs={0}
        />
      )}
    </>
  );
}
