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
        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 active:bg-rose-200 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-950"
      >
        <Heart className="h-3.5 w-3.5 text-rose-500" aria-hidden="true" />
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
