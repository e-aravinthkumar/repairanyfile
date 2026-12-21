import type { Metadata } from "next";
import { CorruptionScannerTool } from "@/components/tools/CorruptionScannerTool";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Zero-Byte & File Corruption Scanner - RepairAnyFile",
  description:
    "Batch-scan recovered photos, videos, PDFs, and archives locally for all-zero files, broken magic headers, and truncated trailers. Zero uploads.",
  path: "/tools/corruption-scanner",
});

const HOW_IT_WORKS = [
  {
    heading: "Fast Sliced Sampling",
    body: "Instead of loading gigabytes into RAM, the scanner reads up to 64 KB from the head, middle, and tail of each file via File.slice() so hundreds of recovered files are triaged in seconds.",
  },
  {
    heading: "Magic Bytes & Trailer Checks",
    body: "Each file's leading binary signature is checked against its filename extension alongside trailer checks (PDF %%EOF, JPEG FF D9, PNG IEND) and zero-byte density.",
  },
];

const FAQS = [
  {
    question: "Can this scan recovered SD card folders without uploading anything?",
    answer:
      "Yes. Every file slice is read inside your browser tab with zero network requests and zero server uploads.",
  },
  {
    question: "What does 100% zero bytes mean?",
    answer:
      "If all sampled bytes are 0x00, the file data was never written or was wiped during recovery. No repair tool can reconstruct content from an all-zero file.",
  },
  {
    question: "Can I export the scan summary?",
    answer:
      "Yes. Click Export CSV after scanning to download a spreadsheet of every filename, size, verdict, zero percentage, and diagnostic note.",
  },
];

export default function CorruptionScannerPage() {
  return (
    <ToolPageLayout
      title="Zero-Byte & Corruption Scanner"
      subtitle="Batch-scan recovered files locally for all-zero blocks, mismatched magic headers, and missing end markers with CSV export."
      path="/tools/corruption-scanner"
      howItWorks={HOW_IT_WORKS}
      faqs={FAQS}
    >
      <CorruptionScannerTool />
    </ToolPageLayout>
  );
}
