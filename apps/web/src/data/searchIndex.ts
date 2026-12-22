import { FIX_ISSUE_PAGES } from "@/data/fixGuides";
import { FORMAT_SEO_PAGES } from "@/data/formats";
import { RECOVERY_SCENARIOS } from "@/data/recoveryScenarios";
import { TECH_GUIDES } from "@/data/techGuides";
import { stripInlineCode } from "@/lib/inlineCode";

export type SearchItemKind = "format" | "fix" | "recover" | "tool" | "guide" | "page";

export interface SearchIndexItem {
  href: string;
  title: string;
  description: string;
  kind: SearchItemKind;
  category: string;
  keywords: string;
}

export const BROWSER_TOOLS = [
  {
    href: "/tools/file-identifier",
    title: "File Identifier",
    description: "Detect real file type from leading magic bytes in hex.",
    keywords: "magic bytes signature hex mime extension wrong renamed",
  },
  {
    href: "/tools/hex-diff",
    title: "Hex Diff",
    description: "Compare original vs repaired file bytes side by side.",
    keywords: "binary diff compare bytes offset header hex",
  },
  {
    href: "/tools/hash-check",
    title: "Hash Check",
    description: "Compute SHA-256, SHA-1, and CRC32 checksums locally.",
    keywords: "checksum sha256 sha1 crc32 integrity verify",
  },
  {
    href: "/tools/exif-privacy",
    title: "EXIF Privacy",
    description: "Inspect and strip hidden GPS/camera metadata from photos.",
    keywords: "metadata gps camera strip exif clean photo privacy",
  },
  {
    href: "/tools/data-validator",
    title: "Data Validator",
    description: "Validate JSON, CSV, and XML syntax with line/column diagnostics.",
    keywords: "json csv xml validate lint syntax error parser",
  },
  {
    href: "/tools/zip-salvage",
    title: "ZIP Salvage",
    description: "Extract intact entries from damaged or truncated ZIP archives.",
    keywords: "extract unzip recover archive eocd central directory",
  },
  {
    href: "/tools/corruption-scanner",
    title: "Corruption Scanner",
    description: "Batch-scan files for all-zero blocks, broken headers, and missing trailers.",
    keywords: "scan batch zero bytes sd card corrupt verify csv",
  },
  {
    href: "/tools/pdf-privacy",
    title: "PDF Metadata Cleaner",
    description: "Inspect PDF structure and blank /Info author, creator, and date fields.",
    keywords: "pdf metadata author producer privacy strip clean xref objstm",
  },
  {
    href: "/tools/media-info",
    title: "Media Info",
    description: "Inspect MP4/MOV/M4A atoms, faststart moov, WAV/AVI chunks, and MP3 headers.",
    keywords: "mediainfo mp4 mov m4a ftyp moov faststart mdat wav avi mp3 xing",
  },
  {
    href: "/tools/sqlite-inspector",
    title: "SQLite Inspector",
    description: "Check SQLite header geometry, WAL mode, B-tree page health, and .recover command.",
    keywords: "sqlite db malformed header wal btree recover pages",
  },
  {
    href: "/tools/file-compare",
    title: "File Compare",
    description: "Compare any two files byte-by-byte with SHA-256 and hex/ASCII diff.",
    keywords: "compare diff two files sha256 hex binary identical",
  },
] as const;

export const KEY_PAGES = [
  {
    href: "/inspect",
    title: "File Structure Inspector",
    description: "Inspect headers, boxes, chunks, and internal offsets locally.",
    keywords: "inspect structure boxes chunks atoms ifd xref header",
  },
  {
    href: "/benchmark",
    title: "Open-Source Benchmark",
    description: "Reproducible Rust/WASM test results across all 28 formats.",
    keywords: "benchmark test results honest limits accuracy",
  },
  {
    href: "/verify",
    title: "Verify 0 Bytes Uploaded",
    description: "Step-by-step DevTools and offline proof of local execution.",
    keywords: "privacy verify devtools offline network security",
  },
  {
    href: "/changelog",
    title: "Engine Changelog",
    description: "Release history and bug fixes for the WASM recovery engine.",
    keywords: "changelog release notes version v0.3.0 updates",
  },
  {
    href: "/about",
    title: "About RepairAnyFile",
    description: "Open-source mission, architecture, and official domain info.",
    keywords: "about open source github mit license official domain",
  },
] as const;

