import type { Metadata } from "next";
import { PdfPrivacyTool } from "@/components/tools/PdfPrivacyTool";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "PDF Metadata Cleaner & Inspector - RepairAnyFile",
  description:
    "Inspect PDF version, encryption, /XRef, and /ObjStm structure, and blank Author, Creator, and Producer metadata locally without shifting xref offsets.",
  path: "/tools/pdf-privacy",
});

const HOW_IT_WORKS = [
  {
    heading: "Offset-Preserving Blanking",
    body: "Instead of rewriting the entire PDF, the cleaner replaces plaintext /Info string bytes (Author, Creator, Producer, Title, Dates) with spaces in place so every xref byte offset stays valid.",
  },
  {
    heading: "Structure Diagnostics",
    body: "Quickly checks PDF version, /Encrypt status, classic xref vs. PDF 1.5+ /XRef streams, /ObjStm object streams, and whether the closing %%EOF marker is intact.",
  },
];

const FAQS = [
  {
    question: "Are my PDFs uploaded when removing metadata?",
    answer:
      "Never. Both inspection and cleaning run strictly inside browser memory with zero server uploads.",
  },
  {
    question: "Can it strip metadata from encrypted PDFs?",
    answer:
      "No. Encrypted PDFs are flagged in the report and cannot have their encrypted /Info dictionary modified without decrypting them first.",
  },
  {
    question: "What if my PDF uses compressed XMP or object streams?",
    answer:
      "This tool safely blanks plaintext /Info string entries. Compressed XMP packets inside object streams are noted via the /ObjStm flag.",
  },
];

export default function PdfPrivacyPage() {
  return (
    <ToolPageLayout
      title="PDF Metadata Cleaner & Structure Inspector"
      subtitle="Inspect PDF version, encryption, /XRef, and /ObjStm status—and blank /Info author, creator, and date fields locally with zero uploads."
      path="/tools/pdf-privacy"
      howItWorks={HOW_IT_WORKS}
      faqs={FAQS}
    >
      <PdfPrivacyTool />
    </ToolPageLayout>
  );
}
