"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ExternalLink, Heart, ShieldCheck, X } from "lucide-react";
import { DONATION_PRESETS, DONATION_RAILS } from "@/config/donations";

interface DonationModalProps {
  open: boolean;
  onClose: () => void;
  filename: string;
  recoveredPercentage: number | null;
  durationMs: number;
}

export function DonationModal({
  open,
  onClose,
  filename,
  recoveredPercentage,
  durationMs,
}: DonationModalProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [selectedAmount, setSelectedAmount] = useState<number>(5);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Fallback light-dismiss for browsers without native `closedby="any"` support (e.g. Safari)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
    };

    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
    };
  }, []);

  function markSupporter() {
    try {
      localStorage.setItem("repairanyfile_supporter", "1");
    } catch {
      // Ignore storage errors in private browsing
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      {...({ closedby: "any" } as Record<string, string>)}
      className="m-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl backdrop:bg-slate-950/60 backdrop:backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
            <Heart className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 id={titleId} className="text-lg font-bold">
            {durationMs === 0 ? "Support RepairAnyFile" : "File Recovered Locally"}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close contribution dialog"
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
        {durationMs === 0 ? (
          <>Help keep client-side, zero-upload file recovery free for everyone.</>
        ) : recoveredPercentage !== null ? (
          <>
            Recovered{" "}
            <span className="font-semibold text-slate-900 dark:text-white">
              {Math.round(recoveredPercentage)}%
            </span>{" "}
            of <span className="font-mono text-xs">{filename}</span> in{" "}
            <span className="font-semibold">{durationMs} ms</span>.
          </>
        ) : (
          <>
            Processed <span className="font-mono text-xs">{filename}</span> in{" "}
            <span className="font-semibold">{durationMs} ms</span>.
          </>
        )}
      </p>

      <div className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
        <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>0 bytes uploaded • Your download is completely free</span>
      </div>

      <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">
        If RepairAnyFile saved your file, consider a small voluntary contribution to
        keep this open-source tool free for everyone:
      </p>

      <div className="mt-4 grid grid-cols-3 gap-2" role="group" aria-label="Suggested contribution amount">
        {DONATION_PRESETS.map((amount) => (
          <button
            key={amount}
            type="button"
            onClick={() => setSelectedAmount(amount)}
            aria-pressed={selectedAmount === amount}
            className={`rounded-xl border py-2 text-sm font-semibold transition-colors ${
              selectedAmount === amount
                ? "border-emerald-600 bg-emerald-600 text-white"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            }`}
          >
            ${amount}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-2">
        {DONATION_RAILS.map((rail) => {
          const href =
            rail.id === "razorpay" && rail.url.includes("razorpay.me")
              ? `${rail.url}/${selectedAmount}`
              : rail.url;
          return (
            <a
              key={rail.id}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={markSupporter}
              className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-sm hover:border-emerald-500 hover:bg-emerald-50/40 dark:border-slate-700 dark:hover:bg-emerald-950/20"
            >
              <div>
                <p className="font-semibold">
                  {rail.label} (${selectedAmount})
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {rail.description}
                </p>
              </div>
              <ExternalLink className="h-4 w-4 text-slate-400" aria-hidden="true" />
            </a>
          );
        })}
      </div>

      <div className="mt-5 flex justify-end">
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          className="text-xs font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400"
        >
          Maybe later
        </button>
      </div>
    </dialog>
  );
}
