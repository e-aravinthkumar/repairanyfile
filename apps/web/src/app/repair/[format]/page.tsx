import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  XCircle,
} from "lucide-react";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { InspectionTag } from "@/components/InspectionTag";
import { JsonLd } from "@/components/JsonLd";
import { PageWorkspaceActions } from "@/components/PageWorkspaceActions";
import { RepairDropzone } from "@/components/RepairDropzone";
import { fixGuidesForFormat } from "@/data/fixGuides";
import { FORMAT_SEO_PAGES } from "@/data/formats";
import { isSampleKind } from "@/lib/sampleKinds";
import { DemoVideo } from "@/components/DemoVideo";
import { pageMetadata } from "@/lib/seo";
import { breadcrumbList, faqPage } from "@/lib/structuredData";
import { renderInlineCode } from "@/lib/inlineCode";

const DEMO_VIDEO_FORMATS = new Set(["epub", "mp4", "mov", "avi", "wav", "mp3"]);

interface RelatedLinkItem {
  label: string;
  href: string;
  kind: "Fix Guide" | "Recovery" | "Deep Dive" | "Tool";
}

const FORMAT_COVER_IMAGES: Record<
  string,
  { src: string; alt: string; caption: string }
> = {
  jpeg: {
    src: "/covers/jpeg-repair-cover.jpg",
    alt: "Visual before-and-after illustration showing a corrupted glitched JPEG mountain photo restored cleanly in RepairAnyFile",
    caption: "Before & after: corrupted JPEG photo markers restored locally in your browser with zero uploads.",
  },
  png: {
    src: "/covers/png-repair-cover.jpg",
    alt: "Visual before-and-after illustration showing a glitched PNG leaf image over transparency restored cleanly in RepairAnyFile",
    caption: "Before & after: broken PNG signature, CRCs, and IEND trailer repaired locally with zero uploads.",
  },
  webp: {
    src: "/covers/webp-repair-cover.jpg",
    alt: "Visual before-and-after illustration showing a glitched WebP coastal photo restored cleanly in RepairAnyFile",
    caption: "Before & after: damaged WebP RIFF container padding and chunk sizes fixed locally.",
  },
  gif: {
    src: "/covers/gif-repair-cover.jpg",
    alt: "Visual before-and-after illustration showing a corrupted GIF filmstrip frame restored cleanly in RepairAnyFile",
    caption: "Before & after: broken GIF header signature and missing 0x3B trailer restored locally.",
  },
  bmp: {
    src: "/covers/bmp-repair-cover.jpg",
    alt: "Visual before-and-after illustration showing a glitched pixel-art BMP sunset bitmap restored cleanly in RepairAnyFile",
    caption: "Before & after: damaged BMP bitmap header and alignment repaired locally in your browser.",
  },
  tiff: {
    src: "/covers/tiff-repair-cover.jpg",
    alt: "Visual before-and-after illustration showing a misaligned coastal TIFF archival photo restored cleanly in RepairAnyFile",
    caption: "Before & after: broken TIFF/EP header and IFD directory pointers restored locally without losing detail.",
  },
  ico: {
    src: "/covers/ico-repair-cover.jpg",
    alt: "Visual before-and-after illustration showing a scrambled favicon ICO grid restored into crisp app icons",
    caption: "Before & after: corrupted ICONDIR header and entry sizes repaired locally in your browser.",
  },
  svg: {
    src: "/covers/svg-repair-cover.jpg",
    alt: "Visual before-and-after illustration showing broken unclosed SVG bezier paths restored into a clean vector emblem",
    caption: "Before & after: truncated SVG XML tags and invalid bytes repaired locally in WebAssembly.",
  },
  heic: {
    src: "/covers/heic-repair-cover.jpg",
    alt: "Visual before-and-after illustration showing a glitched iPhone HEIC portrait photo restored cleanly",
    caption: "Before & after: HEIC ISOBMFF meta, box sizes, and iloc offsets verified and repaired locally.",
  },
  psd: {
    src: "/covers/psd-repair-cover.jpg",
    alt: "Visual before-and-after illustration showing misaligned Photoshop PSD layers neatly restored",
    caption: "Before & after: Photoshop PSD/PSB 8BPS headers and section lengths repaired locally.",
  },
  dng: {
    src: "/covers/dng-repair-cover.jpg",
    alt: "Visual before-and-after illustration showing a banded DNG RAW photo restored cleanly",
    caption: "Before & after: Adobe DNG TIFF/EP headers and IFD0 pointers repaired locally.",
  },
  wav: {
    src: "/covers/wav-repair-cover.jpg",
    alt: "Visual before-and-after illustration showing a corrupted red WAV audio waveform restored into a smooth emerald waveform",
    caption: "Before & after: WAV RIFF and data chunk sizes recalculated locally without altering intact metadata.",
  },
  mp3: {
    src: "/covers/mp3-repair-cover.jpg",
    alt: "Visual before-and-after illustration showing broken MP3 audio waveform bars restored cleanly",
    caption: "Before & after: MP3 MPEG frame resynchronization removes garbage bytes locally.",
  },
  m4a: {
    src: "/covers/m4a-repair-cover.jpg",
    alt: "Visual before-and-after illustration showing a broken M4A voice memo waveform restored cleanly",
    caption: "Before & after: M4A/M4B ISOBMFF atoms repaired locally with inline audio preview.",
  },
  mp4: {
    src: "/covers/mp4-repair-cover.jpg",
    alt: "Visual before-and-after illustration showing a broken MP4 film frame restored into a playable video frame",
    caption: "Before & after: MP4 mdat sizes and moov index atoms repaired or reconstructed locally.",
  },
  mov: {
    src: "/covers/mov-repair-cover.jpg",
    alt: "Visual before-and-after illustration showing a broken MOV QuickTime frame restored into a playable video",
    caption: "Before & after: QuickTime MOV atom sizes and index metadata repaired locally.",
  },
  avi: {
    src: "/covers/avi-repair-cover.jpg",
    alt: "Visual before-and-after illustration showing a broken AVI film frame restored with rebuilt idx1 index",
    caption: "Before & after: AVI RIFF/movi sizes and idx1 seeking index rebuilt locally.",
  },
  pdf: {
    src: "/covers/pdf-repair-cover.jpg",
    alt: "Visual before-and-after illustration showing a cracked PDF document restored cleanly",
    caption: "Before & after: PDF leading garbage removed, xref table rebuilt, and %%EOF restored locally.",
  },
  ai: {
    src: "/covers/ai-repair-cover.jpg",
    alt: "Visual before-and-after illustration showing broken Adobe Illustrator vector paths restored cleanly",
    caption: "Before & after: PDF-compatible Illustrator (.ai) headers and xref tables repaired locally.",
  },
  docx: {
    src: "/covers/docx-repair-cover.jpg",
    alt: "Visual before-and-after illustration showing a damaged Word DOCX document restored cleanly",
    caption: "Before & after: DOCX ZIP Central Directory and EOCD rebuilt locally in WebAssembly.",
  },
  pptx: {
    src: "/covers/pptx-repair-cover.jpg",
    alt: "Visual before-and-after illustration showing a damaged PowerPoint PPTX slide restored cleanly",
    caption: "Before & after: PPTX OOXML archive directory rebuilt locally with zero uploads.",
  },
  epub: {
    src: "/covers/epub-repair-cover.jpg",
    alt: "Visual before-and-after illustration showing a cracked EPUB eBook restored cleanly",
    caption: "Before & after: EPUB ZIP directory rebuilt and mimetype/container.xml verified locally.",
  },
  zip: {
    src: "/covers/zip-repair-cover.jpg",
    alt: "Visual before-and-after illustration showing a broken ZIP archive zipper restored cleanly",
    caption: "Before & after: ZIP local headers carved and Central Directory / EOCD rebuilt locally.",
  },
  xlsx: {
    src: "/covers/xlsx-repair-cover.jpg",
    alt: "Visual before-and-after illustration showing a damaged Excel XLSX spreadsheet grid restored cleanly",
    caption: "Before & after: XLSX OOXML archive headers and EOCD index rebuilt locally.",
  },
  csv: {
    src: "/covers/csv-repair-cover.jpg",
    alt: "Visual before-and-after illustration showing a corrupted CSV table grid restored cleanly",
    caption: "Before & after: CSV NUL bytes stripped and unclosed quotes balanced locally.",
  },
  json: {
    src: "/covers/json-repair-cover.jpg",
    alt: "Visual before-and-after illustration showing broken JSON curly braces restored cleanly",
    caption: "Before & after: JSON trailing commas removed and unclosed braces/brackets closed locally.",
  },
  xml: {
    src: "/covers/xml-repair-cover.jpg",
    alt: "Visual before-and-after illustration showing broken XML angle-bracket tags restored cleanly",
    caption: "Before & after: XML NUL bytes cleaned and unclosed markup tags closed locally.",
  },
  sqlite: {
    src: "/covers/sqlite-repair-cover.jpg",
    alt: "Visual before-and-after illustration showing misaligned SQLite database cylinders restored cleanly",
    caption: "Before & after: SQLite 3 header magic, page count, and freelist pointers repaired locally.",
  },
};

