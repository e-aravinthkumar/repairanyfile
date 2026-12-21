import type { Metadata } from "next";
import { ExifPrivacyTool } from "@/components/tools/ExifPrivacyTool";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "EXIF Viewer & Metadata Stripper (No Upload) - RepairAnyFile",
  description:
    "Inspect hidden camera model, timestamps, and GPS coordinates in JPEG, PNG, and WebP photos—and strip EXIF/XMP metadata losslessly in your browser.",
  path: "/tools/exif-privacy",
});

const FAQS = [
  {
    question: "Does stripping EXIF metadata re-compress or reduce photo quality?",
    answer:
      "No. Our WebAssembly metadata stripper removes APP1 EXIF, XMP, IPTC, and PNG text/eXIf chunks directly at the container level while keeping every compressed pixel untouched.",
  },
  {
    question: "Which metadata tags can this tool detect and remove?",
    answer:
      "It reads and removes camera make/model, lens details, capture timestamps, software tags, GPS latitude/longitude coordinates, XMP packets, JPEG comments, and PNG tEXt/iTXt/eXIf chunks.",
  },
  {
    question: "Why strip EXIF locally instead of using an online uploader?",
    answer:
      "Uploading a photo that contains GPS coordinates to a third-party server exposes your location before it is removed. Running in WebAssembly ensures your original photo never leaves your device.",
  },
];

const HOW_IT_WORKS = [
  {
    heading: "Container-Level Stripping",
    body: "Rather than re-encoding pixels, the WebAssembly engine removes JPEG APP1 EXIF/XMP/IPTC segments, PNG eXIf/tEXt/iTXt chunks, and WebP EXIF/XMP chunks while copying the compressed image stream verbatim.",
  },
  {
    heading: "Zero Pre-Strip Exposure",
    body: "Photos containing home GPS coordinates, capture timestamps, and camera serial numbers are inspected and cleaned strictly in local browser memory—never uploaded before removal.",
  },
];

export default function ExifPrivacyPage() {
  return (
    <ToolPageLayout
      title="EXIF & Photo Metadata Stripper"
      subtitle="Inspect hidden camera, software, and GPS location tags inside JPEG, PNG, and WebP images—then strip all metadata losslessly with zero uploads."
      path="/tools/exif-privacy"
      howItWorks={HOW_IT_WORKS}
      faqs={FAQS}
    >
      <ExifPrivacyTool />
    </ToolPageLayout>
  );
}
