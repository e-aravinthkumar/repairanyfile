import type { Metadata } from "next";
import { HashCheckerTool } from "@/components/tools/HashCheckerTool";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Local SHA-256 & CRC32 File Checksum Verifier - RepairAnyFile",
  description:
    "Compute SHA-256, SHA-1, SHA-512, and IEEE CRC32 file hashes locally in your browser using WebCrypto. Verify downloads without uploading any file.",
  path: "/tools/hash-check",
});

const FAQS = [
  {
    question: "How are file hashes computed without uploading the file?",
    answer:
      "Your browser's native WebCrypto SubtleCrypto API computes SHA-256, SHA-1, and SHA-512 locally in memory alongside an IEEE CRC32 checksum—zero bytes leave your device.",
  },
  {
    question: "How do I verify a downloaded file against an official checksum?",
    answer:
      "Drop the file above, then paste the publisher's expected SHA-256, SHA-1, SHA-512, or CRC32 string into the verification box to confirm an exact match.",
  },
  {
    question: "Can CRC32 mismatches indicate file corruption?",
    answer:
      "Yes. Formats like PNG and ZIP store CRC32 checksums inside each chunk or entry; a mismatch confirms bit-level corruption or truncation.",
  },
];

export default function HashCheckPage() {
  return (
    <ToolPageLayout
      title="SHA-256 & CRC32 Checksum Verifier"
      subtitle="Calculate SHA-256, SHA-1, SHA-512, and IEEE CRC32 checksums locally in your browser and verify file integrity against an expected hash."
      path="/tools/hash-check"
      faqs={FAQS}
    >
      <HashCheckerTool />
    </ToolPageLayout>
  );
}