const FORMAT_HEX_DIAGRAMS: Record<
  string,
  { src: string; alt: string; caption: string }
> = {
  jpeg: {
    src: "/diagrams/jpeg-missing-soi-hex-diagram.svg",
    alt: "Hex byte comparison showing a broken JPEG header missing SOI FF D8 and EOI FF D9 versus a locally repaired header with both markers restored",
    caption:
      "Byte-level example: restoring missing JPEG SOI (FF D8) and trailing EOI (FF D9) markers around an intact APP0 segment.",
  },
  bmp: {
    src: "/diagrams/bmp-header-bfsize-hex-diagram.svg",
    alt: "Hex byte comparison showing a broken BMP header with zeroed signature and bfSize versus a repaired BM (42 4D) signature and exact 32-bit file size",
    caption:
      "Byte-level example: restoring the BMP \"BM\" (42 4D) magic signature and recalculating the 32-bit little-endian bfSize field.",
  },
  tiff: {
    src: "/diagrams/tiff-ifd0-magic42-hex-diagram.svg",
    alt: "Hex byte comparison showing a broken TIFF/DNG header with invalid magic version and overflowing next_ifd pointer versus repaired magic 42 (2A 00) and zero-terminated next_ifd",
    caption:
      "Byte-level example: restoring TIFF/DNG magic version 42 (2A 00) and terminating an out-of-bounds IFD0 next-directory pointer.",
  },
  zip: {
    src: "/diagrams/zip-docx-eocd-hex-diagram.svg",
    alt: "Hex byte comparison showing a truncated ZIP archive missing EOCD PK 05 06 versus a rebuilt Central Directory PK 01 02 and EOCD trailer",
    caption:
      "Byte-level example: rebuilding the Central Directory (50 4B 01 02) and End of Central Directory (50 4B 05 06) from intact local entries.",
  },
  docx: {
    src: "/diagrams/zip-docx-eocd-hex-diagram.svg",
    alt: "Hex byte comparison showing a truncated DOCX container missing EOCD PK 05 06 versus a rebuilt Central Directory PK 01 02 and EOCD trailer",
    caption:
      "Byte-level example: DOCX files are ZIP archives—rebuilding the Central Directory and EOCD lets Word and python-docx reopen intact XML parts.",
  },
  mp4: {
    src: "/diagrams/mp4-moov-mdat-hex-diagram.svg",
    alt: "Hex byte comparison showing a broken MP4 with zeroed mdat size and missing moov atom versus a repaired mdat size and reconstructed moov index",
    caption:
      "Byte-level example: fixing a zeroed mdat box length and reconstructing the missing moov frame index using a healthy reference clip.",
  },
  mov: {
    src: "/diagrams/mp4-moov-mdat-hex-diagram.svg",
    alt: "Hex byte comparison showing a broken MOV with zeroed mdat size and missing moov atom versus a repaired mdat size and reconstructed moov index",
    caption:
      "Byte-level example: QuickTime MOV shares the ISOBMFF box layout—fixing mdat lengths and rebuilding missing moov restores playback.",
  },
  wav: {
    src: "/diagrams/wav-riff-header-hex-diagram.svg",
    alt: "Hex byte comparison showing a broken WAV header with missing RIFF signature versus a repaired RIFF WAVE header and aligned data chunk size",
    caption:
      "Byte-level example: restoring RIFF (52 49 46 46) and riff_size while preserving valid trailing LIST, bext, or id3 metadata chunks.",
  },
  avi: {
    src: "/diagrams/avi-riff-idx1-hex-diagram.svg",
    alt: "Chunk layout comparison showing a broken AVI with mismatched RIFF/movi sizes and missing idx1 index versus a repaired RIFF AVI hdrl movi and rebuilt idx1 layout",
    caption:
      "Container layout: recalculating RIFF and movi LIST sizes while rebuilding the seekable idx1 index from intact 00dc/01wb media chunks.",
  },
  pdf: {
    src: "/diagrams/pdf-xref-eof-hex-diagram.svg",
    alt: "Hex byte comparison showing a damaged PDF cross-reference table and missing EOF marker versus a rebuilt xref table and %%EOF trailer",
    caption:
      "Byte-level example: scanning intact PDF object headers to rebuild the xref offset table and restore startxref plus %%EOF.",
  },
};

