/**
 * Home page "Choose a dedicated format repair tool" groups. Every slug in
 * FORMAT_SEO_PAGES must appear in exactly one group (enforced by
 * src/data/seoData.test.ts) so the home page never silently drops a format.
 */
export interface HomeCategory {
  id: "images" | "audio-video" | "data-sheets" | "docs-archives";
  title: string;
  description: string;
  slugs: string[];
}

export const HOME_CATEGORIES: HomeCategory[] = [
  {
    id: "images",
    title: "Images",
    description:
      "JPEG markers & scan stuffing, PNG CRCs & IDAT checks, WebP RIFF, GIF trailers, BMP headers, TIFF/DNG IFDs, ICO directories, SVG tags, HEIC, and PSD containers.",
    slugs: ["jpeg", "png", "webp", "gif", "bmp", "tiff", "ico", "svg", "heic", "psd", "dng"],
  },
  {
    id: "audio-video",
    title: "Audio & Video",
    description:
      "WAV RIFF/data sizing with block alignment, MP3 consecutive-frame resync, AVI RIFF/idx1 rebuilding, and MP4/MOV/M4A atom checks.",
    slugs: ["wav", "mp3", "mp4", "mov", "m4a", "avi"],
  },
  {
    id: "data-sheets",
    title: "Data & Sheets",
    description:
      "XLSX OOXML carving, CSV UTF-8 & quote balancing, JSON trailing commas/braces, XML tags, and SQLite headers.",
    slugs: ["xlsx", "csv", "json", "xml", "sqlite"],
  },
  {
    id: "docs-archives",
    title: "Docs & Archives",
    description:
      "PDF & Illustrator (.ai) xref table rebuilding, DOCX/PPTX/EPUB OOXML & ZIP recovery, and bit-3 Data Descriptors.",
    slugs: ["pdf", "ai", "docx", "pptx", "epub", "zip"],
  },
];
