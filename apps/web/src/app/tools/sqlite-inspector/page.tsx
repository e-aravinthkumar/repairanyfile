import type { Metadata } from "next";
import { SqliteInspectorTool } from "@/components/tools/SqliteInspectorTool";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "SQLite Header & Page Health Checker - RepairAnyFile",
  description:
    "Inspect SQLite 3 magic bytes, page size, WAL mode, freelist bounds, and B-tree page health locally with a copyable .recover CLI command.",
  path: "/tools/sqlite-inspector",
});

const HOW_IT_WORKS = [
  {
    heading: "100-Byte Header Geometry",
    body: "Reads bytes 0–99 of your database to verify the SQLite format 3 magic string, power-of-two page size, header vs. actual page count, text encoding, and freelist trunk bounds.",
  },
  {
    heading: "B-Tree Page Health Sampling",
    body: "Checks up to the first 256 pages for valid B-tree page-type bytes (0x02, 0x05, 0x0A, 0x0D) and flags WAL-mode databases so you remember to back up -wal and -shm files.",
  },
];

const FAQS = [
  {
    question: "Does this modify or upload my SQLite database?",
    answer:
      "No. It is strictly read-only and processes at most the first 4 MB locally in browser memory.",
  },
  {
    question: "What should I do if WAL mode is detected?",
    answer:
      "Always keep backups of the companion -wal and -shm files alongside your main .db file so uncommitted transactions are preserved.",
  },
  {
    question: "When should I use sqlite3 .recover instead of header repair?",
    answer:
      "Header repair fixes bad magic bytes, page counts, and trailing partial pages. If internal B-tree table pages are damaged, run the provided .recover command on a backup copy.",
  },
];

export default function SqliteInspectorPage() {
  return (
    <ToolPageLayout
      title="SQLite Header & Page Health Checker"
      subtitle="Diagnose SQLite 3 header mismatches, WAL mode, trailing partial pages, and B-tree page health 100% locally in your browser."
      path="/tools/sqlite-inspector"
      howItWorks={HOW_IT_WORKS}
      faqs={FAQS}
    >
      <SqliteInspectorTool />
    </ToolPageLayout>
  );
}