const RELATED_FORMAT_RESOURCES: Record<string, RelatedLinkItem[]> = {
  jpeg: [
    { label: "Fix JPEG Invalid Marker / SOI Not Found", href: "/fix/jpeg-invalid-marker", kind: "Fix Guide" },
    { label: "Recover Corrupted Photos from an SD Card", href: "/recover/sd-card-corrupted-photos", kind: "Recovery" },
    { label: "Recover WhatsApp & Telegram Media", href: "/recover/whatsapp-telegram-corrupted-media", kind: "Recovery" },
    { label: "Inside PNG & JPEG Corruption", href: "/guides/inside-png-jpeg-corruption", kind: "Deep Dive" },
    { label: "EXIF Metadata & JPEG Markers", href: "/guides/exif-metadata-and-jpeg-markers", kind: "Deep Dive" },
    { label: "EXIF Privacy Stripper Tool", href: "/tools/exif-privacy", kind: "Tool" },
    { label: "Zero-Byte & Corruption Scanner", href: "/tools/corruption-scanner", kind: "Tool" },
  ],
  bmp: [
    { label: "Fix BMP & ICO Invalid Header", href: "/fix/bmp-ico-invalid-header", kind: "Fix Guide" },
    { label: "Recover Corrupted Photos from an SD Card", href: "/recover/sd-card-corrupted-photos", kind: "Recovery" },
    { label: "CHKDSK .CHK File Recovery", href: "/recover/chkdsk-chk-file-recovery", kind: "Recovery" },
    { label: "Magic Bytes & File Signatures", href: "/guides/magic-bytes-and-file-signatures", kind: "Deep Dive" },
    { label: "Magic-Byte File Identifier Tool", href: "/tools/file-identifier", kind: "Tool" },
    { label: "Hex Diff Tool", href: "/tools/hex-diff", kind: "Tool" },
    { label: "Two-File Byte & Hex Compare", href: "/tools/file-compare", kind: "Tool" },
  ],
  tiff: [
    { label: "Fix TIFF Bad Magic Number / IFD Error", href: "/fix/tiff-bad-magic-number-ifd-error", kind: "Fix Guide" },
    { label: "Recover Corrupted Photos from an SD Card", href: "/recover/sd-card-corrupted-photos", kind: "Recovery" },
    { label: "Interrupted Browser Download Recovery", href: "/recover/interrupted-browser-download", kind: "Recovery" },
    { label: "Magic Bytes & File Signatures", href: "/guides/magic-bytes-and-file-signatures", kind: "Deep Dive" },
    { label: "Magic-Byte File Identifier Tool", href: "/tools/file-identifier", kind: "Tool" },
    { label: "SHA-256 Hash Check Tool", href: "/tools/hash-check", kind: "Tool" },
    { label: "Two-File Byte & Hex Compare", href: "/tools/file-compare", kind: "Tool" },
  ],
  mp4: [
    { label: "Fix MP4 moov Atom Not Found", href: "/fix/mp4-moov-atom-not-found", kind: "Fix Guide" },
    { label: "Fix FFmpeg 'moov atom not found'", href: "/fix/ffmpeg-moov-atom-not-found", kind: "Fix Guide" },
    { label: "Recover GoPro & DJI Corrupted Video", href: "/recover/gopro-dji-corrupted-video", kind: "Recovery" },
    { label: "Recover Crashed OBS Recording", href: "/recover/obs-crashed-recording", kind: "Recovery" },
    { label: "Recover iPhone & Android Video", href: "/recover/iphone-android-corrupted-video", kind: "Recovery" },
    { label: "Why Truncated MP4s Won't Play", href: "/guides/why-truncated-mp4s-wont-play", kind: "Deep Dive" },
    { label: "Media Container & Atom Info", href: "/tools/media-info", kind: "Tool" },
    { label: "Magic-Byte File Identifier Tool", href: "/tools/file-identifier", kind: "Tool" },
  ],
  mov: [
    { label: "Fix QuickTime Cannot Open MOV", href: "/fix/quicktime-cannot-open-mov", kind: "Fix Guide" },
    { label: "Fix FFmpeg 'moov atom not found'", href: "/fix/ffmpeg-moov-atom-not-found", kind: "Fix Guide" },
    { label: "Fix MP4 moov Atom Not Found", href: "/fix/mp4-moov-atom-not-found", kind: "Fix Guide" },
    { label: "Recover iPhone & Android Video", href: "/recover/iphone-android-corrupted-video", kind: "Recovery" },
    { label: "Why Truncated MP4s Won't Play", href: "/guides/why-truncated-mp4s-wont-play", kind: "Deep Dive" },
    { label: "Media Container & Atom Info", href: "/tools/media-info", kind: "Tool" },
    { label: "Magic-Byte File Identifier Tool", href: "/tools/file-identifier", kind: "Tool" },
  ],
  m4a: [
    { label: "Fix M4A Audio Won't Play", href: "/fix/m4a-audio-wont-play", kind: "Fix Guide" },
    { label: "Media Container & Atom Info", href: "/tools/media-info", kind: "Tool" },
    { label: "Why Truncated MP4s Won't Play", href: "/guides/why-truncated-mp4s-wont-play", kind: "Deep Dive" },
  ],
  wav: [
    { label: "Fix WAV File No Sound / Header Corrupted", href: "/fix/wav-file-no-sound-header-corrupted", kind: "Fix Guide" },
    { label: "WAV RIFF Chunks & Audio Headers", href: "/guides/wav-riff-chunks-and-audio-headers", kind: "Deep Dive" },
    { label: "Media Container & Atom Info", href: "/tools/media-info", kind: "Tool" },
  ],
  avi: [
    { label: "Fix VLC AVI Broken Index", href: "/fix/vlc-avi-broken-index", kind: "Fix Guide" },
    { label: "Media Container & Atom Info", href: "/tools/media-info", kind: "Tool" },
    { label: "Magic-Byte File Identifier Tool", href: "/tools/file-identifier", kind: "Tool" },
  ],
  png: [
    { label: "Fix PNG CRC Error", href: "/fix/png-crc-error", kind: "Fix Guide" },
    { label: "Fix PNG IDAT Decompression Error", href: "/fix/png-idat-decompression-error", kind: "Fix Guide" },
    { label: "Recover Interrupted Browser Downloads", href: "/recover/interrupted-browser-download", kind: "Recovery" },
    { label: "Inside PNG & JPEG Corruption", href: "/guides/inside-png-jpeg-corruption", kind: "Deep Dive" },
    { label: "EXIF Privacy Stripper Tool", href: "/tools/exif-privacy", kind: "Tool" },
    { label: "Zero-Byte & Corruption Scanner", href: "/tools/corruption-scanner", kind: "Tool" },
    { label: "Hex Diff Tool", href: "/tools/hex-diff", kind: "Tool" },
  ],
  mp3: [
    { label: "Fix Skipping MP3 / Corrupt Frames", href: "/fix/mp3-skipping-corrupted-frames", kind: "Fix Guide" },
    { label: "Recover WhatsApp & Telegram Media", href: "/recover/whatsapp-telegram-corrupted-media", kind: "Recovery" },
    { label: "Recover Interrupted Browser Downloads", href: "/recover/interrupted-browser-download", kind: "Recovery" },
    { label: "WAV RIFF Chunks & Audio Headers", href: "/guides/wav-riff-chunks-and-audio-headers", kind: "Deep Dive" },
    { label: "Media Container & Atom Info", href: "/tools/media-info", kind: "Tool" },
    { label: "Magic-Byte File Identifier Tool", href: "/tools/file-identifier", kind: "Tool" },
    { label: "SHA-256 Hash Check Tool", href: "/tools/hash-check", kind: "Tool" },
  ],
  pdf: [
    { label: "How Broken PDFs Get Fixed", href: "/guides/how-broken-pdfs-get-fixed", kind: "Deep Dive" },
    { label: "PDF Metadata Cleaner & Inspector", href: "/tools/pdf-privacy", kind: "Tool" },
    { label: "Zero-Byte & Corruption Scanner", href: "/tools/corruption-scanner", kind: "Tool" },
  ],
  sqlite: [
    { label: "Fix SQLite 'database disk image is malformed'", href: "/fix/sqlite-database-disk-image-is-malformed", kind: "Fix Guide" },
    { label: "SQLite Header & B-Tree Recovery", href: "/guides/sqlite-header-and-btree-recovery", kind: "Deep Dive" },
    { label: "SQLite Header & Page Health Checker", href: "/tools/sqlite-inspector", kind: "Tool" },
  ],
};

