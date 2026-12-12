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
        // Warm the dialog chunk on hover/focus so it opens without a visible delay.
        onPointerEnter={() => void loadDonationModal()}
        onFocus={() => void loadDonationModal()}
        aria-haspopup="dialog"
        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-slate-200 bg-transparent px-3.5 py-2 text-xs font-medium text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 active:bg-slate-200 dark:border-slate-800 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:bg-slate-800/70 dark:hover:text-white"
      >
        <Heart className="h-3.5 w-3.5 text-rose-500/80" aria-hidden="true" />
        Support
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
