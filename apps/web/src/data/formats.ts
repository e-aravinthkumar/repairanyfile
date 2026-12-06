export type FormatCategory = "image" | "audio" | "video" | "document" | "archive";

export interface FormatStep {
  title: string;
  detail: string;
}

export interface FormatSeoEntry {
  slug: string;
  name: string;
  category: FormatCategory;
  extensions: string[];
  headline: string;
  metaTitle: string;
  metaDescription: string;
  summary: string;
  symptoms: string[];
  repairs: string[];
  cannotFix: string[];
  steps: FormatStep[];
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
    category: "image",
    extensions: [".jpg", ".jpeg"],
    headline: "Repair Corrupted JPEG & JPG Photos Online Free",
    metaTitle: "Repair Corrupted JPEG / JPG Online Free (No Upload) — RepairAnyFile",
    metaDescription:
      "Fix corrupted JPEG and JPG photos 100% locally in your browser using WebAssembly. Restores missing SOI/EOI markers, Huffman tables, byte-stuffing, and strips broken EXIF metadata.",
    summary:
      "Restores missing Start-of-Image (SOI) and End-of-Image (EOI) markers, injects standard baseline Huffman tables (DHT) for SD-card recoveries, escapes unescaped 0xFF scan bytes, and strips malformed EXIF segments.",
    symptoms: [
      "\"Invalid JPEG marker\" or \"Not a valid JPEG file\" error on open",
      "Photos recovered from SD cards fail to open due to missing Huffman tables",
      "Image viewers crash on corrupted EXIF or APPn metadata blocks",
      "Truncated downloads render only the top portion or fail at EOF",
    ],
    repairs: [
      "Restores missing or damaged 0xFFD8 (SOI) and 0xFFD9 (EOI) markers",
      "Injects standard baseline Huffman tables (DHT) when missing",
      "Escapes unescaped 0xFF bytes inside the compressed scan stream (0xFF 0x00 stuffing)",
      "Strips malformed APPn / EXIF metadata blocks and trims trailing garbage after EOI",
      "Verifies real browser decoding and offers a Canvas \"Save Clean Copy\" re-encode",
    ],
    cannotFix: [
      "Photos missing both Start-of-Frame (SOF) dimensions and Quantization Tables (DQT)",
      "Visual gray bands or color shifts inside a syntactically valid compressed pixel bitstream",
    ],
    steps: [
      {
        title: "Scan Markers & Metadata",
        detail: "Checks SOI, DQT, SOF, DHT, SOS, and EOI markers and strips broken EXIF segments.",
      },
      {
        title: "Repair Scan Stuffing",
        detail: "Escapes stray 0xFF bytes in the entropy stream and appends a clean 0xFFD9 EOI.",
      },
      {
        title: "Verify Browser Decode",
        detail: "Runs a native image decode check and lets you export a re-encoded clean copy.",
      },
    ],
    faqs: [
      {
        question: "Are my personal photos uploaded to a server?",
        answer:
          "No. RepairAnyFile runs compiled Rust WebAssembly directly inside a Web Worker in your browser. Zero bytes leave your device.",
      },
      {
        question: "Why does my repaired JPEG still show gray blocks?",
        answer:
          "If all JPEG headers are intact, gray bands or color shifts come from corruption inside the compressed pixel bitstream itself, which cannot be mathematically reconstructed without the original photo. You can use 'Save Clean Copy' to export the visible pixels.",
      },
      {
        question: "Is JPEG repair free for large batches?",
        answer:
          "Yes. You can drop multiple photos at once and download them all in a single ZIP with no watermarks or paywalls.",
      },
    ],
  },
  {
    slug: "png",
    name: "PNG",
    category: "image",
    extensions: [".png"],
    headline: "Repair Corrupted PNG Images & CRC Errors Online",
    metaTitle: "Repair Corrupted PNG Files Free (100% Local) — RepairAnyFile",
    metaDescription:
      "Fix damaged PNG files, invalid CRC32 chunk checksums, truncated IDAT chunks, and missing IEND chunks locally in your browser without uploading.",
    summary:
      "Reconstructs the 8-byte PNG signature (including shifted IHDR headers), recomputes CRC32 checksums for damaged chunks, validates zlib IDAT headers, and appends missing IEND terminators.",
    symptoms: [
      "\"CRC error\" or \"PNG file corrupted by ASCII conversion\"",
      "Truncated downloads fail to open because the final IEND chunk is missing",
      "Leading bytes or damaged 8-byte PNG signature prevents previewing",
    ],
    repairs: [
      "Restores damaged or shifted 8-byte PNG file signatures by locating IHDR",
      "Recomputes valid CRC32 checksums for IHDR, PLTE, and IDAT chunks",
      "Clamps truncated IDAT chunk lengths to available bytes",
      "Validates the first IDAT zlib header and appends missing IEND terminators",
    ],
    cannotFix: [
      "Files missing both IHDR header dimensions and IDAT compressed pixel chunks",
      "Corrupted zlib deflate streams inside IDAT (flagged clearly in diagnostic notes)",
    ],
    steps: [
      {
        title: "Restore Signature & IHDR",
        detail: "Verifies the 8-byte PNG magic header and aligns to the IHDR chunk.",
      },
      {
        title: "Rebuild Chunk CRCs",
        detail: "Recalculates CRC32 checksums for every chunk and checks the IDAT zlib header.",
      },
      {
        title: "Append IEND & Verify",
        detail: "Adds the IEND terminator and verifies rendering with the browser decoder.",
      },
    ],
    faqs: [
      {
        question: "Why does my PNG say 'CRC error' or fail to open?",
        answer:
          "Incomplete transfers or storage errors often corrupt chunk CRC32 checksums or cut off the final IEND chunk. RepairAnyFile recalculates valid CRCs and restores IEND locally.",
      },
      {
        question: "Can it fix a PNG whose header bytes were partially cut off?",
        answer:
          "Yes. If the IHDR chunk is within the first 32 bytes, the engine realigns to IHDR and restores the full 8-byte PNG signature.",
      },
      {
        question: "What if the PNG renders partially in preview?",
        answer:
          "Click 'Save Clean Copy (Re-encode)' above the preview to export the rendered pixels as a spec-compliant PNG.",
      },
    ],
  },
  {
    slug: "webp",
    name: "WebP",
    category: "image",
    extensions: [".webp"],
    headline: "Repair Corrupted WebP Images Online Free",
    metaTitle: "Repair Corrupted WebP Images Locally — RepairAnyFile",
    metaDescription:
      "Fix WebP RIFF container headers, WEBP FourCC markers, and payload lengths directly in your browser using WebAssembly.",
    summary:
      "Validates and repairs RIFF container headers, WEBP FourCC signatures, and payload lengths locally—including streaming mode for large WebP files.",
    symptoms: [
      "WebP fails to open with \"Invalid RIFF header\" or \"Truncated file\"",
      "Mismatched RIFF payload length after an interrupted download",
      "Corrupted WEBP FourCC marker prevents browser or editor recognition",
    ],
    repairs: [
      "Restores corrupted RIFF and WEBP FourCC header signatures",
      "Recalculates RIFF payload length to match actual file bytes",
      "Rejects undersized (<12-byte) files with an explicit explanation",
      "Streams files >25 MB via File.slice() without loading the full payload into RAM",
    ],
    cannotFix: [
      "Files smaller than 12 bytes with no RIFF container header",
      "Damaged VP8 or VP8L compressed pixel bitstreams inside an intact RIFF container",
    ],
    steps: [
      {
        title: "Inspect RIFF & WEBP",
        detail: "Checks the 12-byte RIFF/WEBP container header and payload size.",
      },
      {
        title: "Patch Header Lengths",
        detail: "Updates the RIFF size field to match the actual byte length.",
      },
      {
        title: "Decode & Re-encode",
        detail: "Verifies browser WebP rendering and offers a clean PNG re-encode.",
      },
    ],
    faqs: [
      {
        question: "Does WebP repair work offline?",
        answer:
          "Once the page and WASM module are loaded, all repair logic executes locally in your browser without server calls.",
      },
      {
        question: "Can I convert a salvaged WebP to PNG?",
        answer:
          "Yes. If the WebP decodes in the preview, click 'Save Clean Copy (Re-encode)' to download it as a clean PNG.",
      },
    ],
  },
  {
    slug: "gif",
    name: "GIF",
    category: "image",
    extensions: [".gif"],
    headline: "Repair Corrupted GIF Animations Online Free",
    metaTitle: "Repair Corrupted GIF Files Locally — RepairAnyFile",
    metaDescription:
      "Fix missing GIF87a/GIF89a headers and 0x3B trailer bytes directly in your browser using WebAssembly.",
    summary:
      "Restores damaged GIF87a/GIF89a header signatures and appends missing 0x3B trailer terminators while preserving intact animation frames.",
    symptoms: [
      "Animated GIF stops playing or refuses to open in browsers/viewers",
      "Corrupted GIF89a header after file transfer or recovery",
      "Missing 0x3B trailer byte on truncated GIF downloads",
    ],
    repairs: [
      "Restores missing or corrupted GIF87a/GIF89a 6-byte header signatures",
      "Appends missing 0x3B GIF trailer terminator byte",
      "Streams large GIFs (>25 MB) using edge-only patching",
      "Verifies browser image decoding after repair",
    ],
    cannotFix: [
      "Files smaller than 13 bytes missing the Logical Screen Descriptor",
      "Severely corrupted LZW pixel blocks inside individual frames",
    ],
    steps: [
      {
        title: "Verify GIF89a Header",
        detail: "Checks the 6-byte version signature and 7-byte screen descriptor.",
      },
      {
        title: "Restore 0x3B Trailer",
        detail: "Appends the standard GIF end-of-stream byte if truncated.",
      },
      {
        title: "Preview & Verify",
        detail: "Confirms the repaired GIF renders in the browser preview.",
      },
    ],
    faqs: [
      {
        question: "Does GIF repair preserve animation frames?",
        answer:
          "Yes, all intact frame blocks are kept untouched while restoring the container header and trailer.",
      },
      {
        question: "Why does a GIF under 13 bytes fail?",
        answer:
          "A valid GIF requires at least a 6-byte header plus a 7-byte Logical Screen Descriptor describing width, height, and color table flags.",
      },
    ],
  },
  {
    slug: "bmp",
    name: "BMP",
    category: "image",
    extensions: [".bmp"],
    headline: "Repair Corrupted BMP Images Online Free",
    metaTitle: "Repair Corrupted BMP Images Locally — RepairAnyFile",
    metaDescription:
      "Fix corrupted BMP BM signatures and mismatched bfSize/biSizeImage headers locally in your browser.",
    summary:
      "Restores `BM` magic signatures and recalculates `bfSize` and `biSizeImage` header lengths losslessly in your browser.",
    symptoms: [
      "Bitmap image fails to open with \"Invalid BMP header\"",
      "Mismatched bfSize or biSizeImage fields after truncation",
      "Damaged BM magic bytes prevent Windows/macOS previewing",
    ],
    repairs: [
      "Restores corrupted 2-byte `BM` file signature",
      "Recalculates `bfSize` total file size in the BMP file header",
      "Updates `biSizeImage` in BITMAPINFOHEADER to match pixel payload",
      "Streams large BMPs (>25 MB) via zero-copy File.slice() patching",
    ],
    cannotFix: [
      "Files smaller than 26 bytes missing the DIB header",
      "Overwritten or zeroed raw pixel arrays",
    ],
    steps: [
      {
        title: "Check BM & DIB Header",
        detail: "Inspects the 14-byte file header and BITMAPINFOHEADER.",
      },
      {
        title: "Recalculate Sizes",
        detail: "Fixes `bfSize` and `biSizeImage` against the real byte length.",
      },
      {
        title: "Verify & Export",
        detail: "Previews the bitmap and lets you download or re-encode as PNG.",
      },
    ],
    faqs: [
      {
        question: "Is BMP repair lossless?",
        answer:
          "Yes, pixel data is never re-encoded; only damaged header fields are repaired.",
      },
      {
        question: "Can I save a repaired BMP as PNG?",
        answer:
          "Yes, once previewed you can click 'Save Clean Copy (Re-encode)' to export a smaller PNG.",
      },
    ],
  },
  {
    slug: "tiff",
    name: "TIFF",
    category: "image",
    extensions: [".tif", ".tiff"],
    headline: "Repair Corrupted TIFF Images & IFD Headers Free",
    metaTitle: "Repair Corrupted TIFF Images Locally — RepairAnyFile",
    metaDescription:
      "Fix corrupted TIFF byte-order marks, magic version 42, and out-of-bounds IFD0 directory pointers 100% locally in your browser.",
    summary:
      "Restores TIFF `II`/`MM` byte-order headers and magic 42, clamps out-of-bounds IFD0 entry counts, and terminates broken next-IFD pointers.",
    symptoms: [
      "TIFF image fails to open with \"Invalid TIFF directory\" or \"Bad magic number\"",
      "Corrupted IFD0 entry count or next-IFD offset after partial transfer",
      "Damaged II/MM byte-order mark in scanned documents or photos",
    ],
    repairs: [
      "Restores corrupted `II` / `MM` byte-order mark and TIFF magic 42",
      "Validates IFD0 offset and clamps out-of-bounds IFD0 entry counts",
      "Terminates out-of-bounds next-IFD pointers with 0x00000000",
    ],
    cannotFix: [
      "Files smaller than 14 bytes or missing a valid IFD0 offset",
      "Encrypted or overwritten raw strip/tile pixel data",
    ],
    steps: [
      {
        title: "Verify Byte Order & Magic",
        detail: "Checks `II`/`MM` endianness and TIFF magic version 42.",
      },
      {
        title: "Clamp IFD0 Pointers",
        detail: "Clamps out-of-bounds IFD0 entry counts and fixes broken next-IFD links.",
      },
      {
        title: "Download Locally",
        detail: "Exports the repaired TIFF immediately with zero server uploads.",
      },
    ],
    faqs: [
      {
        question: "Does RepairAnyFile support both little-endian and big-endian TIFF?",
        answer:
          "Yes, both Intel (`II`) and Motorola (`MM`) TIFF byte orders are inspected and repaired.",
      },
    ],
  },
  {
    slug: "ico",
    name: "ICO",
    category: "image",
    extensions: [".ico"],
    headline: "Repair Corrupted Windows ICO Icon Files Free",
    metaTitle: "Repair Corrupted ICO Files Locally — RepairAnyFile",
    metaDescription:
      "Fix corrupted ICO ICONDIR headers and out-of-bounds icon resource sizes locally in your browser via WebAssembly.",
    summary:
      "Restores ICO `ICONDIR` headers, clamps invalid entry counts, and repairs out-of-bounds image resource sizes.",
    symptoms: [
      "Windows or browser refuses to load a `.ico` favicon",
      "Truncated icon file with mismatched `bytes_in_res` directory size",
      "Corrupted ICONDIR reserved/type bytes",
    ],
    repairs: [
      "Restores ICONDIR header (`reserved=0`, `type=1`)",
      "Clamps directory entry counts to available directory bytes",
      "Clamps oversized or zero `bytes_in_res` lengths to available image data",
    ],
    cannotFix: [
      "Files smaller than 22 bytes with no ICONDIRENTRY",
      "ICO files where all entry offsets point past EOF",
    ],
    steps: [
      {
        title: "Validate ICONDIR",
        detail: "Checks and restores the 6-byte ICONDIR header and entry count.",
      },
      {
        title: "Fix Entry Sizes",
        detail: "Clamps each 16-byte ICONDIRENTRY resource size to available bytes.",
      },
      {
        title: "Preview & Export",
        detail: "Previews the icon in-browser and lets you download or save as PNG.",
      },
    ],
    faqs: [
      {
        question: "Can I convert a repaired ICO to PNG?",
        answer:
          "Yes, once previewed in the browser you can click 'Salvage as PNG' to export a clean PNG.",
      },
    ],
  },
  {
    slug: "wav",
    name: "WAV",
    category: "audio",
    extensions: [".wav"],
    headline: "Repair Truncated WAV Audio Files & Headers Online",
    metaTitle: "Repair Corrupted WAV Audio Files Free (No Upload) — RepairAnyFile",
    metaDescription:
      "Fix unplayable WAV recordings with zeroed RIFF/data chunk sizes and unaligned trailing bytes locally in your browser—even for multi-gigabyte recordings.",
    summary:
      "Recalculates RIFF and `data` subchunk sizes on WAV recordings interrupted by app crashes, trims unaligned trailing sample bytes, and streams >25 MB files in constant memory.",
    symptoms: [
      "WAV file shows 0:00 duration or refuses to play in VLC, Audacity, or QuickTime",
      "Loud click or static at the end of a cut-off recording",
      "Large recording created before a crash has a zeroed `data` chunk size",
    ],
    repairs: [
      "Restores corrupted RIFF and WAVE FourCC container markers",
      "Recalculates zeroed or mismatched RIFF and `data` chunk sizes",
      "Trims trailing partial-sample bytes to match `fmt ` block alignment",
      "Streams recordings >25 MB in ~256 KB RAM without loading audio into WASM",
    ],
    cannotFix: [
      "RF64 (>4 GB) 64-bit WAV containers (detected and flagged honestly)",
      "WAV files missing the `fmt ` or `data` chunks entirely",
    ],
    steps: [
      {
        title: "Inspect RIFF & fmt",
        detail: "Reads the RIFF header and sample `block_align` from `fmt `.",
      },
      {
        title: "Align & Resize data",
        detail: "Trims partial-sample trailing bytes and updates RIFF/data byte counts.",
      },
      {
        title: "Verify Playback",
        detail: "Probes audio duration in the browser and renders an audio player.",
      },
    ],
    faqs: [
      {
        question: "Why won't my recorded WAV file play even though it is large?",
        answer:
          "Audio recorders write the `data` chunk size when stopping recording. If the app crashes, the header still says 0 bytes. RepairAnyFile recalculates the true payload size.",
      },
      {
        question: "Can I repair a 500 MB or 1 GB WAV recording on mobile?",
        answer:
          "Yes. Files over 25 MB use streaming edge-patching (`File.slice()`), patching only the header without loading the audio payload into RAM.",
      },
    ],
  },
  {
    slug: "mp3",
    name: "MP3",
    category: "audio",
    extensions: [".mp3"],
    headline: "Repair Corrupted MP3 Audio & Frame Sync Errors",
    metaTitle: "Repair Corrupted MP3 Files Free (100% Local) — RepairAnyFile",
    metaDescription:
      "Resynchronize MPEG Layer III audio frames, strip corrupt ID3v2 headers and empty Xing/Info frames, and recover playable MP3s locally.",
    summary:
      "Strips corrupt ID3v2 prefixes and empty Xing/Info VBR headers, requires consecutive MPEG frame verification to avoid false-syncs, and salvages playable audio.",
    symptoms: [
      "MP3 skips, clicks, or stops playing partway through",
      "Players show 0:00 duration due to a corrupted Xing/Info VBR header",
      "\"Not a valid MP3 file\" caused by a damaged ID3v2 tag prefix",
    ],
    repairs: [
      "Skips or strips corrupted ID3v2 tag prefixes with invalid syncsafe sizes",
      "Requires consecutive MPEG frame verification to reject false-sync noise",
      "Strips empty/zeroed Xing or Info VBR header frames",
      "Drops incomplete trailing frames and reports exact recovered byte percentage",
    ],
    cannotFix: [
      "Files with zero valid MPEG Layer III frame sync headers",
      "Non-MP3 audio (such as AAC/M4A) renamed to .mp3",
    ],
    steps: [
      {
        title: "Check ID3v2 Prefix",
        detail: "Preserves valid ID3v2 tags or strips broken tag headers.",
      },
      {
        title: "Resync MPEG Frames",
        detail: "Verifies consecutive Layer III frames and removes corrupt gaps.",
      },
      {
        title: "Verify Playback",
        detail: "Probes playable duration in the browser and reports recovered percentage.",
      },
    ],
    faqs: [
      {
        question: "Will repairing an MP3 re-encode or reduce audio quality?",
        answer:
          "No. Intact MPEG audio frames are copied byte-for-byte without decoding or re-encoding.",
      },
      {
        question: "Why does it strip empty Xing/Info frames?",
        answer:
          "When a VBR header frame has zeroed byte/frame counts, media players display 0:00 duration or fail to seek. Removing it lets players compute duration cleanly.",
      },
    ],
  },
  {
    slug: "xlsx",
    name: "XLSX",
    category: "document",
    extensions: [".xlsx"],
    headline: "Repair Corrupted Excel (XLSX) Workbooks Online Free",
    metaTitle: "Repair Corrupted Excel XLSX Files Locally — RepairAnyFile",
    metaDescription:
      "Fix 'Excel cannot open the file because the file format or file extension is not valid' locally in your browser via WebAssembly.",
    summary:
      "Carves intact OOXML Local File Headers (`PK\\x03\\x04`), resolves bit-3 Data Descriptors (`PK\\x07\\x08`), and rebuilds the ZIP Central Directory and EOCD.",
    symptoms: [
      "\"Excel cannot open the file because the file format or file extension is not valid\"",
      "Workbook fails to open after an interrupted email or cloud download",
      "Streaming-exported .xlsx files missing End-of-Central-Directory metadata",
    ],
    repairs: [
      "Carves intact `PK\\x03\\x04` Local File Headers across damaged offsets",
      "Resolves bit-3 Data Descriptor entries (`PK\\x07\\x08`) for crc32 and sizes",
      "Rebuilds a valid ZIP Central Directory and End-of-Central-Directory (EOCD)",
      "Validates existing EOCD offsets before marking a workbook healthy",
    ],
    cannotFix: [
      "Encrypted or password-protected .xlsx workbooks",
      "Workbooks where internal XML files (`xl/workbook.xml`) are overwritten with zeros",
    ],
    steps: [
      {
        title: "Carve OOXML Entries",
        detail: "Scans for `PK\\x03\\x04` local file headers and `PK\\x07\\x08` descriptors.",
      },
      {
        title: "Rebuild Directory",
        detail: "Writes a fresh Central Directory and 22-byte EOCD record.",
      },
      {
        title: "Export Locally",
        detail: "Downloads the reconstructed .xlsx with zero server uploads.",
      },
    ],
    faqs: [
      {
        question: "Is it safe to repair confidential financial spreadsheets here?",
        answer:
          "Yes. Your .xlsx file never leaves your computer—everything runs inside a local WebAssembly sandbox.",
      },
      {
        question: "What if Excel still warns about unreadable content?",
        answer:
          "Once the ZIP container is rebuilt, Excel's built-in 'Open and Repair' can usually load the salvaged XML sheets.",
      },
    ],
  },
  {
    slug: "docx",
    name: "DOCX",
    category: "document",
    extensions: [".docx"],
    headline: "Repair Corrupted Word (DOCX) Documents Online Free",
    metaTitle: "Repair Corrupted DOCX Files Locally — RepairAnyFile",
    metaDescription:
      "Recover unreadable Word .docx documents by rebuilding the OOXML ZIP Central Directory and resolving data descriptors locally in WebAssembly.",
    summary:
      "Carves intact OOXML Local File Headers (`PK\\x03\\x04`), resolves bit-3 Data Descriptors, and rebuilds the Central Directory and EOCD for Word documents.",
    symptoms: [
      "\"Word experienced an error trying to open the file\"",
      "\"The file cannot be opened because there are problems with the contents\"",
      "Truncated .docx download refuses to open in Word or Google Docs",
    ],
    repairs: [
      "Carves intact `PK\\x03\\x04` OOXML entries from truncated .docx files",
      "Extracts sizes and CRCs from `PK\\x07\\x08` Data Descriptors",
      "Rebuilds missing Central Directory and EOCD records",
    ],
    cannotFix: [
      "Password-protected or DRM-encrypted Word documents",
      "Legacy binary `.doc` files (Word 97–2003 format)",
    ],
    steps: [
      {
        title: "Scan OOXML Parts",
        detail: "Locates `word/document.xml` and other intact `PK\\x03\\x04` entries.",
      },
      {
        title: "Rebuild Archive Index",
        detail: "Reconstructs the Central Directory and EOCD metadata.",
      },
      {
        title: "Download Repaired DOCX",
        detail: "Saves the recovered Word file locally.",
      },
    ],
    faqs: [
      {
        question: "Are my confidential Word documents uploaded?",
        answer:
          "Never. All DOCX recovery runs 100% locally in your browser via WebAssembly.",
      },
      {
        question: "Does this work for legacy .doc files?",
        answer:
          "No, only modern ZIP-based `.docx` files are supported.",
      },
    ],
  },
  {
    slug: "pptx",
    name: "PPTX",
    category: "document",
    extensions: [".pptx"],
    headline: "Repair Corrupted PowerPoint (PPTX) Decks Online Free",
    metaTitle: "Repair Corrupted PPTX Files Locally — RepairAnyFile",
    metaDescription:
      "Recover unreadable PowerPoint .pptx presentations locally in your browser without uploading.",
    summary:
      "Carves intact OOXML Local File Headers (`PK\\x03\\x04`), resolves bit-3 Data Descriptors, and rebuilds the Central Directory and EOCD.",
    symptoms: [
      "\"PowerPoint found a problem with content in presentation.pptx\"",
      "Truncated slide deck download fails to open",
      "Corrupted ZIP directory prevents extracting embedded media",
    ],
    repairs: [
      "Carves intact slide, theme, and media entries from truncated .pptx files",
      "Resolves `PK\\x07\\x08` Data Descriptors for streaming-exported decks",
      "Rebuilds Central Directory and EOCD records locally",
    ],
    cannotFix: [
      "Password-protected presentations",
      "Legacy binary `.ppt` files",
    ],
    steps: [
      {
        title: "Carve Slide Entries",
        detail: "Scans for intact `PK\\x03\\x04` slide and media headers.",
      },
      {
        title: "Rebuild EOCD",
        detail: "Writes a fresh Central Directory and End-of-Central-Directory.",
      },
      {
        title: "Download Locally",
        detail: "Saves the repaired .pptx directly to your device.",
      },
    ],
    faqs: [
      {
        question: "Is there a file size limit for PPTX repair?",
        answer:
          "Desktop browsers support up to 512 MB and mobile browsers up to 150 MB in local WASM memory.",
      },
    ],
  },
  {
    slug: "pdf",
    name: "PDF",
    category: "document",
    extensions: [".pdf"],
    headline: "Repair Corrupted PDF Documents & Rebuild xref Tables",
    metaTitle: "Repair Corrupted PDF Files Locally — RepairAnyFile",
    metaDescription:
      "Rebuild missing PDF xref cross-reference tables, trim leading garbage before %PDF-, and restore %%EOF trailers locally in your browser.",
    summary:
      "Trims leading garbage bytes before `%PDF-`, scans indirect objects to rebuild missing `xref` tables and `trailer` dictionaries, and restores missing `%%EOF` markers.",
    symptoms: [
      "\"There was an error opening this document. The file is damaged and could not be repaired\"",
      "\"Missing xref table\" or \"Root object is missing\" in PDF readers",
      "Truncated PDF download missing its `%%EOF` trailer",
    ],
    repairs: [
      "Trims leading garbage bytes before the `%PDF-` header signature",
      "Scans `N M obj` byte offsets and rebuilds missing `xref` + `trailer` + `startxref`",
      "Appends missing `%%EOF` trailer markers on truncated PDFs",
      "Streams large PDFs (>25 MB) for header/EOF patching without full-RAM copies",
    ],
    cannotFix: [
      "Encrypted or password-protected PDFs",
      "Files with no `%PDF-` header anywhere in the file",
    ],
    steps: [
      {
        title: "Locate %PDF- & Objects",
        detail: "Trims leading junk and indexes indirect `obj` byte offsets.",
      },
      {
        title: "Rebuild xref & %%EOF",
        detail: "Generates a valid `xref` table, `/Root` trailer, and `%%EOF`.",
      },
      {
        title: "Download Repaired PDF",
        detail: "Outputs a spec-compliant PDF without uploading sensitive documents.",
      },
    ],
    faqs: [
      {
        question: "Are my PDFs sent to a cloud server?",
        answer:
          "No. Everything runs locally inside your browser Web Worker.",
      },
      {
        question: "Can it fix a PDF missing its xref cross-reference table?",
        answer:
          "Yes. When the `xref` table is missing, RepairAnyFile scans all indirect PDF objects and `/Catalog` references to rebuild `xref`, `trailer`, and `startxref`.",
      },
    ],
  },
  {
    slug: "csv",
    name: "CSV",
    category: "document",
    extensions: [".csv", ".tsv"],
    headline: "Repair Malformed CSV & TSV Spreadsheets Online",
    metaTitle: "Repair Corrupted CSV Files Free (No Upload) — RepairAnyFile",
    metaDescription:
      "Clean invalid UTF-8 bytes, remove NUL characters, and fix unclosed quotes in CSV files locally in your browser.",
    summary:
      "Sanitizes broken UTF-8 sequences, strips NUL (0x00) bytes, and auto-closes unclosed quotes (while preserving valid multi-line RFC 4180 quoted cells).",
    symptoms: [
      "Excel or Google Sheets merges hundreds of rows into one cell",
      "Import fails with \"Invalid UTF-8\" or embedded NUL byte errors",
      "Broken quotes shift columns across the rest of the spreadsheet",
    ],
    repairs: [
      "Sanitizes invalid UTF-8 byte sequences",
      "Removes embedded NUL (0x00) bytes",
      "Auto-closes unclosed double quotes when total quote count is odd",
      "Preserves valid RFC 4180 multi-line quoted fields and renders an instant table preview",
    ],
    cannotFix: [
      "Semantic column swaps where delimiters are missing entirely",
    ],
    steps: [
      {
        title: "Sanitize Encoding",
        detail: "Replaces invalid UTF-8 bytes and strips NUL characters.",
      },
      {
        title: "Balance Quotes",
        detail: "Closes unbalanced quotes without breaking valid multi-line cells.",
      },
      {
        title: "Preview Table",
        detail: "Displays an RFC 4180 table preview before you download.",
      },
    ],
    faqs: [
      {
        question: "Can I preview my repaired CSV before downloading?",
        answer:
          "Yes, RepairAnyFile renders an instant client-side table preview of the cleaned rows.",
      },
      {
        question: "Will it break multi-line cells inside quotes?",
        answer:
          "No. The repairer checks total quote parity across the file so valid multi-line quoted fields stay intact.",
      },
    ],
  },
  {
    slug: "zip",
    name: "ZIP",
    category: "archive",
    extensions: [".zip"],
    headline: "Repair Corrupted ZIP Archives Online Free",
    metaTitle: "Repair Corrupted ZIP Files Locally — RepairAnyFile",
    metaDescription:
      "Recover entries from truncated ZIP archives by resolving data descriptors and rebuilding the Central Directory and EOCD locally in WebAssembly.",
    summary:
      "Scans for Local File Headers (`PK\\x03\\x04`), resolves bit-3 Data Descriptors (`PK\\x07\\x08`), and rebuilds the ZIP Central Directory and End-of-Central-Directory.",
    symptoms: [
      "\"Unexpected end of archive\" or \"End-of-central-directory signature not found\"",
      "Windows Explorer or macOS Archive Utility refuses to unzip a partial download",
      "ZIP files with corrupted leading magic bytes or missing directory index",
    ],
    repairs: [
      "Carves intact `PK\\x03\\x04` Local File Headers even if the directory is lost",
      "Extracts CRC32 and sizes from `PK\\x07\\x08` bit-3 Data Descriptors",
      "Rebuilds a valid Central Directory and 22-byte EOCD record",
      "Detects `.zip` files by extension even when leading magic bytes are damaged",
    ],
    cannotFix: [
      "Encrypted or password-protected ZIP archives",
      "Entries whose compressed DEFLATE payload was overwritten mid-file",
    ],
    steps: [
      {
        title: "Carve Local Headers",
        detail: "Scans raw bytes for intact `PK\\x03\\x04` file entries.",
      },
      {
        title: "Rebuild Central Directory",
        detail: "Writes a fresh Central Directory and EOCD trailer.",
      },
      {
        title: "Download Archive",
        detail: "Saves the extractable `.zip` directly to your device.",
      },
    ],
    faqs: [
      {
        question: "How does ZIP recovery work without a server?",
        answer:
          "Our Rust WASM engine scans the raw file in your browser memory, locates intact local file headers, and writes a fresh Central Directory.",
      },
    ],
  },
  {
    slug: "json",
    name: "JSON",
    category: "document",
    extensions: [".json"],
    headline: "Repair Corrupted & Truncated JSON Files Online Free",
    metaTitle: "Repair Corrupted JSON Files Locally — RepairAnyFile",
    metaDescription:
      "Strip trailing commas, close truncated braces/brackets, remove NUL/BOM bytes, and fix invalid UTF-8 in JSON files locally.",
    summary:
      "Sanitizes invalid UTF-8 and NUL/BOM prefixes, removes invalid trailing commas, and closes unclosed strings, arrays, and objects.",
    symptoms: [
      "\"Unexpected token }\" or \"Unexpected end of JSON input\" on import",
      "API dumps or config files cut off before closing braces",
      "UTF-8 BOM or embedded NUL bytes break strict JSON parsers",
    ],
    repairs: [
      "Strips UTF-8 BOM prefixes and embedded NUL (0x00) bytes",
      "Removes trailing commas before `}` and `]` outside string literals",
      "Closes unclosed strings, `{}` objects, and `[]` arrays at EOF",
    ],
    cannotFix: [
      "Completely missing key-value pairs in the middle of a truncated object",
    ],
    steps: [
      {
        title: "Sanitize Encoding",
        detail: "Strips BOM, NUL bytes, and invalid UTF-8 sequences.",
      },
      {
        title: "Fix Commas & Braces",
        detail: "Removes trailing commas and balances open `{}`/`[]` delimiters.",
      },
      {
        title: "Download Clean JSON",
        detail: "Outputs valid UTF-8 JSON locally with zero uploads.",
      },
    ],
    faqs: [
      {
        question: "Will it modify commas inside string values?",
        answer:
          "No. The parser tracks JSON string boundaries and escaped quotes so string contents remain untouched.",
      },
    ],
  },
  {
    slug: "xml",
    name: "XML",
    category: "document",
    extensions: [".xml"],
    headline: "Repair Corrupted XML Files & Unclosed Tags Online Free",
    metaTitle: "Repair Corrupted XML Files Locally — RepairAnyFile",
    metaDescription:
      "Strip invalid XML control characters, fix UTF-8 encoding, and auto-close unclosed XML tags locally in your browser.",
    summary:
      "Strips invalid XML 1.0 control bytes, sanitizes broken UTF-8 sequences, and closes unclosed element tags at EOF.",
    symptoms: [
      "\"Premature end of data in tag\" or \"xmlParseCharRef: invalid xmlChar value\"",
      "Truncated XML export fails to open in browsers or parsers",
    ],
    repairs: [
      "Strips invalid XML control characters (0x00–0x08, 0x0B, 0x0C, 0x0E–0x1F)",
      "Sanitizes invalid UTF-8 byte sequences",
      "Auto-closes unclosed element tags in reverse nesting order",
    ],
    cannotFix: [
      "Unescaped raw `<` or `&` inside unquoted text nodes",
    ],
    steps: [
      {
        title: "Strip Control Bytes",
        detail: "Removes illegal XML 1.0 control characters and NUL bytes.",
      },
      {
        title: "Close Open Tags",
        detail: "Tracks the element stack and appends missing closing tags.",
      },
      {
        title: "Download Repaired XML",
        detail: "Saves the cleaned XML directly to your device.",
      },
    ],
    faqs: [
      {
        question: "Are confidential XML exports kept private?",
        answer:
          "Yes, all XML cleaning runs locally inside your browser Web Worker.",
      },
    ],
  },
  {
    slug: "svg",
    name: "SVG",
    category: "image",
    extensions: [".svg"],
    headline: "Repair Corrupted SVG Vector Graphics Online Free",
    metaTitle: "Repair Corrupted SVG Files Locally — RepairAnyFile",
    metaDescription:
      "Fix truncated SVG files, strip invalid XML control bytes, and auto-close unclosed SVG tags locally in your browser.",
    summary:
      "Sanitizes invalid XML control characters, closes truncated `<svg>`/`<g>` tags, and previews the recovered vector graphic.",
    symptoms: [
      "SVG renders blank or shows \"XML Parsing Error: no root element found\"",
      "Truncated SVG export missing its closing `</svg>` tag",
    ],
    repairs: [
      "Strips invalid XML control bytes and NUL characters",
      "Auto-closes unclosed `<svg>`, `<g>`, or path container tags at EOF",
      "Renders an instant SVG preview in the browser",
    ],
    cannotFix: [
      "Truncated numeric path `d` coordinates mid-attribute",
    ],
    steps: [
      {
        title: "Clean SVG Markup",
        detail: "Removes illegal control bytes and invalid UTF-8 sequences.",
      },
      {
        title: "Close SVG Tags",
        detail: "Appends missing closing tags such as `</g>` and `</svg>`.",
      },
      {
        title: "Preview & Download",
        detail: "Displays the rendered SVG and lets you download or export PNG.",
      },
    ],
    faqs: [
      {
        question: "Can I export a repaired SVG as a PNG?",
        answer:
          "Yes, when the SVG renders in the preview you can click 'Save Clean Copy (Re-encode)' to export a PNG.",
      },
    ],
  },
  {
    slug: "mp4",
    name: "MP4",
    category: "video",
    extensions: [".mp4"],
    headline: "Repair Corrupted MP4 Videos & Truncated Atoms Online",
    metaTitle: "Repair Corrupted MP4 Video Files Locally — RepairAnyFile",
    metaDescription:
      "Fix MP4 videos with truncated or zeroed mdat media atom sizes and inspect moov index atoms 100% locally in your browser.",
    summary:
      "Walks ISO Base Media (`ftyp`, `moov`, `mdat`) atoms, repairs truncated or zeroed `mdat` media sizes, and checks for missing `moov` index atoms.",
    symptoms: [
      "MP4 video won't play or shows \"Invalid data found when processing input\"",
      "Phone or screen recording cut off before writing the final `mdat` size",
      "Players report missing `moov` atom on crashed camera recordings",
    ],
    repairs: [
      "Verifies `ftyp`, `moov`, and `mdat` ISO BMFF atom structure",
      "Recalculates zeroed or truncated `mdat` media atom sizes to match EOF",
      "Probes playable video metadata and renders an in-browser video player",
    ],
    cannotFix: [
      "Recordings where the `moov` codec/timestamp index atom was never written",
      "Encrypted DRM video streams",
    ],
    steps: [
      {
        title: "Inspect MP4 Atoms",
        detail: "Walks `ftyp`, `moov`, and `mdat` box headers.",
      },
      {
        title: "Fix mdat Size",
        detail: "Updates truncated or zeroed `mdat` byte lengths to match EOF.",
      },
      {
        title: "Verify Playback",
        detail: "Probes video dimensions/duration and renders a local player.",
      },
    ],
    faqs: [
      {
        question: "Are my private videos uploaded to a server?",
        answer:
          "No. All MP4 inspection and repair runs locally inside your browser Web Worker.",
      },
      {
        question: "What if my MP4 is missing its moov atom?",
        answer:
          "If the camera crashed before writing `moov`, RepairAnyFile flags it honestly as `Partially Repaired` because codec parameters and frame timestamps are absent.",
      },
    ],
  },
  {
    slug: "mov",
    name: "MOV",
    category: "video",
    extensions: [".mov"],
    headline: "Repair Corrupted QuickTime (MOV) Videos Online Free",
    metaTitle: "Repair Corrupted MOV Video Files Locally — RepairAnyFile",
    metaDescription:
      "Fix QuickTime .mov recordings with truncated mdat atom sizes and inspect moov index atoms locally in your browser.",
    summary:
      "Inspects QuickTime `ftyp`/`moov`/`mdat` atoms, repairs truncated `mdat` media sizes, and verifies playback locally.",
    symptoms: [
      "QuickTime says \"The document could not be opened. The file isn't compatible\"",
      "Truncated iPhone or Mac screen recording fails to play",
    ],
    repairs: [
      "Validates QuickTime `ftyp` and `moov` container atoms",
      "Recalculates truncated or zeroed `mdat` media atom sizes",
      "Verifies browser video playback locally",
    ],
    cannotFix: [
      "Recordings missing the `moov` atom entirely",
      "ProRes/HEVC codecs not supported by your browser's `<video>` decoder",
    ],
    steps: [
      {
        title: "Scan QuickTime Atoms",
        detail: "Checks `ftyp`, `moov`, and `mdat` atom headers.",
      },
      {
        title: "Repair mdat Length",
        detail: "Updates truncated `mdat` size to match available media bytes.",
      },
      {
        title: "Preview Locally",
        detail: "Plays back compatible MOV streams directly in the browser.",
      },
    ],
    faqs: [
      {
        question: "Why won't a repaired MOV play in Chrome?",
        answer:
          "Some MOV files use ProRes or HEVC codecs that Chrome doesn't decode natively; download the repaired file and open it in QuickTime or VLC.",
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
      "RepairAnyFile restores the 0xFFD8 SOI header, injects missing standard Huffman tables (DHT), escapes stray 0xFF scan bytes, strips broken APPn metadata, and appends 0xFFD9 EOI.",
  },
  {
    slug: "png-crc-error",
    formatSlug: "png",
    headline: "Fix 'PNG CRC Error' or Missing IEND Online Free",
    metaTitle: "Fix PNG CRC32 Checksum Error Locally — RepairAnyFile",
    metaDescription:
      "Repair PNG files failing with CRC32 checksum errors or missing IEND chunks 100% locally in your browser.",
    symptom:
      "Image editors report 'CRC error in chunk IDAT/IHDR' or refuse to open a partially downloaded PNG.",
    howWeFixIt:
      "RepairAnyFile restores the 8-byte PNG signature, recomputes valid CRC32 checksums for every chunk, clamps truncated IDAT lengths, and appends the IEND terminator.",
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
      "RepairAnyFile recalculates the RIFF and `data` subchunk byte sizes directly from the salvaged audio payload and trims unaligned trailing sample bytes.",
  },
  {
    slug: "mp3-skipping-corrupted-frames",
    formatSlug: "mp3",
    headline: "Fix Skipping MP3 or 0:00 Duration VBR Header",
    metaTitle: "Fix Skipping MP3 & Corrupt VBR Header Locally — RepairAnyFile",
    metaDescription:
      "Resynchronize MPEG audio frames and strip broken Xing/Info VBR headers locally in your browser.",
    symptom:
      "Media players show 0:00 duration, fail to seek, or stop playing at a corrupted byte gap inside an MP3.",
    howWeFixIt:
      "RepairAnyFile strips corrupt ID3v2 prefixes and empty Xing/Info VBR frames, then resynchronizes consecutive valid MPEG Layer III frames.",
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
      "Our WASM OOXML carver scans for intact Local File Headers inside the .xlsx ZIP container, resolves bit-3 Data Descriptors, and rebuilds the missing Central Directory and EOCD.",
  },
  {
    slug: "pdf-xref-missing-damaged",
    formatSlug: "pdf",
    headline: "Fix 'Damaged PDF' or Missing xref Table Online Free",
    metaTitle: "Fix Missing PDF xref Table Locally — RepairAnyFile",
    metaDescription:
      "Rebuild missing PDF xref cross-reference tables and %%EOF trailers 100% locally in your browser.",
    symptom:
      "PDF readers report 'There was an error opening this document' or fail on a truncated download missing its xref table or %%EOF trailer.",
    howWeFixIt:
      "RepairAnyFile trims leading garbage before `%PDF-`, scans indirect `obj` byte offsets to rebuild `xref` and `trailer`, and appends `%%EOF`.",
  },
  {
    slug: "docx-word-experienced-error-trying-to-open",
    formatSlug: "docx",
    headline: "Fix 'Word Experienced an Error Trying to Open the File'",
    metaTitle: "Fix Word Experienced an Error Trying to Open DOCX — RepairAnyFile",
    metaDescription:
      "Recover .docx Word documents when Microsoft Word reports an error opening the file or corrupted contents.",
    symptom:
      "Microsoft Word displays 'Word experienced an error trying to open the file' on a truncated or transferred .docx.",
    howWeFixIt:
      "RepairAnyFile carves intact OOXML Local File Headers (`PK\\x03\\x04`), resolves bit-3 Data Descriptors, and rebuilds the Central Directory and EOCD.",
  },
  {
    slug: "zip-end-of-central-directory-not-found",
    formatSlug: "zip",
    headline: "Fix 'End-of-Central-Directory Signature Not Found' ZIP Error",
    metaTitle: "Fix ZIP End of Central Directory Not Found — RepairAnyFile",
    metaDescription:
      "Recover files from truncated ZIP archives failing with 'End-of-central-directory signature not found' locally.",
    symptom:
      "Unzip tools report 'End-of-central-directory signature not found' or 'Unexpected end of archive' on partial downloads.",
    howWeFixIt:
      "RepairAnyFile scans for intact `PK\\x03\\x04` Local File Headers and `PK\\x07\\x08` Data Descriptors, then writes a fresh Central Directory and 22-byte EOCD.",
  },
  {
    slug: "json-unexpected-end-of-json-input",
    formatSlug: "json",
    headline: "Fix 'Unexpected End of JSON Input' or Trailing Commas",
    metaTitle: "Fix Unexpected End of JSON Input Locally — RepairAnyFile",
    metaDescription:
      "Strip trailing commas, remove BOM/NUL bytes, and close truncated JSON braces/brackets locally in your browser.",
    symptom:
      "Parsers throw 'Unexpected end of JSON input' or 'Unexpected token }' on truncated API exports or hand-edited configs.",
    howWeFixIt:
      "RepairAnyFile strips UTF-8 BOM and NUL bytes, removes invalid trailing commas outside strings, and closes unclosed quotes, arrays, and objects.",
  },
  {
    slug: "mp4-moov-atom-not-found",
    formatSlug: "mp4",
    headline: "Fix 'moov Atom Not Found' or Truncated MP4 Video",
    metaTitle: "Fix MP4 moov Atom & Truncated mdat Locally — RepairAnyFile",
    metaDescription:
      "Inspect MP4 atoms, repair truncated mdat media sizes, and diagnose missing moov atoms locally in your browser.",
    symptom:
      "Video players fail with 'moov atom not found' or 'Invalid data found' on an interrupted phone or screen recording.",
    howWeFixIt:
      "RepairAnyFile walks `ftyp`, `moov`, and `mdat` atoms, recalculates truncated `mdat` sizes to match EOF, and verifies playable streams locally.",
  },
];
