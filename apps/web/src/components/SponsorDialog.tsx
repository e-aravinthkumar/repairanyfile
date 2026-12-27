"use client";

import { useEffect, useId, useRef } from "react";
import { ArrowUpRight, Coffee, HeartHandshake, ShieldCheck, X } from "lucide-react";
import { SPONSORSHIP_CHANNELS } from "@/config/sponsorship";

interface SponsorDialogProps {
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

export function SponsorDialog({
  open,
  onClose,
  filename,
  recoveredPercentage,
  durationMs,
}: SponsorDialogProps) {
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

  function recordSponsorClick() {
    try {
      localStorage.setItem("repairanyfile_supporter", "1");
    } catch {
      // Ignore storage errors in private browsing
    }
  }

  const primaryChannel = SPONSORSHIP_CHANNELS.find((c) => c.primary);
  const secondaryChannels = SPONSORSHIP_CHANNELS.filter((c) => !c.primary);
  const hasJobSummary = durationMs > 0;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      {...({ closedby: "any" } as Record<string, string>)}
      className="my-auto mx-4 sm:mx-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-md border border-zinc-200 border-t-4 border-t-emerald-500 bg-white p-0 text-zinc-950 shadow-lg backdrop:bg-zinc-950/65 backdrop:backdrop-blur-xs dark:border-zinc-800 dark:border-t-emerald-500 dark:bg-[#111113] dark:text-zinc-50"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-zinc-200 px-5 py-4 dark:border-zinc-800">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border-2 border-zinc-900 bg-emerald-50 text-emerald-700 dark:border-zinc-700 dark:bg-emerald-950/50 dark:text-emerald-400">
            <HeartHandshake className="h-5 w-5" strokeWidth={2.25} aria-hidden="true" />
          </div>
          <div>
            <h1 id={titleId} className="text-base font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
              {hasJobSummary ? "File Recovered Locally" : "Sponsor RepairAnyFile"}
            </h1>
            <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Open-source · MIT License
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current && void closeTopLayer(dialogRef.current)}
          aria-label="Close sponsorship dialog"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-transparent text-zinc-500 transition-colors hover:border-zinc-200 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Body */}
      <div className="space-y-4 p-5">
        {hasJobSummary && (
          <dl className="grid grid-cols-3 divide-x divide-zinc-200 overflow-hidden rounded-md border border-zinc-200 bg-zinc-50 dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-950/60">
            <div className="min-w-0 px-3 py-2.5">
              <dt className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                File
              </dt>
              <dd className="mt-0.5 truncate font-mono text-xs font-medium text-zinc-900 dark:text-zinc-100" title={filename}>
                {filename}
              </dd>
            </div>
            <div className="px-3 py-2.5">
              <dt className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Recovered
              </dt>
              <dd className="mt-0.5 font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                {recoveredPercentage !== null ? `${Math.round(recoveredPercentage)}%` : "Processed"}
              </dd>
            </div>
            <div className="px-3 py-2.5">
              <dt className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Time
              </dt>
              <dd className="mt-0.5 font-mono text-xs font-medium text-zinc-900 dark:text-zinc-100">
                {durationMs} ms
              </dd>
            </div>
          </dl>
        )}

        <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
          RepairAnyFile is free, runs 100% locally in your browser, and stays free. Optional sponsorship helps maintain the Rust/WASM repair engines and browser tools.
        </p>

        {/* Primary channel */}
        {primaryChannel && (
          <a
            href={primaryChannel.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              recordSponsorClick();
              if (dialogRef.current) {
                void closeTopLayer(dialogRef.current);
              }
            }}
            className="press-card flex min-h-[56px] items-center justify-between gap-3 rounded-md border border-emerald-700 bg-emerald-600 px-4 py-3 text-sm text-white hover:bg-emerald-700 dark:border-emerald-500 dark:bg-emerald-600 dark:hover:bg-emerald-500"
          >
            <div className="flex items-center gap-3">
              <Coffee className="h-5 w-5 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold leading-tight text-white">
                  {primaryChannel.label}
                </p>
                <p className="mt-0.5 text-xs text-emerald-50">
                  {primaryChannel.description}
                </p>
              </div>
            </div>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-emerald-100" aria-hidden="true" />
          </a>
        )}

        {/* Secondary channels */}
        {secondaryChannels.length > 0 && (
          <div>
            <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Other channels
            </p>
            <div className="divide-y divide-zinc-200 overflow-hidden rounded-md border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-[#111113]">
              {secondaryChannels.map((channel) => (
                <a
                  key={channel.id}
                  href={channel.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    recordSponsorClick();
                    if (dialogRef.current) {
                      void closeTopLayer(dialogRef.current);
                    }
                  }}
                  className="group flex min-h-[52px] items-center justify-between gap-3 px-3.5 py-2.5 text-sm transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-900/70"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-zinc-900 group-hover:text-emerald-700 dark:text-zinc-100 dark:group-hover:text-emerald-400">
                        {channel.label}
                      </span>
                      {channel.regionTag && (
                        <span className="rounded-sm border border-zinc-200 bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                          {channel.regionTag}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                      {channel.description}
                    </p>
                  </div>
                  <ArrowUpRight
                    className="h-4 w-4 shrink-0 text-zinc-400 transition-colors group-hover:text-emerald-600 dark:group-hover:text-emerald-400"
                    aria-hidden="true"
                  />
                </a>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between gap-3 border-t border-zinc-200 bg-zinc-50/70 px-5 py-3 dark:border-zinc-800 dark:bg-zinc-950/50">
        <div className="flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-400">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <span>0 bytes uploaded · External checkout</span>
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current && void closeTopLayer(dialogRef.current)}
          className="inline-flex min-h-[40px] items-center justify-center rounded-md border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-[#111113] dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          Close
        </button>
      </div>
    </dialog>
  );
}
