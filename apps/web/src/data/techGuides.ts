export interface TechGuide {
  slug: string;
  title: string;
  metaTitle: string;
  metaDescription: string;
  summary: string;
  formatSlug: string;
  sections: { heading: string; body: string }[];
}

export const TECH_GUIDES: TechGuide[] = [
  {
    slug: "inside-a-zip-central-directory",
    title: "Inside a ZIP: Local Headers, the Central Directory, and Why Salvage Works",
    metaTitle: "Inside a ZIP: Local Headers & Central Directory - RepairAnyFile",
    metaDescription:
      "How ZIP archives store files, why missing Central Directory / EOCD records break Excel/Word/ZIP files, and how local header carving recovers them.",
    summary:
      "Every ZIP, XLSX, DOCX, and PPTX file stores a Local File Header before each entry and a Central Directory at the end. When a download cuts off, the payload is still there—only the trailing index is missing.",
    formatSlug: "zip",
    sections: [
      {
        heading: "1. Two Places Metadata Lives in a ZIP",
        body: "A valid ZIP writes a 30-byte Local File Header (starting with PK\\x03\\x04) immediately before each compressed file, then appends a Central Directory and End of Central Directory (EOCD) record at the very end. Most extractors refuse to open the archive if the EOCD is missing, even when 99% of the file entries are intact.",
      },
      {
        heading: "2. How Local Header Carving Works",
        body: "RepairAnyFile scans sequentially for PK\\x03\\x04 signatures, reads the filename length, extra field length, and bit-3 Data Descriptor flags (PK\\x07\\x08), validates CRC32 boundaries, and synthesizes a fresh Central Directory + EOCD at the end of the archive.",
      },
    ],
  },
  {
    slug: "why-truncated-mp4s-wont-play",
    title: "Why Truncated MP4s Won't Play: moov Atoms, mdat Boxes, and Crashed Recordings",
    metaTitle: "Why Truncated MP4s Won't Play: moov & mdat Atoms - RepairAnyFile",
    metaDescription:
      "Understand MP4 ftyp, mdat, and moov atoms, why OBS or camera crashes leave unplayable clips, and what container repair can fix locally.",
    summary:
      "MP4 and MOV files store video/audio frames in an `mdat` box and the playback timeline in a `moov` atom. When a recording crashes before writing the `moov` atom or updating `mdat` size, players fail with 0xc00d36c4.",
    formatSlug: "mp4",
    sections: [
      {
        heading: "1. Container Atoms: ftyp, mdat, and moov",
        body: "Every MP4/MOV consists of length-prefixed boxes (atoms). The `ftyp` atom identifies the container brand, `mdat` holds raw H.264/HEVC/AAC samples, and `moov` holds track tables, sample durations, and chunk offsets.",
      },
      {
        heading: "2. What Can vs. Cannot Be Fixed Without a Reference File",
        body: "If `moov` is present and only `mdat` has a zeroed or truncated 32-bit size header, RepairAnyFile recalculates the atom sizes so players open it immediately. If `moov` was never flushed to disk at all, RepairAnyFile reports it honestly instead of inventing corrupt frames.",
      },
    ],
  },
  {
    slug: "how-broken-pdfs-get-fixed",
    title: "How Broken PDFs Get Fixed: Scanning Objects and Rebuilding the xref Table",
    metaTitle: "How Broken PDFs Get Fixed: Rebuilding the xref Table - RepairAnyFile",
    metaDescription:
      "Learn how PDF object streams, byte-offset xref tables, and %%EOF trailers work—and how corrupted PDFs are repaired in-browser.",
    summary:
      "PDF readers jump straight to the `%%EOF` marker and `xref` byte-offset table at the end of a file. Leading garbage bytes or truncated trailers break every offset—until the `xref` table is rebuilt.",
    formatSlug: "pdf",
    sections: [
      {
        heading: "1. Why Leading Garbage Breaks Every Page",
        body: "Because a PDF `xref` table stores exact byte offsets from byte 0 (`%PDF-`), prepending even 10 junk bytes shifts every object offset and triggers 'damaged and could not be repaired'.",
      },
      {
        heading: "2. Scanning `N 0 obj` Records",
        body: "RepairAnyFile strips leading bytes before `%PDF-`, scans `N G obj` definitions to compute their real byte offsets, rebuilds a valid `xref` table + `trailer`, and appends `%%EOF`.",
      },
    ],
  },
  {
    slug: "inside-png-jpeg-corruption",
    title: "Inside PNG & JPEG Corruption: CRC Checksums, Markers, and Partial Salvage",
    metaTitle: "Inside PNG & JPEG Corruption: CRC & Markers - RepairAnyFile",
    metaDescription:
      "Deep dive into PNG chunk CRC32 checksums, JPEG SOI/DQT/DHT/EOI markers, and how Canvas re-encoding salvages partially decoded photos.",
    summary:
      "PNGs fail when a single chunk CRC32 mismatches or IEND is missing; JPEGs fail when SOI, Huffman tables (DHT), or EXIF APP1 headers are damaged.",
    formatSlug: "jpeg",
    sections: [
      {
        heading: "1. PNG Chunks & CRC32",
        body: "Every PNG chunk (`IHDR`, `IDAT`, `IEND`) carries a 4-byte CRC32 checksum. RepairAnyFile validates `IHDR` dimensions, repairs corrupted `IDAT` zlib headers (`0x78 0x9C`), recomputes chunk CRCs, trims post-`IEND` garbage, and appends `IEND`.",
      },
      {
        heading: "2. JPEG Markers & Partial Canvas Salvage",
        body: "For JPEGs missing `SOI` (`0xFFD8`), standard baseline `DHT` Huffman tables, or `EOI` (`0xFFD9`), RepairAnyFile reconstructs the marker stream and strips malformed EXIF `APP1` blocks—and if only the top half decodes, lets you export a clean PNG via Canvas.",
      },
    ],
  },
];
