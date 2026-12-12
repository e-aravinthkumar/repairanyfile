export interface ProblemCard {
  title: string;
  href: string;
}

export interface ProblemCategory {
  id: string;
  label: string;
  items: ProblemCard[];
}

export const PROBLEM_HUB_CATEGORIES: ProblemCategory[] = [
  {
    id: "video-audio",
    label: "Video & Audio",
    items: [
      {
        title: "OBS crashed and MP4 recording won't play (missing moov atom)",
        href: "/fix/mp4-moov-atom-not-found",
      },
      {
        title: "Windows can't play video — error 0xc00d36c4 or 0xc10100be",
        href: "/fix/mp4-moov-atom-not-found",
      },
      {
        title: "GoPro / DJI drone clip won't play after battery died",
        href: "/repair/mp4",
      },
      {
        title: "iPhone / QuickTime MOV video won't open",
        href: "/repair/mov",
      },
      {
        title: "MP3 skips, wrong duration, or corrupt VBR/Xing header",
        href: "/fix/mp3-skipping-corrupted-frames",
      },
      {
        title: "WAV recording won't open or shows 0:00 duration",
        href: "/fix/wav-file-no-sound-header-corrupted",
      },
    ],
  },
  {
    id: "docs-sheets",
    label: "Docs & Spreadsheets",
    items: [
      {
        title: "Excel says 'file format or extension is not valid' (XLSX)",
        href: "/fix/excel-cannot-open-file-format-not-valid",
      },
      {
        title: "Word document has unreadable content (DOCX)",
        href: "/fix/docx-word-experienced-error-trying-to-open",
      },
      {
        title: "PowerPoint found a problem with content (PPTX)",
        href: "/repair/pptx",
      },
      {
        title: "PDF won't open — 'damaged and could not be repaired'",
        href: "/fix/pdf-xref-missing-damaged",
      },
      {
        title: "Malformed / truncated JSON or invalid XML syntax",
        href: "/fix/json-unexpected-end-of-json-input",
      },
    ],
  },
  {
    id: "archives",
    label: "Archives",
    items: [
      {
        title: "Windows says 'The Compressed (zipped) Folder is invalid'",
        href: "/fix/zip-end-of-central-directory-not-found",
      },
      {
        title: "ZIP 'unexpected end of archive' (missing central directory)",
        href: "/repair/zip",
      },
    ],
  },
  {
    id: "photos",
    label: "Photos",
    items: [
      {
        title: "JPEG shows gray boxes, split bands, or 'invalid marker'",
        href: "/fix/jpeg-invalid-marker",
      },
      {
        title: "PNG won't open — invalid CRC or truncated IDAT/IEND",
        href: "/fix/png-crc-error",
      },
      {
        title: "WebP, GIF, BMP, TIFF, SVG, or ICO fails to open",
        href: "/repair/webp",
      },
    ],
  },
];
