import type { Metadata } from "next";
import { FileIdentifierTool } from "@/components/tools/FileIdentifierTool";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "File Identifier by Magic Bytes - RepairAnyFile",
  description:
    "Detect the real format of .bin, .tmp, .chk, or extensionless files locally using binary magic bytes. Fix wrong extensions or broken headers in-browser.",
  path: "/tools/file-identifier",
});

const FAQS = [
  {
    question: "How does magic byte file identification work?",
    answer:
      "Operating systems use filename extensions like .jpg or .pdf, which can be lost during recovery or renamed to .chk/.bin. Every real file format starts with unique binary header bytes (magic numbers) such as FF D8 FF for JPEG or 25 50 44 46 for PDF.",
  },
  {
    question: "Can this identify CHKDSK .chk or recovered SD card files?",
    answer:
      "Yes. Drop any .chk, .tmp, or .bin file and the WebAssembly detector inspects its leading signatures and container markers locally, then lets you download it with the matching extension or run structural repair.",
  },
  {
    question: "Are my unknown files uploaded to a server?",
    answer:
      "Never. All signature inspection and repair run 100% locally inside your browser using WebAssembly.",
  },
];

const HOW_IT_WORKS = [
  {
    heading: "Magic Byte Signature Detection",
    body: "Instead of trusting renamed extensions like .chk, .tmp, or .bin, the detector inspects leading binary signatures (e.g., FF D8 FF for JPEG, %PDF- for PDF, PK\\x03\\x04 for ZIP/Office, and ftyp brands for MP4/MOV/HEIC).",
  },
  {
    heading: "Rename or Repair in One Flow",
    body: "Once the true container format is confirmed, download a copy with the proper extension immediately or pass the file straight to the matching WebAssembly structural repair engine.",
  },
];

export default function FileIdentifierPage() {
  return (
    <ToolPageLayout
      title="Magic Bytes & File Type Identifier"
      subtitle="Drop any unknown, extensionless, .bin, .tmp, or .chk file to detect its true binary format, view leading magic hex bytes, fix its extension, or repair it locally."
      path="/tools/file-identifier"
      howItWorks={HOW_IT_WORKS}
      faqs={FAQS}
    >
      <FileIdentifierTool />
    </ToolPageLayout>
  );
}
