"use client";

import { FolderOpen } from "lucide-react";

// Kept in sync with OPEN_FILE_PICKER_EVENT in RepairDropzone. Duplicated as a
// literal so this tiny hero button does not pull the drop zone into its chunk.
const OPEN_FILE_PICKER_EVENT = "raf-open-file-picker";

export function SelectFileButton({ label = "Select Corrupted File" }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => {
        window.dispatchEvent(new Event(OPEN_FILE_PICKER_EVENT));
      }}
      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md border border-emerald-800 bg-emerald-700 px-3 py-2 text-[13px] font-semibold sm:px-4 sm:text-sm text-white shadow-[2px_2px_0_0_#064e3b] transition-all hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
    >
      <FolderOpen className="h-4 w-4" aria-hidden="true" />
      {label}
    </button>
  );
}
