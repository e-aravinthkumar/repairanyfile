import type { Metadata } from "next";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { ZipSalvageTool } from "@/components/tools/ZipSalvageTool";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Extract Files from Corrupted ZIP, XLSX & DOCX (No Upload) - RepairAnyFile",
  description:
    "Scan local PK headers inside damaged ZIP, XLSX, DOCX, or PPTX archives and extract healthy files individually or rebuild the Central Directory locally.",
  path: "/tools/zip-salvage",
});

const FAQS = [
  {
    question: "How can files be extracted if the ZIP Central Directory is missing?",
    answer:
      "Every file inside a ZIP, XLSX, DOCX, or PPTX starts with a 30-byte Local File Header (PK\\x03\\x04). Our scanner finds those local headers sequentially so healthy entries can be decompressed even when the trailing Central Directory is missing.",
  },
  {
    question: "Does this work on corrupted Excel (.xlsx) and Word (.docx) files?",
    answer:
      "Yes. Modern Office files (.xlsx, .docx, .pptx) are ZIP containers. You can extract intact XML sheets/media individually or click Rebuild Full Archive to synthesize a new Central Directory.",
  },
  {
    question: "Can encrypted ZIP entries be extracted without a password?",
    answer:
      "No. Encrypted entries are flagged as encrypted in the table and cannot be decrypted without the original password.",
  },
];

export default function ZipSalvagePage() {
  return (
    <ToolPageLayout
      title="Damaged ZIP & Office Entry Extractor"
      subtitle="Scan local PK\x03\x04 headers inside corrupted ZIP, XLSX, DOCX, and PPTX archives to extract intact files individually or rebuild the archive locally."
      path="/tools/zip-salvage"
      faqs={FAQS}
    >
      <ZipSalvageTool />
    </ToolPageLayout>
  );
}