export function generateStaticParams() {
  return FORMAT_SEO_PAGES.map((item) => ({ format: item.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ format: string }>;
}): Promise<Metadata> {
  const { format } = await params;
  const entry = FORMAT_SEO_PAGES.find((item) => item.slug === format);
  if (!entry) return {};
  const cover = FORMAT_COVER_IMAGES[entry.slug];
  const ogImage =
    cover && cover.src.endsWith(".jpg")
      ? { url: cover.src, width: 960, height: 540, alt: cover.alt }
      : undefined;
  return pageMetadata({
    title: entry.metaTitle,
    description: entry.metaDescription,
    path: `/repair/${entry.slug}`,
    image: ogImage,
  });
}

export default async function RepairFormatPage({
  params,
}: {
  params: Promise<{ format: string }>;
}) {
  const { format } = await params;
  const entry = FORMAT_SEO_PAGES.find((item) => item.slug === format);
  if (!entry) notFound();

  const relatedIssues = fixGuidesForFormat(entry.slug);
  const siblingFormats = FORMAT_SEO_PAGES.filter(
    (item) => item.category === entry.category && item.slug !== entry.slug,
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: `RepairAnyFile ${entry.name} Repair`,
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Any",
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
        description: entry.metaDescription,
      },
      faqPage(entry.faqs),
      breadcrumbList([
        { name: "Home", path: "/" },
        { name: "Formats", path: "/#supported-formats" },
        { name: `${entry.name} repair`, path: `/repair/${entry.slug}` },
      ]),
    ],
  };

  return (
    <>
      <JsonLd data={jsonLd} />

      <Header />

      <main id="main-content" tabIndex={-1} className="flex-1 px-4 py-10 sm:px-6 focus:outline-none">
        <div className="mx-auto max-w-3xl">
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
              <li>
                <Link
                  href="/"
                  className="hover:text-slate-900 dark:hover:text-white"
                >
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link
                  href="/#supported-formats"
                  className="hover:text-slate-900 dark:hover:text-white"
                >
                  Formats
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="text-slate-700 dark:text-slate-300">
                {entry.name} repair
              </li>
            </ol>
          </nav>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
              {entry.category}
            </span>
            {entry.extensions.map((ext) => (
              <span
                key={ext}
                className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 font-mono text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
              >
                {ext}
              </span>
            ))}
          </div>

          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            {entry.headline}
          </h1>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
            {renderInlineCode(entry.summary)}
          </p>
          {relatedIssues.length > 0 && (
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
              Seeing a specific error?{" "}
              {relatedIssues.map((issue, index) => (
                <span key={issue.slug}>
                  {index > 0 && " · "}
                  <Link
                    href={`/fix/${issue.slug}`}
                    className="font-medium text-emerald-700 underline-offset-2 hover:underline dark:text-emerald-400"
                  >
                    {issue.headline}
                  </Link>
                </span>
              ))}
            </p>
          )}
          <PageWorkspaceActions
            entry={{
              href: `/repair/${entry.slug}`,
              title: `${entry.name} Repair`,
              kind: "format",
              category: entry.category,
            }}
            repairTargetId="repair-dropzone"
            repairLabel={`Select ${entry.name} file`}
            relatedHref="#can-cannot-repair"
            relatedLabel="Limits"
            parentHref="/#supported-formats"
            parentLabel="All formats"
          />
        </div>

        <InspectionTag
          engine={
            entry.category === "image"
              ? "repair-image"
              : entry.category === "video" || entry.slug === "m4a"
                ? "repair-video"
                : entry.category === "audio"
                  ? "repair-audio"
                  : "repair-sheet"
          }
        />

        <div id="repair-dropzone" className="mt-8 scroll-mt-20">
          <RepairDropzone
            targetFormatName={entry.name}
            accept={entry.extensions.join(",")}
            defaultSample={isSampleKind(entry.slug) ? entry.slug : undefined}
          />
        </div>

        {FORMAT_COVER_IMAGES[entry.slug] && (
          <figure className="mx-auto mt-10 max-w-3xl overflow-hidden rounded-md border border-zinc-200 bg-[#09090B] p-2 shadow-sm dark:border-zinc-800">
            {DEMO_VIDEO_FORMATS.has(entry.slug) ? (
              <DemoVideo
                src={`/covers/${entry.slug}-repair-demo.mp4`}
                poster={FORMAT_COVER_IMAGES[entry.slug].src}
                width={960}
                height={540}
                label={FORMAT_COVER_IMAGES[entry.slug].alt}
                className="h-auto w-full rounded object-cover"
              />
            ) : (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={FORMAT_COVER_IMAGES[entry.slug].src}
                alt={FORMAT_COVER_IMAGES[entry.slug].alt}
                width={960}
                height={540}
                loading="lazy"
                className="h-auto w-full rounded object-cover"
              />
            )}
            <figcaption className="px-2 py-2 text-center text-xs text-zinc-400">
              {FORMAT_COVER_IMAGES[entry.slug].caption}
            </figcaption>
          </figure>
        )}

        <section aria-labelledby="how-format-breaks" className="mx-auto mt-14 max-w-3xl">
          <h2 id="how-format-breaks" className="text-xl font-semibold">
            How {entry.name} Files Break
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {renderInlineCode(entry.intro)}
          </p>
          <ul className="mt-4 space-y-2 text-sm text-slate-600 dark:text-slate-300">
            {entry.symptoms.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-amber-500"
                  aria-hidden="true"
                />
                <span>{renderInlineCode(item)}</span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="error-messages" className="mx-auto mt-10 max-w-3xl">
          <h2 id="error-messages" className="text-xl font-semibold">
            {entry.name} Error Messages You Might See
          </h2>
          <ul className="mt-4 space-y-3">
            {entry.errorMessages.map((item) => (
              <li
                key={item.message}
                className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <q className="block font-mono text-xs leading-relaxed text-slate-800 before:content-none after:content-none dark:text-slate-200">
                  {item.message}
                </q>
                <span className="mt-1.5 block text-xs text-slate-500 dark:text-slate-400">
                  {item.source}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section
          aria-labelledby="can-cannot-repair"
          className="mx-auto mt-10 max-w-3xl"
        >
          <h2 id="can-cannot-repair" className="text-xl font-semibold">
            What This {entry.name} Tool Can and Cannot Repair
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-emerald-200 bg-white p-5 dark:border-emerald-900/50 dark:bg-slate-900">
              <h3 className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                Can repair
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                {entry.repairs.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                    <span>{renderInlineCode(item)}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-rose-200 bg-white p-5 dark:border-rose-900/50 dark:bg-slate-900">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-rose-800 dark:text-rose-300">
                <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                Cannot repair
              </h3>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate-600 dark:text-slate-300">
                {entry.cannotFix.map((item) => (
                  <li key={item}>{renderInlineCode(item)}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section
          aria-labelledby="how-format-works"
          className="mx-auto mt-10 max-w-3xl"
        >
          <h2 id="how-format-works" className="text-xl font-semibold">
            How {entry.name} Repair Works
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {entry.steps.map((step, idx) => (
              <div
                key={step.title}
                className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
                  {idx + 1}
                </span>
                <h3 className="mt-3 text-sm font-semibold">{renderInlineCode(step.title)}</h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  {renderInlineCode(step.detail)}
                </p>
              </div>
            ))}
          </div>
        </section>

        {FORMAT_HEX_DIAGRAMS[entry.slug] && (
          <figure className="mx-auto mt-10 max-w-3xl overflow-hidden rounded-2xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-[#111113]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={FORMAT_HEX_DIAGRAMS[entry.slug].src}
              alt={FORMAT_HEX_DIAGRAMS[entry.slug].alt}
              width={880}
              height={260}
              loading="lazy"
              className="h-auto w-full rounded-xl"
            />
            <figcaption className="mt-2.5 px-1 text-center text-xs text-slate-600 dark:text-slate-400">
              {FORMAT_HEX_DIAGRAMS[entry.slug].caption}
            </figcaption>
          </figure>
        )}

        {RELATED_FORMAT_RESOURCES[entry.slug] && (
          <section
            aria-labelledby="related-resources-heading"
            className="mx-auto mt-10 max-w-3xl"
          >
            <h2
              id="related-resources-heading"
              className="text-xl font-semibold"
            >
              Related Errors &amp; Recovery Guides
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {RELATED_FORMAT_RESOURCES[entry.slug].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm transition-colors hover:border-emerald-500 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-500"
                >
                  <div className="min-w-0">
                    <span className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                      {item.kind}
                    </span>
                    <span className="font-medium text-slate-900 group-hover:text-emerald-700 dark:text-slate-100 dark:group-hover:text-emerald-300">
                      {item.label}
                    </span>
                  </div>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400"
                    aria-hidden="true"
                  />
                </Link>
              ))}
            </div>
          </section>
        )}

        {(relatedIssues.length > 0 || siblingFormats.length > 0) && (
          <section className="mx-auto mt-10 max-w-3xl space-y-4">
            {relatedIssues.length > 0 && (
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Related {entry.name} Error Guides
                </h2>
                <div className="mt-2 flex flex-wrap gap-2">
                  {relatedIssues.map((issue) => (
                    <Link
                      key={issue.slug}
                      href={`/fix/${issue.slug}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:border-emerald-500 hover:text-emerald-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                    >
                      <span>{issue.headline}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {siblingFormats.length > 0 && (
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Other {entry.category} Formats
                </h2>
                <div className="mt-2 flex flex-wrap gap-2">
                  {siblingFormats.map((item) => (
                    <Link
                      key={item.slug}
                      href={`/repair/${item.slug}`}
                      className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:border-emerald-500 hover:text-emerald-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                    >
                      Repair {item.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        <section aria-labelledby="faq-heading" className="mx-auto mt-12 max-w-3xl">
          <h2 id="faq-heading" className="text-xl font-semibold">
            Frequently Asked Questions
          </h2>
          <div className="mt-4 space-y-3">
            {entry.faqs.map((faq) => (
              <details
                key={faq.question}
                className="group rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
              >
                <summary className="flex cursor-pointer list-none items-center gap-2.5 p-5 font-semibold text-slate-900 dark:text-slate-100 [&::-webkit-details-marker]:hidden">
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 group-open:rotate-90 motion-reduce:transition-none dark:text-slate-400"
                    aria-hidden="true"
                  />
                  <span>{renderInlineCode(faq.question)}</span>
                </summary>
                <div className="px-5 pb-5 pl-11.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {renderInlineCode(faq.answer)}
                </div>
              </details>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