function mapCategoryLabel(category: string): string {
  switch (category) {
    case "image":
      return "Images";
    case "video":
      return "Video";
    case "audio":
      return "Audio";
    case "document":
      return "Docs & Sheets";
    case "archive":
      return "Archives & Data";
    default:
      return category;
  }
}

export function buildSearchIndex(): SearchIndexItem[] {
  const formatItems: SearchIndexItem[] = FORMAT_SEO_PAGES.map((f) => ({
    href: `/repair/${f.slug}`,
    title: `${f.name} Repair`,
    description: f.extensions.join(" · "),
    kind: "format",
    category: mapCategoryLabel(f.category),
    keywords: `${f.name} ${f.slug} ${f.extensions.join(" ")} ${f.category} repair corrupted`,
  }));

  const fixItems: SearchIndexItem[] = FIX_ISSUE_PAGES.map((g) => ({
    href: `/fix/${g.slug}`,
    title: g.headline,
    description: g.formatSlug.toUpperCase() + (g.alsoAppliesTo?.length ? ` · ${g.alsoAppliesTo.join(", ").toUpperCase()}` : ""),
    kind: "fix",
    category: "Error Guides",
    keywords: `${g.slug.replace(/-/g, " ")} ${g.headline} ${g.formatSlug} ${g.alsoAppliesTo?.join(" ") ?? ""} ${g.symptom}`,
  }));

  const recoverItems: SearchIndexItem[] = RECOVERY_SCENARIOS.map((s) => ({
    href: `/recover/${s.slug}`,
    title: s.headline,
    description: s.situation,
    kind: "recover",
    category: "Recovery Scenarios",
    keywords: `${s.slug.replace(/-/g, " ")} ${s.headline} ${s.situation}`,
  }));

  const toolItems: SearchIndexItem[] = BROWSER_TOOLS.map((t) => ({
    href: t.href,
    title: t.title,
    description: t.description,
    kind: "tool",
    category: "Browser Tools",
    keywords: `${t.title} ${t.description} ${t.keywords}`,
  }));

  const guideItems: SearchIndexItem[] = TECH_GUIDES.map((g) => ({
    href: `/guides/${g.slug}`,
    title: g.title,
    description: g.summary,
    kind: "guide",
    category: "Tech Guides",
    keywords: `${g.slug.replace(/-/g, " ")} ${g.title} ${g.formatSlug} ${g.summary}`,
  }));

  const pageItems: SearchIndexItem[] = KEY_PAGES.map((p) => ({
    href: p.href,
    title: p.title,
    description: p.description,
    kind: "page",
    category: "Pages",
    keywords: `${p.title} ${p.description} ${p.keywords}`,
  }));

  return [
    ...formatItems,
    ...toolItems,
    ...fixItems,
    ...recoverItems,
    ...guideItems,
    ...pageItems,
  ].map((item) => ({
    ...item,
    title: stripInlineCode(item.title),
    description: stripInlineCode(item.description),
  }));
}

const ARCHIVE_AND_DATA_SLUGS = new Set(["zip", "json", "xml", "sqlite"]);

export const SIDEBAR_COUNTS = {
  formats: FORMAT_SEO_PAGES.length,
  images: FORMAT_SEO_PAGES.filter((f) => f.category === "image").length,
  videoAudio: FORMAT_SEO_PAGES.filter(
    (f) => f.category === "video" || f.category === "audio",
  ).length,
  docsSheets: FORMAT_SEO_PAGES.filter(
    (f) => f.category === "document" && !ARCHIVE_AND_DATA_SLUGS.has(f.slug),
  ).length,
  archivesData: FORMAT_SEO_PAGES.filter((f) =>
    ARCHIVE_AND_DATA_SLUGS.has(f.slug),
  ).length,
  fixes: FIX_ISSUE_PAGES.length,
  scenarios: RECOVERY_SCENARIOS.length,
  // Matches the 12 cards on /tools (11 under /tools/* plus /inspect).
  tools: BROWSER_TOOLS.length + 1,
  guides: TECH_GUIDES.length,
};
