import type { Metadata } from "next";
import { DataValidatorTool } from "@/components/tools/DataValidatorTool";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Local JSON, XML & CSV Validator and Auto-Fixer - RepairAnyFile",
  description:
    "Validate and repair broken JSON, XML, CSV, and SVG files locally in your browser. Fix trailing commas, unclosed braces/tags/quotes, and strip NUL bytes with zero uploads.",
  path: "/tools/data-validator",
});

const FAQS = [
  {
    question: "What syntax errors can the local data fixer repair?",
    answer:
      "It strips NUL bytes and UTF-8 BOM glitches, removes trailing commas and closes truncated braces/brackets in JSON, closes unclosed tags in XML/SVG, and closes dangling quotes in CSV files.",
  },
  {
    question: "Why use a local validator instead of pasting JSON/CSV into an online tool?",
    answer:
      "Customer exports, API payloads, and configuration files often contain sensitive data or secrets. Here, your file is processed 100% locally in WebAssembly and never leaves your browser.",
  },
  {
    question: "Does it format valid JSON cleanly?",
    answer:
      "Yes. Valid or repaired JSON is automatically pretty-printed with 2-space indentation so you can inspect, copy, or download it.",
  },
];

export default function DataValidatorPage() {
  return (
    <ToolPageLayout
      title="JSON, XML & CSV Validator & Fixer"
      subtitle="Validate, auto-repair syntax errors (unclosed braces, tags, quotes, and NUL bytes), pretty-print JSON, and download clean files 100% locally."
      path="/tools/data-validator"
      faqs={FAQS}
    >
      <DataValidatorTool />
    </ToolPageLayout>
  );
}
