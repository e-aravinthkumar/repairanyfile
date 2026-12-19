"use client";

import { useState } from "react";
import { Bug, ExternalLink } from "lucide-react";
import type { RepairReport } from "@/types/repair";

interface ReportBrokenFileLinkProps {
  file: File;
  report: RepairReport;
}

const ISSUES_NEW_URL =
  "https://github.com/e-aravinthkumar/repairanyfile/issues/new";

export function ReportBrokenFileLink({
  file,
  report,
}: ReportBrokenFileLinkProps) {
  const [includeHex, setIncludeHex] = useState(false);
  const [headerHex, setHeaderHex] = useState<string | null>(null);

  async function handleToggleHex(checked: boolean) {
    setIncludeHex(checked);
    if (!checked) {
      setHeaderHex(null);
      return;
    }
    try {
      const buf = await file.slice(0, 32).arrayBuffer();
      const hex = Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, "0").toUpperCase())
        .join(" ");
      setHeaderHex(hex || "(empty)");
    } catch {
      setHeaderHex("(could not read header bytes)");
    }
  }

  const formatLabel = report.detectedFormat.toUpperCase();
  const title = `[${formatLabel}] Repair ${report.status}: ${report.issuesFound[0] || report.plainSummary}`.slice(
    0,
    120,
  );
  const bodyLines = [
    "### Repair Report",
    `- **Format:** ${formatLabel}`,
    `- **Verdict:** ${report.status}`,
    `- **File size:** ${file.size} bytes`,
    `- **Summary:** ${report.plainSummary}`,
    ...(report.issuesFound.length > 0
      ? ["- **Issues found:**", ...report.issuesFound.map((i) => `  - ${i}`)]
      : []),
    ...(includeHex && headerHex
      ? [`- **First 32 header bytes (opt-in hex):** \`${headerHex}\``]
      : []),
    "",
    "### Additional details (optional)",
    "Where did this file come from (camera, browser download, editor, etc.)?",
  ];
  const issueHref = `${ISSUES_NEW_URL}?title=${encodeURIComponent(title)}&body=${encodeURIComponent(bodyLines.join("\n"))}`;

  return (
    <div className="mt-2.5 flex flex-col gap-2 rounded-lg border border-zinc-200 bg-white/70 p-2.5 text-xs text-zinc-700 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-300">
      <label className="inline-flex cursor-pointer items-center gap-2 select-none">
        <input
          type="checkbox"
          checked={includeHex}
          onChange={(e) => void handleToggleHex(e.target.checked)}
          className="h-3.5 w-3.5 rounded border-zinc-300 text-emerald-600 focus:ring-emerald-500 dark:border-zinc-600"
        />
        <span>Include first 32 header bytes (hex)</span>
      </label>
      <a
        href={issueHref}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-[32px] shrink-0 items-center justify-center gap-1.5 rounded-md border border-zinc-300 bg-white px-2.5 py-1 font-medium text-zinc-800 transition-colors hover:border-emerald-500 hover:text-emerald-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:border-emerald-400 dark:hover:text-emerald-300"
      >
        <Bug className="h-3.5 w-3.5" aria-hidden="true" />
        Repair didn&apos;t work? Report on GitHub
        <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
      </a>
    </div>
  );
}
