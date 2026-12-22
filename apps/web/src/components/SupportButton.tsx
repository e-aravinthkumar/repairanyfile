"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Heart } from "lucide-react";

// The donation dialog (and the Razorpay button it injects) is only fetched and
// rendered after the visitor asks for it, so it never appears in the
// prerendered HTML and its code is not part of the initial page bundle.
const loadDonationModal = () => import("@/components/DonationModal");
const DonationModal = dynamic(
  () => loadDonationModal().then((mod) => mod.DonationModal),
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
        onPointerEnter={() => void loadDonationModal()}
        onPointerDown={() => void loadDonationModal()}
        onFocus={() => void loadDonationModal()}
        aria-haspopup="dialog"
        aria-label="Support the project"
        className="inline-flex h-11 w-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-zinc-200 bg-white text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-100 hover:text-zinc-950 active:bg-zinc-200 sm:h-9 sm:w-auto sm:px-3.5 dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
      >
        <Heart className="h-3.5 w-3.5 shrink-0 text-rose-500/80" aria-hidden="true" />
        <span className="hidden sm:inline">Support the project</span>
      </button>
      {open && (
        <DonationModal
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
