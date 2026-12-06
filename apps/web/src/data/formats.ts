export interface FormatSeoEntry {
  slug: string;
  name: string;
  extensions: string[];
  headline: string;
  metaTitle: string;
  metaDescription: string;
  summary: string;
  repairs: string[];
  faqs: { question: string; answer: string }[];
}

export interface FixIssueSeoEntry {
  slug: string;
  formatSlug: string;
  headline: string;
  metaTitle: string;
  metaDescription: string;
  symptom: string;
  howWeFixIt: string;
}

export const FORMAT_SEO_PAGES: FormatSeoEntry[] = [
  {
    slug: "jpeg",
    name: "JPEG / JPG",
    extensions: [".jpg", ".jpeg"],
    headline: "Repair Corrupted JPEG & JPG Images Online Free",
    metaTitle: "Repair Corrupted JPEG / JPG Online Free (No Upload) — RepairAnyFile",
    metaDescription:
      "Fix corrupted JPEG and JPG photos 100% locally in your browser using WebAssembly. Restores missing SOI/EOI markers, Huffman tables, and strips broken EXIF metadata.",
    summary:
      "Restores missing Start-of-Image (SOI) and End-of-Image (EOI) markers, injects standard baseline Huffman tables (DHT) for SD-card recoveries, and strips malformed EXIF segments.",
    repairs: [
      "Missing or damaged 0xFFD8 (SOI) and 0xFFD9 (EOI) markers",
      "Missing JPEG Huffman tables (DHT) from camera/SD card recovery",
      "Corrupted APPn / EXIF metadata blocks that crash image viewers",
    ],
    faqs: [
      {
        question: "Are my personal photos uploaded to a server?",
        answer:
          "No. RepairAnyFile runs compiled Rust WebAssembly directly inside a Web Worker in your browser. Zero bytes are sent over the network.",
      },
      {
        question: "Is JPEG repair really free?",
        answer:
          "Yes, completely free with no watermarks or file-size paywalls. We only ask for a voluntary contribution if the recovery succeeds.",
      },
    ],
  },
  {
    slug: "png",
    name: "PNG",
    extensions: [".png"],
    headline: "Repair Corrupted PNG Images & CRC Errors Online",
    metaTitle: "Repair Corrupted PNG Files Free (100% Local) — RepairAnyFile",
    metaDescription:
      "Fix damaged PNG files, invalid CRC32 chunk checksums, and missing IEND chunks locally in your browser without uploading.",
    summary:
      "Reconstructs the 8-byte PNG signature, recomputes CRC32 checksums for damaged chunks, clamps truncated IDAT chunks, and appends missing IEND terminators.",
    repairs: [
      "Damaged 8-byte PNG file signature",
      "Invalid CRC32 checksums on IHDR, PLTE, or IDAT chunks",
      "Missing IEND terminator chunk on truncated downloads",
    ],
    faqs: [
      {
        question: "Why does my PNG say 'CRC error' or fail to open?",
        answer:
          "Incomplete downloads or storage errors often corrupt chunk CRC32 checksums or cut off the final IEND chunk. Our WASM engine recalculates valid CRCs and restores IEND locally.",
      },
    ],
  },
  {
    slug: "webp",
    name: "WebP",
    extensions: [".webp"],
    headline: "Repair Corrupted WebP Images Online Free",
    metaTitle: "Repair Corrupted WebP Images Locally — RepairAnyFile",
    metaDescription:
      "Fix WebP RIFF container headers and FourCC markers directly in your browser using WebAssembly.",
    summary:
      "Validates and repairs RIFF container headers, WEBP FourCC signatures, and payload lengths locally.",
    repairs: [
      "Corrupted RIFF or WEBP FourCC header bytes",
      "Mismatched RIFF payload length on truncated WebP files",
    ],
    faqs: [
      {
        question: "Does WebP repair work offline?",
        answer:
          "Once the page and WASM module are loaded, all repair logic executes locally in your browser without server calls.",
      },
    ],
  },
  {
    slug: "wav",
    name: "WAV",
    extensions: [".wav"],
    headline: "Repair Truncated WAV Audio Files & Headers Online",
    metaTitle: "Repair Corrupted WAV Audio Files Free (No Upload) — RepairAnyFile",
    metaDescription:
      "Fix unplayable WAV recordings with zeroed or mismatched RIFF and data chunk sizes locally in your browser.",
    summary:
      "Recalculates RIFF and `data` subchunk sizes on WAV recordings interrupted by app crashes or power loss.",
    repairs: [
      "Zeroed or 0xFFFFFFFF `data` chunk size from crashed recorders",
      "Mismatched RIFF container size header",
      "Corrupted RIFF or WAVE FourCC markers",
    ],
    faqs: [
      {
        question: "Why won't my recorded WAV file play even though it is large?",
        answer:
          "Audio recorders write the `data` chunk size at the end of recording. If the recorder crashes, the header still says 0 bytes. RepairAnyFile recalculates the true payload size.",
      },
    ],
  },
  {
    slug: "mp3",
    name: "MP3",
    extensions: [".mp3"],
    headline: "Repair Corrupted MP3 Audio & Resync Frames Online",
    metaTitle: "Repair Corrupted MP3 Audio Free (Client-Side) — RepairAnyFile",
    metaDescription:
      "Fix broken MP3 playback by stripping corrupt ID3 prefixes and resynchronizing valid MPEG audio frames locally.",
    summary:
      "Skips malformed ID3v2 headers, scans for valid MPEG-1/2/2.5 Layer III frame syncs, and strips out-of-sync garbage bytes.",
    repairs: [
      "Corrupted ID3v2 tag sizes blocking audio decoders",
      "Out-of-sync garbage bytes between MPEG frames",
      "Incomplete trailing MPEG audio frames",
    ],
    faqs: [
      {
        question: "Will repairing my MP3 re-encode or lose audio quality?",
        answer:
          "No. We perform lossless frame-level resynchronization without re-encoding the audio stream.",
      },
    ],
  },
  {
    slug: "xlsx",
    name: "XLSX",
    extensions: [".xlsx"],
    headline: "Repair Corrupted Excel (.xlsx) Spreadsheets Online Free",
    metaTitle: "Repair Corrupted Excel (.xlsx) Files Free — RepairAnyFile",
    metaDescription:
      "Recover damaged Excel .xlsx spreadsheets locally in your browser. Rebuilds missing ZIP Central Directory and End-of-Central-Directory records.",
    summary:
      "Carves ZIP/OOXML Local File Headers and reconstructs missing Central Directory and End-of-Central-Directory records so Excel and LibreOffice can open damaged workbooks.",
    repairs: [
      "Missing or truncated ZIP End-of-Central-Directory (EOCD)",
      "Corrupted OOXML Central Directory offsets",
    ],
    faqs: [
      {
        question: "Is it safe to repair confidential financial spreadsheets here?",
        answer:
          "Yes. Your .xlsx file never leaves your computer—everything runs inside a local WebAssembly sandbox.",
      },
    ],
  },
  {
    slug: "csv",
    name: "CSV",
    extensions: [".csv", ".tsv"],
    headline: "Repair Malformed CSV & TSV Spreadsheets Online",
    metaTitle: "Repair Corrupted CSV Files Free (No Upload) — RepairAnyFile",
    metaDescription:
      "Clean invalid UTF-8 bytes, remove NUL characters, and fix unclosed quotes in CSV files locally in your browser.",
    summary:
      "Sanitizes broken UTF-8 sequences, strips NUL (0x00) bytes, and auto-closes unclosed double quotes so spreadsheet apps parse rows cleanly.",
    repairs: [
      "Invalid UTF-8 byte sequences causing import errors",
      "Embedded NUL (0x00) bytes",
      "Unclosed quotation marks breaking row boundaries",
    ],
    faqs: [
      {
        question: "Can I preview my repaired CSV before downloading?",
        answer:
          "Yes, RepairAnyFile renders an instant client-side table preview of the cleaned rows.",
      },
    ],
  },
  {
    slug: "zip",
    name: "ZIP",
    extensions: [".zip"],
    headline: "Repair Corrupted ZIP Archives Online Free",
    metaTitle: "Repair Corrupted ZIP Files Locally — RepairAnyFile",
    metaDescription:
      "Recover entries from truncated ZIP archives by rebuilding the Central Directory and EOCD locally in WebAssembly.",
    summary:
      "Scans for Local File Headers (`PK\\x03\\x04`) and rebuilds the ZIP Central Directory and End-of-Central-Directory.",
    repairs: [
      "Missing End-of-Central-Directory on truncated ZIP downloads",
      "Damaged Central Directory metadata",
    ],
    faqs: [
      {
        question: "How does ZIP recovery work without a server?",
        answer:
          "Our Rust WASM engine scans the raw `ArrayBuffer` in your browser memory, locates intact local file headers, and writes a fresh Central Directory.",
      },
    ],
  },
  {
    slug: "gif",
    name: "GIF",
    extensions: [".gif"],
    headline: "Repair Corrupted GIF Animations Online Free",
    metaTitle: "Repair Corrupted GIF Files Locally — RepairAnyFile",
    metaDescription:
      "Fix missing GIF89a headers and 0x3B trailer bytes directly in your browser using WebAssembly.",
    summary:
      "Restores damaged GIF87a/GIF89a header signatures and appends missing 0x3B trailer terminators.",
    repairs: [
      "Corrupted GIF87a or GIF89a header signature",
      "Missing 0x3B trailer byte on truncated GIF downloads",
    ],
    faqs: [
      {
        question: "Does GIF repair preserve animation frames?",
        answer:
          "Yes, all intact frame blocks are kept untouched while restoring the container header and trailer.",
      },
    ],
  },
  {
    slug: "bmp",
    name: "BMP",
    extensions: [".bmp"],
    headline: "Repair Corrupted BMP Images Online Free",
    metaTitle: "Repair Corrupted BMP Images Locally — RepairAnyFile",
    metaDescription:
      "Fix corrupted BMP `BM` signatures and mismatched file size headers locally in your browser.",
    summary:
      "Restores `BM` signatures and recalculates `bfSize` and `biSizeImage` header lengths.",
    repairs: [
      "Corrupted `BM` magic bytes",
      "Mismatched `bfSize` or `biSizeImage` header fields",
    ],
    faqs: [
      {
        question: "Is BMP repair lossless?",
        answer:
          "Yes, pixel data is never re-encoded; only damaged header fields are repaired.",
      },
    ],
  },
  {
    slug: "docx",
    name: "DOCX",
    extensions: [".docx"],
    headline: "Repair Corrupted Word (DOCX) Documents Online Free",
    metaTitle: "Repair Corrupted DOCX Files Locally — RepairAnyFile",
    metaDescription:
      "Recover unreadable Word .docx documents by rebuilding the OOXML ZIP Central Directory locally in WebAssembly.",
    summary:
      "Carves intact OOXML Local File Headers (`PK\\x03\\x04`) and rebuilds the Central Directory and EOCD.",
    repairs: [
      "Missing End-of-Central-Directory on truncated .docx files",
      "Corrupted OOXML container directory",
    ],
    faqs: [
      {
        question: "Are my confidential Word documents uploaded?",
        answer:
          "Never. All DOCX recovery runs 100% locally in your browser via WebAssembly.",
      },
    ],
  },
  {
    slug: "pptx",
    name: "PPTX",
    extensions: [".pptx"],
    headline: "Repair Corrupted PowerPoint (PPTX) Decks Online Free",
    metaTitle: "Repair Corrupted PPTX Files Locally — RepairAnyFile",
    metaDescription:
      "Recover unreadable PowerPoint .pptx presentations locally in your browser without uploading.",
    summary:
      "Carves intact OOXML Local File Headers (`PK\\x03\\x04`) and rebuilds the Central Directory and EOCD.",
    repairs: [
      "Missing End-of-Central-Directory on truncated .pptx files",
      "Corrupted OOXML presentation container",
    ],
    faqs: [
      {
        question: "Is there a file size limit for PPTX repair?",
        answer:
          "Files up to 512 MB can be processed directly inside browser WebAssembly memory.",
      },
    ],
  },
  {
    slug: "pdf",
    name: "PDF",
    extensions: [".pdf"],
    headline: "Repair Corrupted PDF Documents Online Free",
    metaTitle: "Repair Corrupted PDF Files Locally — RepairAnyFile",
    metaDescription:
      "Fix leading garbage before %PDF- headers and missing %%EOF trailers locally in your browser.",
    summary:
      "Trims leading garbage bytes before `%PDF-`, restores missing `%%EOF` trailers, and checks for `xref` tables.",
    repairs: [
      "Leading garbage bytes before `%PDF-` header",
      "Missing `%%EOF` trailer on truncated PDF downloads",
    ],
    faqs: [
      {
        question: "Are my PDFs sent to a cloud server?",
        answer:
          "No. Everything runs offline-capable inside your browser Web Worker.",
      },
    ],
  },
];

