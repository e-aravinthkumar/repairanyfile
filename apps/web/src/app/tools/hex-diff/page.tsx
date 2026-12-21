import type { Metadata } from "next";
import { HexDiffTool } from "@/components/tools/HexDiffTool";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Corrupted vs. Repaired Binary Hex Diff Tool - RepairAnyFile",
  description:
    "Inspect exact byte-level hex and ASCII changes made when repairing corrupted JPEG, PNG, MP4, PDF, WAV, or ZIP files locally in WebAssembly.",
  path: "/tools/hex-diff",
});

const FAQS = [
  {
    question: "What does the Corrupted vs. Repaired Hex Diff show?",
    answer:
      "It runs our Rust/WASM repair engine in memory and highlights the exact byte offsets that were patched, inserted (such as missing JPEG DHT tables, PNG IEND, or ZIP Central Directories), or trimmed.",
  },
  {
    question: "Does this modify my original file on disk?",
    answer:
      "No. Both the original file and the repaired output live only inside browser memory for comparison.",
  },
  {
    question: "Why are some repairs shown as inserted tail bytes?",
    answer:
      "When a file is truncated before its end marker or trailing index—like PNG IEND, JPEG EOI, PDF %%EOF/xref, or ZIP EOCD—the repair engine appends the reconstructed trailer at the end offset.",
  },
];

const HOW_IT_WORKS = [
  {
    heading: "Transparent Byte-Level Verification",
    body: "Compare the original buffer against the repaired output produced by the Rust/WASM engine to see every changed offset in hex and ASCII before trusting or replacing a backup.",
  },
  {
    heading: "Headers, Checksums & Trailers",
    body: "Most structural repairs touch only a handful of bytes—such as RIFF chunk sizes, PNG CRC32s, missing JPEG SOI/EOI markers, PDF xref tables, or rebuilt ZIP Central Directories—leaving payloads intact.",
  },
];

export default function HexDiffPage() {
  return (
    <ToolPageLayout
      title="Corrupted vs. Repaired Hex Diff"
      subtitle="See the exact hex and ASCII bytes our WebAssembly repair engine patches, inserts, or trims so you can verify every structural fix transparently."
      path="/tools/hex-diff"
      howItWorks={HOW_IT_WORKS}
      faqs={FAQS}
    >
      <HexDiffTool />
    </ToolPageLayout>
  );
}
