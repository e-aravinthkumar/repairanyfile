import type { Metadata } from "next";
import { FileCompareTool } from "@/components/tools/FileCompareTool";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Two-File Byte & Hex Compare Tool - RepairAnyFile",
  description:
    "Compare any two files byte-by-byte locally in your browser with SHA-256 verification and side-by-side hex and ASCII diff output. Zero uploads.",
  path: "/tools/file-compare",
});

const HOW_IT_WORKS = [
  {
    heading: "SHA-256 + Byte-by-Byte Diff",
    body: "Computes SHA-256 hashes for both files via WebCrypto SubtleCrypto, then scans 16-byte blocks in local memory to report exact byte differences and size deltas.",
  },
  {
    heading: "Compare Any Two Files",
    body: "Unlike Hex Diff (which compares one file before and after repair), this tool compares any original, backup, re-saved, or transferred copy side by side.",
  },
];

const FAQS = [
  {
    question: "Are my files uploaded to compare them?",
    answer:
      "Never. Both files are hashed and compared exclusively inside your browser tab using WebCrypto and TypedArrays.",
  },
  {
    question: "What file size limit applies?",
    answer:
      "Files up to 50 MB each can be compared byte-by-byte smoothly in browser memory.",
  },
  {
    question: "When should I use Hex Diff instead?",
    answer:
      "Use Hex Diff when you want to see what our Rust/WASM repair engine changes on a single corrupted file; use File Compare to diff any two separate files.",
  },
];

export default function FileComparePage() {
  return (
    <ToolPageLayout
      title="Two-File Byte & Hex Compare"
      subtitle="Compare any two files byte-for-byte with SHA-256 checksums and side-by-side hex and ASCII diffs 100% locally in your browser."
      path="/tools/file-compare"
      howItWorks={HOW_IT_WORKS}
      faqs={FAQS}
    >
      <FileCompareTool />
    </ToolPageLayout>
  );
}
