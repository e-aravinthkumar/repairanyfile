"use client";

import { useEffect, useId, useRef } from "react";
import { Coffee, ExternalLink, Heart, ShieldCheck, X } from "lucide-react";
import { DONATION_RAILS } from "@/config/donations";

interface DonationModalProps {
  open: boolean;
  onClose: () => void;
  filename: string;
  recoveredPercentage: number | null;
  durationMs: number;
}

let supportsDisplayTransition: boolean | undefined;
function canTransitionDisplay(): boolean {
  if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
  if (!window.CSS?.supports?.("transition-behavior", "allow-discrete") || !document.body) {
    return false;
  }
  const probe = document.createElement("div");
  probe.style.cssText = "transition: display 1s allow-discrete !important; display: block;";
  document.body.appendChild(probe);
  void getComputedStyle(probe).display;
  probe.style.display = "none";
  supportsDisplayTransition = getComputedStyle(probe).display === "block";
  probe.remove();
  return supportsDisplayTransition;
}

function supportsTopLayerExit(): boolean {
  return Boolean(window.CSS?.supports?.("overlay", "auto") && canTransitionDisplay());
}

async function closeTopLayer(dialog: HTMLDialogElement) {
  if (!dialog.open) return;
  if (!supportsTopLayerExit()) {
    dialog.setAttribute("data-closing", "");
    const animations = dialog.getAnimations({ subtree: true });
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise((r) => setTimeout(r, 500)),
      ]);
    }
    if (!dialog.hasAttribute("data-closing")) return;
    dialog.removeAttribute("data-closing");
  }
  dialog.close();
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

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.removeAttribute("data-closing");
      dialog.showModal();
    } else if (!open && dialog.open) {
      void closeTopLayer(dialog);
    }
  }, [open]);

  // Route native cancel (Esc) through closeTopLayer so exit animations play
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onCancel = (e: Event) => {
      e.preventDefault();
      void closeTopLayer(dialog);
    };
    dialog.addEventListener("cancel", onCancel);
    return () => dialog.removeEventListener("cancel", onCancel);
  }, []);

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
        void closeTopLayer(dialog);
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
      className="my-auto mx-4 sm:mx-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-5 text-zinc-950 shadow-2xl backdrop:bg-zinc-950/60 backdrop:backdrop-blur-xs sm:p-6 dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-50"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
            <Heart className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 id={titleId} className="text-lg font-bold">
            {durationMs === 0 ? "Support RepairAnyFile" : "File Recovered Locally"}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current && void closeTopLayer(dialogRef.current)}
          aria-label="Close contribution dialog"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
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
            of <span className="break-all font-mono text-xs">{filename}</span> in{" "}
            <span className="font-semibold">{durationMs} ms</span>.
          </>
        ) : (
          <>
            Processed <span className="break-all font-mono text-xs">{filename}</span> in{" "}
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

      <div className="mt-4 space-y-2">
        {DONATION_RAILS.map((rail, index) => (
          <div key={rail.id}>
            {index === 1 && !rail.primary && DONATION_RAILS[0]?.primary && (
              <p className="mb-2 mt-4 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Other ways to contribute
              </p>
            )}
          <a
            href={rail.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              markSupporter();
              if (dialogRef.current) {
                void closeTopLayer(dialogRef.current);
              }
            }}
            className={
              rail.primary
                ? "flex items-center justify-between rounded-xl bg-emerald-700 px-4 py-3.5 text-sm text-white shadow-sm transition-colors hover:bg-emerald-800 dark:bg-emerald-700 dark:hover:bg-emerald-600"
                : "flex items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 py-3 text-sm transition-colors hover:border-emerald-500 hover:bg-emerald-500/10 dark:border-zinc-800 dark:bg-zinc-900/50 dark:hover:border-emerald-500"
            }
          >
            <div className="flex items-center gap-3">
              {rail.primary && (
                <Coffee className="h-5 w-5 shrink-0" aria-hidden="true" />
              )}
              <div>
                <p
                  className={
                    rail.primary
                      ? "font-semibold text-white"
                      : "font-semibold text-zinc-950 dark:text-zinc-50"
                  }
                >
                  {rail.label}
                </p>
                <p
                  className={
                    rail.primary
                      ? "text-xs text-emerald-50"
                      : "text-xs text-zinc-600 dark:text-zinc-400"
                  }
                >
                  {rail.description}
                </p>
              </div>
            </div>
            <ExternalLink
              className={rail.primary ? "h-4 w-4 text-emerald-100" : "h-4 w-4 text-zinc-400"}
              aria-hidden="true"
            />
          </a>
          </div>
        ))}
      </div>

      <div className="mt-5 flex justify-end">
        <button
          type="button"
          onClick={() => dialogRef.current && void closeTopLayer(dialogRef.current)}
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg px-3 text-xs font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400"
        >
          Maybe later
        </button>
      </div>
    </dialog>
  );
}
