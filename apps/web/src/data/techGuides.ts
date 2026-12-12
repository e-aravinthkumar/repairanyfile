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
  {
    slug: "magic-bytes-and-file-signatures",
    title: "Magic Bytes & File Signatures: How Corrupted Extensions Are Detected",
    metaTitle: "Magic Bytes & File Signatures Explained - RepairAnyFile",
    metaDescription:
      "Learn how binary magic numbers identify JPEG, PNG, PDF, ZIP, MP4, and SQLite files even when extensions are lost or renamed to .chk or .bin.",
    summary:
      "Filename extensions are just labels. Real format detection inspects leading binary signatures (magic bytes) like `FF D8 FF` for JPEG, `%PDF-` for PDF, and `PK\\x03\\x04` for ZIP/Office.",
    formatSlug: "jpeg",
    sections: [
      {
        heading: "1. Why Magic Bytes Beat Filename Extensions",
        body: "When CHKDSK recovers orphaned clusters into `FILE0000.CHK` or a browser saves an incomplete download as `.tmp`, the extension no longer matches the contents. Inspecting the first 16 bytes reveals the true container immediately.",
      },
      {
        heading: "2. Handling Corrupted Leading Bytes",
        body: "When the very first bytes are zeroed or shifted, RepairAnyFile falls back to scanning secondary markers (`IHDR` for PNG, `ftyp` for MP4/MOV, `APP0`/`DQT` for JPEG, `PK\\x03\\x04` for ZIP) alongside the filename hint.",
      },
    ],
  },
  {
    slug: "sqlite-header-and-btree-recovery",
    title: "SQLite 100-Byte Header, Page Boundaries, and Malformed Database Recovery",
    metaTitle: "SQLite Header & Malformed Database Recovery - RepairAnyFile",
    metaDescription:
      "Understand the 100-byte SQLite3 header, page size, freelist pointers, and how container repair fixes 'database disk image is malformed'.",
    summary:
      "Every SQLite database begins with a 100-byte header storing the `SQLite format 3\\0` magic string, page size, and 32-bit page count. Fixing header geometry lets SQLite mount intact B-tree pages.",
    formatSlug: "sqlite",
    sections: [
      {
        heading: "1. Anatomy of the 100-Byte SQLite Header",
        body: "Bytes 0–15 store `SQLite format 3\\0`, bytes 16–17 store the page size (512–65536), and bytes 28–31 store the total page count. If a crash leaves those fields out of sync with file length, SQLite refuses to open the database.",
      },
      {
        heading: "2. Page Alignment & Safe Trimming",
        body: "RepairAnyFile restores the magic header, aligns truncated trailing bytes to the nearest full page boundary, updates the page count, and clears broken freelist trunk pointers.",
      },
    ],
  },
  {
    slug: "exif-metadata-and-jpeg-markers",
    title: "EXIF APP1 Metadata, Privacy Risks, and Lossless Marker Stripping",
    metaTitle: "EXIF APP1 Metadata & Lossless Stripping - RepairAnyFile",
    metaDescription:
      "See how JPEG APP1 EXIF, PNG eXIf/tEXt, and WebP EXIF chunks store GPS and camera data—and why stripping them at the container level preserves 100% pixel quality.",
    summary:
      "Cameras embed GPS coordinates, timestamps, and device serials inside `APP1` (`0xFFE1`) segments. Stripping those segments removes private metadata without re-compressing a single pixel.",
    formatSlug: "jpeg",
    sections: [
      {
        heading: "1. Where Photos Hide Private Data",
        body: "JPEGs store TIFF-formatted IFD directories inside `FFE1` (`Exif\\0\\0`) and XMP packets; PNGs store `tEXt`, `iTXt`, and `eXIf` chunks; WebPs store `EXIF` and `XMP ` RIFF subchunks.",
      },
      {
        heading: "2. Lossless Removal vs. Re-Encoding",
        body: "Re-saving a JPEG in an image editor degrades quality with a second lossy pass. Container-level marker stripping drops only metadata segments and copies the compressed `SOS` scan untouched.",
      },
    ],
  },
  {
    slug: "wav-riff-chunks-and-audio-headers",
    title: "WAV RIFF Chunks, Data Alignment, and Why Recordings Show 0:00 Duration",
    metaTitle: "WAV RIFF Chunks & 0:00 Duration Fix Explained - RepairAnyFile",
    metaDescription:
      "Learn how WAV RIFF and data chunk sizes control audio duration, why power-loss leaves 0x00000000 headers, and how streaming patching fixes multi-GB WAVs.",
    summary:
      "Voice recorders write `RIFF` and `data` chunk sizes as `0` until recording stops. Patching those two 32-bit integers via `File.slice()` restores full playback on even multi-gigabyte recordings.",
    formatSlug: "wav",
    sections: [
      {
        heading: "1. Two Size Fields That Break WAV Playback",
        body: "Offset 4 stores `file_size - 8` (`RIFF` size) and the `data` subchunk header stores the PCM payload byte count. When a recorder crashes, both stay `0` and players report 0:00 duration.",
      },
      {
        heading: "2. Block Alignment & Streaming Patching",
        body: "RepairAnyFile trims trailing partial PCM frames to match `nBlockAlign` and patches the header in constant memory—even for 2 GB+ studio recordings.",
      },
    ],
  },
];