export const FIX_ISSUE_PAGES: FixIssueSeoEntry[] = [
  {
    slug: "jpeg-invalid-marker",
    formatSlug: "jpeg",
    headline: "Fix 'Invalid JPEG Marker' Error Online Free",
    metaTitle: "Fix Invalid JPEG Marker Error Locally — RepairAnyFile",
    metaDescription:
      "Resolve 'Invalid JPEG marker' or 'Not a JPEG file' errors in seconds without uploading your photos.",
    symptom:
      "Image viewers report 'Invalid JPEG marker', 'Starts with 0x...', or refuse to render photos recovered from an SD card.",
    howWeFixIt:
      "RepairAnyFile restores the 0xFFD8 SOI header, injects missing standard Huffman tables (DHT), strips broken APPn metadata, and appends 0xFFD9 EOI.",
  },
  {
    slug: "excel-cannot-open-file-format-not-valid",
    formatSlug: "xlsx",
    headline: "Fix 'Excel Cannot Open the File Because the File Format Is Not Valid'",
    metaTitle: "Fix Excel File Format or Extension Is Not Valid — RepairAnyFile",
    metaDescription:
      "Recover .xlsx workbooks when Excel says the file format or extension is not valid. 100% client-side WebAssembly.",
    symptom:
      "Microsoft Excel shows 'Excel cannot open the file because the file format or file extension is not valid' after an interrupted transfer.",
    howWeFixIt:
      "Our WASM OOXML carver scans for intact Local File Headers inside the .xlsx ZIP container and rebuilds the missing Central Directory and EOCD.",
  },
  {
    slug: "wav-file-no-sound-header-corrupted",
    formatSlug: "wav",
    headline: "Fix WAV File With No Sound or Corrupted Header",
    metaTitle: "Fix Corrupted WAV Header & No Sound Locally — RepairAnyFile",
    metaDescription:
      "Repair WAV audio files that fail to play or show 0:00 duration after a recording crash—100% private in your browser.",
    symptom:
      "Audio players show 0:00 duration or refuse to open a large WAV file created before a recorder crash.",
    howWeFixIt:
      "RepairAnyFile recalculates the RIFF and `data` subchunk byte sizes directly from the salvaged audio payload.",
  },
];
