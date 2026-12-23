export type FormatCategory = "image" | "audio" | "video" | "document" | "archive";

export interface FormatStep {
  title: string;
  detail: string;
}

export interface FormatErrorMessage {
  /** App, OS, or library that shows the message. */
  source: string;
  message: string;
}

export interface FormatSeoEntry {
  slug: string;
  name: string;
  category: FormatCategory;
  extensions: string[];
  /** Format-specific explanation of how this file type is built and how it usually breaks. */
  intro: string;
  /** Exact error strings users see in apps and operating systems for this format. */
  errorMessages: FormatErrorMessage[];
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

export const FORMAT_SEO_PAGES: FormatSeoEntry[] = [
  {
    slug: "jpeg",
    name: "JPEG / JPG",
    category: "image",
    extensions: [".jpg", ".jpeg"],
    intro:
      "A JPEG is a chain of 0xFF-prefixed marker segments (SOI, DQT, SOF, DHT, SOS, EOI) wrapped around one entropy-coded scan of pixel data. Photos carved off a formatted SD card usually lose the SOI marker or arrive with junk in front of it, and camera-written EXIF blocks are the most common segment to carry a broken length field. The engine repairs that marker skeleton and copies the compressed scan through untouched.",
    errorMessages: [
      { source: "Windows Photo Viewer", message: "Windows Photo Viewer can't open this picture because the file appears to be damaged, corrupted, or is too large." },
      { source: "libjpeg (GIMP, ImageMagick, many Linux apps)", message: "Not a JPEG file: starts with 0x00 0x00" },
      { source: "libjpeg warning", message: "Premature end of JPEG file" },
      { source: "Adobe Photoshop", message: "Could not complete your request because a JPEG marker segment length is too short (the file may be truncated or incomplete)." },
    ],
    headline: "Repair Corrupted JPEG & JPG Photos Online Free",
    metaTitle: "Repair Corrupted JPEG Files Free (No Upload) - RepairAnyFile",
    metaDescription:
      "Online JPEG repair tool (0 uploads). Fix SOI not found in JPEG, recover corrupt JPG headers, Huffman tables & EXIF errors locally via WebAssembly.",
    summary:
      "Online JPEG & JPG recovery tool that restores missing Start-of-Image (SOI) and End-of-Image (EOI) markers, injects standard baseline Huffman tables (DHT) for SD-card recoveries, escapes unescaped 0xFF scan bytes, and strips malformed EXIF segments.",
    symptoms: [
      "\"SOI not found in JPEG\", \"Invalid JPEG marker\", or \"Not a valid JPEG file\" error on open",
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
      "Photos missing the Start-of-Frame (SOF) header, the quantization tables (DQT), or the start-of-scan (SOS) — the engine reports them as unrecoverable instead of guessing",
      "Gray bands, green blocks, or color shifts inside a structurally valid compressed scan",
      "The rows of a truncated photo that were never saved — only the decoded top part can be shown",
      "EXIF details (date, GPS, orientation) held in a malformed APP1 segment, which is stripped",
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
        question: "Why does Windows say my JPEG 'appears to be damaged, corrupted, or is too large'?",
        answer:
          "Windows Photo Viewer gives that message when the file does not start with the 0xFFD8 SOI marker or a segment length points past the end of the file. Both are header problems the engine fixes by rewriting SOI and stopping cleanly at a cut-off segment.",
      },
      {
        question: "What does 'Premature end of JPEG file' mean?",
        answer:
          "The decoder ran out of bytes before it found the 0xFFD9 EOI marker, usually after an interrupted copy. The engine trims any dangling 0xFF byte and appends EOI so strict apps accept the file; the rows that were never saved still render gray.",
      },
      {
        question: "Can it fix SD-card photos that have no Huffman tables?",
        answer:
          "Yes. Frames carved from Motion-JPEG video or by recovery tools often lack a DHT segment. When no DHT exists, the engine inserts the standard baseline Huffman tables from the JPEG specification, which those encoders assume.",
      },
      {
        question: "Why does my repaired JPEG still show gray blocks?",
        answer:
          "Gray or shifted blocks come from damage inside the compressed pixel data itself. The engine repairs markers and tables, not the picture, so those blocks stay. 'Save Clean Copy' exports whatever pixels decode.",
      },
    ],
  },
  {
    slug: "png",
    name: "PNG",
    category: "image",
    extensions: [".png"],
    intro:
      "A PNG is an 8-byte signature followed by length-prefixed chunks — IHDR for size and color type, one or more zlib-compressed IDAT chunks, then IEND — and every chunk carries its own CRC-32. Strict decoders such as libpng stop at the first checksum mismatch, so a single flipped bit or a transfer in text mode makes the whole image unreadable even though the pixels are still there.",
    errorMessages: [
      { source: "libpng (GIMP, ImageMagick, many apps)", message: "IHDR: CRC error" },
      { source: "libpng", message: "PNG file corrupted by ASCII conversion" },
      { source: "libpng", message: "Not a PNG file" },
      { source: "Adobe Photoshop", message: "Could not complete your request because the file-format module cannot parse the file." },
    ],
    headline: "Repair Corrupted PNG Images & CRC Errors Online",
    metaTitle: "Repair Corrupted PNG Files Free (No Upload) - RepairAnyFile",
    metaDescription:
      "Fix PNG CRC errors, corrupted IDAT chunks, Windows Photos unsupported format warnings, and missing IEND trailers locally in your browser—0 uploads.",
    summary:
      "Reconstructs the 8-byte PNG signature (including shifted IHDR headers), recomputes CRC32 checksums for damaged chunks, validates zlib IDAT headers, and appends missing IEND terminators.",
    symptoms: [
      "\"PNG CRC error\", \"Windows Photos unsupported format\", or \"PNG file corrupted by ASCII conversion\"",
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
      "PNGs with no IHDR chunk or no IDAT chunk at all — there is no image description or pixel data to rebuild",
      "A damaged zlib deflate stream inside IDAT (only the 2-byte zlib header of the first IDAT is checked and restored)",
      "Pixel rows lost when a download stopped part-way through the IDAT data",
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
        question: "What does 'PNG file corrupted by ASCII conversion' mean?",
        answer:
          "The PNG signature deliberately contains CR, LF and EOF bytes so that a text-mode transfer (old FTP clients, some scripts) visibly breaks it. The engine rewrites the full 8-byte signature and recomputes chunk CRCs, which is all a text-mode conversion usually damages in small files.",
      },
      {
        question: "Does recomputing CRCs hide real corruption?",
        answer:
          "It makes the file readable again; if a chunk's data really is damaged, the image shows the damage instead of refusing to open. The technical log lists how many chunk CRCs were wrong so you know what changed.",
      },
      {
        question: "Can it fix a PNG whose first bytes were cut off?",
        answer:
          "Yes, if the IHDR chunk is still within the first 32 bytes. The engine realigns to IHDR and writes a correct signature in front of it.",
      },
      {
        question: "Why does my repaired PNG show only the top part?",
        answer:
          "The download stopped inside the IDAT data. The engine clamps the last chunk length and appends IEND so the image opens, but the missing rows were never in the file.",
      },
    ],
  },
  {
    slug: "webp",
    name: "WebP",
    category: "image",
    extensions: [".webp"],
    intro:
      "WebP images live in a RIFF container: a 12-byte 'RIFF <size> WEBP' header followed by chunks such as VP8 (lossy), VP8L (lossless), VP8X (extended), ALPH, ANIM/ANMF, EXIF and XMP. When a download is interrupted, the RIFF size field and the last chunk's length both claim more bytes than exist, and many decoders reject the file outright.",
    errorMessages: [
      { source: "dwebp (libwebp command-line decoder)", message: "Decoding of photo.webp failed. Status: 7(NOT_ENOUGH_DATA)" },
      { source: "dwebp", message: "Decoding of photo.webp failed. Status: 3(BITSTREAM_ERROR)" },
      { source: "Windows Photos", message: "It looks like we don't support this file format." },
      { source: "Web browsers", message: "A broken-image icon in place of the picture" },
    ],
    headline: "Repair Corrupted WebP Images Online Free",
    metaTitle: "Repair Corrupted WebP Files Free (No Upload) - RepairAnyFile",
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
      "Files smaller than 12 bytes, which cannot contain a RIFF/WEBP header",
      "Damaged VP8 or VP8L compressed bitstreams inside an otherwise valid container",
      "Files with no VP8, VP8L, VP8X or ANMF image chunk at all",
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
        question: "What does dwebp 'Status: 7(NOT_ENOUGH_DATA)' mean?",
        answer:
          "The RIFF header or a chunk length promises more bytes than the file holds, typically after a cut-off download. The engine clamps the truncated chunk to the bytes available, adds RIFF padding where required, and recalculates the RIFF size.",
      },
      {
        question: "What happens to a truncated EXIF or XMP chunk?",
        answer:
          "Metadata chunks (EXIF, XMP, ICCP) that are cut off are removed rather than clamped, so the image chunk can still be decoded.",
      },
      {
        question: "Does WebP repair work on very large files?",
        answer:
          "Yes. WebP files over 25 MB are patched in streaming mode: only the first and last 64 KB are read into memory, and the rest of the file is passed through with File.slice().",
      },
      {
        question: "Can I convert a salvaged WebP to PNG?",
        answer:
          "If the repaired WebP shows in the preview, 'Save Clean Copy (Re-encode)' exports the decoded pixels as a new PNG.",
      },
    ],
  },
  {
    slug: "gif",
    name: "GIF",
    category: "image",
    extensions: [".gif"],
    intro:
      "A GIF begins with a 6-byte 'GIF87a' or 'GIF89a' signature and a 7-byte Logical Screen Descriptor, then a series of image and extension blocks, and must end with a single 0x3B trailer byte. Transfers that stop early drop the trailer, and recovery tools sometimes damage the signature, which is enough for strict viewers to refuse the whole animation.",
    errorMessages: [
      { source: "ImageMagick", message: "improper image header `animation.gif'" },
      { source: "Windows Photo Viewer", message: "Windows Photo Viewer can't open this picture because the file appears to be damaged, corrupted, or is too large." },
      { source: "Image editors and viewers", message: "Animation stops on a frame or the GIF refuses to load" },
    ],
    headline: "Repair Corrupted GIF Animations Online Free",
    metaTitle: "Repair Corrupted GIF Files Free (No Upload) - RepairAnyFile",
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
      "Files smaller than 13 bytes, which cannot hold the header plus Logical Screen Descriptor",
      "Corrupted LZW-compressed pixel data inside individual frames",
      "Frames that were never written because the file was cut off",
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
        question: "Does GIF repair keep all animation frames?",
        answer:
          "All frame and extension blocks that are present are copied unchanged. The engine only rewrites the 6-byte signature and appends the 0x3B trailer when it is missing.",
      },
      {
        question: "Why does a GIF smaller than 13 bytes fail?",
        answer:
          "A GIF needs a 6-byte signature plus a 7-byte Logical Screen Descriptor (width, height, color-table flags). Without them there is nothing to repair.",
      },
      {
        question: "My GIF is 200 MB. Will it run out of memory?",
        answer:
          "No. GIFs over 25 MB are patched in streaming mode: the header and the last bytes are checked, and the frames in between are passed through untouched.",
      },
    ],
  },
  {
    slug: "bmp",
    name: "BMP",
    category: "image",
    extensions: [".bmp"],
    intro:
      "A BMP has a 14-byte file header ('BM', total size bfSize, pixel offset) followed by a DIB header such as BITMAPINFOHEADER and an uncompressed pixel array. Because the pixels are stored raw, most 'corrupt BMP' errors are really wrong size fields or a damaged 'BM' signature — the pixel data is usually still intact.",
    errorMessages: [
      { source: "Microsoft Paint", message: "Paint cannot read this file. This is not a valid bitmap file, or its format is not currently supported." },
      { source: "ImageMagick", message: "improper image header `scan.bmp'" },
      { source: "Windows Photos", message: "It looks like we don't support this file format." },
    ],
    headline: "Repair Corrupted BMP Images Online Free",
    metaTitle: "Repair Corrupted BMP Files Free (No Upload) - RepairAnyFile",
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
      "Files smaller than 26 bytes, which are missing the DIB header",
      "Pixel arrays that were overwritten or zeroed",
      "Rows missing from a truncated file — they render black or are not shown",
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
        question: "Why does Paint say my bitmap 'is not a valid bitmap file'?",
        answer:
          "Paint checks the 'BM' signature and the header size fields first. When the signature is damaged or bfSize disagrees with the file length, it refuses the file. The engine restores 'BM' and recalculates bfSize and biSizeImage.",
      },
      {
        question: "Is BMP repair lossless?",
        answer:
          "Yes. BMP pixels are stored uncompressed and are never touched; only the header fields are rewritten.",
      },
      {
        question: "Can I shrink a repaired BMP?",
        answer:
          "Once it previews, 'Save Clean Copy (Re-encode)' exports the same pixels as a much smaller PNG.",
      },
    ],
  },
  {
    slug: "tiff",
    name: "TIFF",
    category: "image",
    extensions: [".tif", ".tiff"],
    intro:
      "A TIFF opens with a byte-order mark ('II' for little-endian, 'MM' for big-endian), the magic number 42, and a pointer to the first Image File Directory (IFD0). Every tag — size, compression, where the strips or tiles live — hangs off that directory, so a damaged header or an IFD pointer past the end of the file makes scanners and photo apps reject the image.",
    errorMessages: [
      { source: "libtiff (GIMP, ImageMagick, many apps)", message: "Not a TIFF or MDI file, bad magic number 0 (0x0)." },
      { source: "libtiff", message: "TIFFFetchDirectory: Sanity check on directory count failed, this is probably not a valid IFD offset" },
      { source: "libtiff", message: "TIFFReadDirectory: Can not read TIFF directory count" },
    ],
    headline: "Repair Corrupted TIFF Images & IFD Headers Free",
    metaTitle: "Repair Corrupted TIFF Files Free (No Upload) - RepairAnyFile",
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
      "Files under 14 bytes or whose IFD0 offset points outside the file",
      "An IFD0 with no valid directory entries",
      "Overwritten or encrypted strip/tile pixel data",
      "Pages after the first when the chain of IFDs is broken (the chain is terminated, not rebuilt)",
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
        question: "What does 'bad magic number' mean for a TIFF?",
        answer:
          "The first four bytes should be 'II*\\0' or 'MM\\0*'. When they are damaged, libtiff stops immediately. The engine restores the byte-order mark and the magic number 42.",
      },
      {
        question: "Does it handle both little-endian and big-endian TIFFs?",
        answer:
          "Yes. Intel ('II') and Motorola ('MM') byte orders are both read and repaired.",
      },
      {
        question: "Why did my multi-page TIFF come back with only one page?",
        answer:
          "If the next-IFD pointer after the first page points past the end of the file, the engine terminates the chain with 0x00000000 so the first page opens. Later pages whose directories are missing cannot be reattached.",
      },
    ],
  },
  {
    slug: "ico",
    name: "ICO",
    category: "image",
    extensions: [".ico"],
    intro:
      "An .ico file is a small directory (ICONDIR) listing one or more icon images — each ICONDIRENTRY gives the size in bytes and the offset of a BMP- or PNG-encoded image. Favicons cut short by a deploy or a broken export often have entry sizes that run past the end of the file, and browsers then silently fall back to a blank tab icon.",
    errorMessages: [
      { source: "Web browsers", message: "The tab shows a generic page icon instead of your favicon" },
      { source: "ImageMagick", message: "improper image header `favicon.ico'" },
      { source: "Windows Explorer", message: "The .ico file shows a blank or generic thumbnail" },
    ],
    headline: "Repair Corrupted Windows ICO Icon Files Free",
    metaTitle: "Repair Corrupted ICO Files Free (No Upload) - RepairAnyFile",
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
      "ICO files where every entry offset points past the end of the file",
      "Damaged pixel data inside an individual BMP or PNG icon image",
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
        question: "Why does my favicon not show in the browser tab?",
        answer:
          "Browsers drop an .ico whose directory is invalid without any error. The engine restores the ICONDIR header (reserved=0, type=1) and clamps each entry's byte size to the data actually present.",
      },
      {
        question: "What if only some icon sizes are damaged?",
        answer:
          "Each entry with a zero or oversized byte count is clamped to the image data actually present. Only when every entry points past the end of the file is the icon reported as unrecoverable.",
      },
      {
        question: "Can I convert a repaired ICO to PNG?",
        answer:
          "Yes. When the icon previews, 'Salvage as PNG' exports it as a PNG file.",
      },
    ],
  },
  {
    slug: "wav",
    name: "WAV",
    category: "audio",
    extensions: [".wav"],
    intro:
      "A WAV file is a RIFF container with a 'fmt ' chunk (sample rate, channels, block alignment) and a 'data' chunk holding raw PCM samples. Recorders write the final RIFF and data sizes only when you press stop, so a crash, a dead battery, or a full card leaves both sizes at zero — the audio is all there, but players think the file is empty.",
    errorMessages: [
      { source: "Windows Media Player", message: "Windows Media Player cannot play the file. The Player might not support the file type or might not support the codec that was used to compress the file." },
      { source: "Audacity", message: "Audacity did not recognize the type of the file 'recording.wav'." },
      { source: "VLC / QuickTime / Finder", message: "The recording shows a duration of 0:00 and plays nothing" },
    ],
    headline: "Repair Truncated WAV Audio Files & Headers Online",
    metaTitle: "Repair Corrupted WAV Files Free (No Upload) - RepairAnyFile",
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
      "RF64 / BW64 WAV files over 4 GB (detected and reported, not rewritten)",
      "WAV files with no 'data' chunk anywhere in the file",
      "Audio that was never flushed to disk before the crash",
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
        question: "Why does my WAV show 0:00 even though the file is hundreds of MB?",
        answer:
          "The recorder never wrote the final data-chunk size, so the header still says 0 bytes. The engine measures the actual audio payload and writes the correct RIFF and data sizes.",
      },
      {
        question: "Why is there a click at the end of the repaired file?",
        answer:
          "A crash can leave half a sample frame at the end. The engine trims those trailing bytes to the block alignment from the 'fmt ' chunk, which removes most end-of-file clicks.",
      },
      {
        question: "Can I repair a 2 GB WAV recording on my phone?",
        answer:
          "Yes. WAV files over 25 MB are patched in streaming mode: only the first and last 64 KB are read, so the audio itself is never loaded into memory.",
      },
      {
        question: "Is the WAV audio re-encoded or resampled?",
        answer:
          "No. PCM samples are copied byte for byte; only the header sizes change.",
      },
    ],
  },
  {
    slug: "mp3",
    name: "MP3",
    category: "audio",
    extensions: [".mp3"],
    intro:
      "An MP3 has no central index: it is an optional ID3v2 tag followed by thousands of self-contained MPEG audio frames, each starting with an 11-bit sync word. Players find their place by scanning for that sync word, so garbage bytes between frames cause skips and clicks, and an empty Xing/Info frame at the start makes players show the wrong duration.",
    errorMessages: [
      { source: "FFmpeg / ffprobe", message: "[mp3 @ 0x...] Header missing" },
      { source: "FFmpeg", message: "Estimating duration from bitrate, this may be inaccurate" },
      { source: "Windows Media Player", message: "Windows Media Player encountered a problem while playing the file." },
      { source: "Music players", message: "Track shows 0:00 or the wrong length, or seeking jumps to the wrong place" },
    ],
    headline: "Repair Corrupted MP3 Audio & Frame Sync Errors",
    metaTitle: "Repair Corrupted MP3 Files Free (No Upload) - RepairAnyFile",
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
      "Files with no valid MPEG audio frame sync headers at all",
      "AAC / M4A or other non-MP3 audio renamed to .mp3",
      "Audio inside frames that were overwritten — those frames are dropped, which shortens the track",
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
        question: "What does FFmpeg 'Header missing' mean for an MP3?",
        answer:
          "FFmpeg found bytes where an MPEG frame header should be. The engine scans for frame sync words, requires two consecutive valid frames before accepting a resync point, and removes the garbage between frames.",
      },
      {
        question: "Why does my MP3 show the wrong duration?",
        answer:
          "VBR files rely on a Xing or Info header frame to report their length. When that frame's counters are zeroed, players guess wrong. The engine removes an empty Xing/Info frame so players compute the duration from the audio frames.",
      },
      {
        question: "Does MP3 repair lower the bitrate or quality?",
        answer:
          "No. Intact MPEG frames are copied byte for byte. The technical log shows how many bytes were removed and the recovered percentage.",
      },
      {
        question: "Does it keep my ID3 tags?",
        answer:
          "A valid ID3v2 tag is preserved. If its size field is corrupt, the 10-byte tag header is stripped so the audio frames can be found.",
      },
    ],
  },
  {
    slug: "xlsx",
    name: "XLSX",
    category: "document",
    extensions: [".xlsx"],
    intro:
      "An .xlsx workbook is a ZIP archive of XML parts — xl/workbook.xml, one XML file per sheet, shared strings, styles — tied together by the ZIP central directory at the end of the file. A download or email attachment that stops early loses that directory first, and Excel then calls the whole workbook 'not valid' even though most sheets are still inside.",
    errorMessages: [
      { source: "Microsoft Excel", message: "Excel cannot open the file 'Budget.xlsx' because the file format or file extension is not valid. Verify that the file has not been corrupted and that the file extension matches the format of the file." },
      { source: "Microsoft Excel", message: "We found a problem with some content in 'Budget.xlsx'. Do you want us to try to recover as much as we can?" },
      { source: "LibreOffice Calc", message: "General Error. General input/output error." },
    ],
    headline: "Repair Corrupted Excel (XLSX) Workbooks Online Free",
    metaTitle: "Repair Corrupted XLSX Files Free (No Upload) - RepairAnyFile",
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
      "Password-protected .xlsx workbooks (they are encrypted containers, not ZIP files)",
      "Sheets whose XML part was overwritten with zeros or lost in the truncated tail",
      "Malformed XML inside a sheet — use Excel's Open and Repair after rebuilding the container",
      "Legacy binary .xls files",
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
        question: "Why does Excel say the file format or extension is not valid?",
        answer:
          "Excel could not read the ZIP container. Usually the central directory at the end of the file is missing or damaged. The engine carves every intact local file entry and writes a new central directory and End-of-Central-Directory record.",
      },
      {
        question: "Excel now asks 'We found a problem with some content'. What next?",
        answer:
          "That means the container opens and Excel's own repair can run. Click Yes; it can usually rebuild a sheet whose XML was cut off.",
      },
      {
        question: "Will formulas and formatting survive?",
        answer:
          "Every XML part that was fully present is copied byte for byte, so formulas, styles and sheets in those parts are unchanged. Parts lost in the truncated tail cannot be restored.",
      },
      {
        question: "Can it open a password-protected workbook?",
        answer:
          "No. Encrypted Office files are stored in a different container and need the password.",
      },
    ],
  },
  {
    slug: "docx",
    name: "DOCX",
    category: "document",
    extensions: [".docx"],
    intro:
      "A .docx document is a ZIP archive whose main text lives in word/document.xml, alongside styles, numbering, images under word/media, and relationship files. Some exporters write entries in streaming mode with bit-3 data descriptors, and when such a file is truncated the sizes Word needs are never written — the text is still inside, but Word cannot find it.",
    errorMessages: [
      { source: "Microsoft Word", message: "Word experienced an error trying to open the file. Try these suggestions." },
      { source: "Microsoft Word", message: "Word found unreadable content in 'Report.docx'. Do you want to recover the contents of this document?" },
      { source: "Microsoft Word", message: "We're sorry. We can't open Report.docx because we found a problem with its contents." },
    ],
    headline: "Repair Corrupted Word (DOCX) Documents Online Free",
    metaTitle: "Repair Corrupted DOCX Files Free (No Upload) - RepairAnyFile",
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
      "Password-protected or IRM/DRM-protected Word documents",
      "Legacy binary .doc files (Word 97–2003)",
      "Text in a word/document.xml part that was cut off — Word's 'recover contents' may still salvage some of it",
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
        question: "What does 'Word found unreadable content' mean after repair?",
        answer:
          "The ZIP container is now valid, but one XML part is incomplete. Click Yes and Word will recover what it can from that part.",
      },
      {
        question: "How are streaming-exported DOCX files handled?",
        answer:
          "When an entry has the bit-3 flag, its CRC and sizes are stored in a data descriptor (PK\\x07\\x08) after the data. The engine reads them from there when the local header has zeros.",
      },
      {
        question: "Are embedded images kept?",
        answer:
          "Images under word/media that were fully stored are copied unchanged and indexed in the rebuilt central directory.",
      },
      {
        question: "Does it work for .doc files?",
        answer:
          "No. Only ZIP-based .docx files are supported.",
      },
    ],
  },
  {
    slug: "pptx",
    name: "PPTX",
    category: "document",
    extensions: [".pptx"],
    intro:
      "A .pptx deck is a ZIP archive with one XML part per slide (ppt/slides/slideN.xml), slide layouts and masters, themes, and every image, audio and video clip under ppt/media. Decks with embedded video are large, so they are the Office files most often cut off by an interrupted upload, sync or USB copy.",
    errorMessages: [
      { source: "Microsoft PowerPoint", message: "PowerPoint found a problem with content in Deck.pptx. PowerPoint can attempt to repair the presentation." },
      { source: "Microsoft PowerPoint", message: "PowerPoint can't read Deck.pptx." },
      { source: "Windows Explorer (renamed to .zip)", message: "Windows cannot open the folder. The Compressed (zipped) Folder is invalid." },
    ],
    headline: "Repair Corrupted PowerPoint (PPTX) Decks Online Free",
    metaTitle: "Repair Corrupted PPTX Files Free (No Upload) - RepairAnyFile",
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
      "Legacy binary .ppt files",
      "Slides or media that sat in the truncated tail of the file",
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
        question: "What does 'PowerPoint found a problem with content' mean?",
        answer:
          "PowerPoint could open the ZIP but one part is damaged or missing. If PowerPoint's own repair fails, rebuilding the container here first often lets it succeed.",
      },
      {
        question: "Can I get the images and videos out of a broken deck?",
        answer:
          "Yes. After repair, rename the .pptx to .zip and open ppt/media to copy every image or clip that was fully stored.",
      },
      {
        question: "Is there a size limit for PPTX repair?",
        answer:
          "The deck is loaded into browser memory: up to 512 MB on desktop and 150 MB on phones.",
      },
    ],
  },
  {
    slug: "pdf",
    name: "PDF",
    category: "document",
    extensions: [".pdf"],
    intro:
      "A PDF is a header (%PDF-1.x), a body of numbered objects, a cross-reference (xref) table listing the byte offset of every object, and a trailer ending in %%EOF. Readers jump straight to the xref via startxref, so a missing xref or %%EOF — typical of interrupted downloads and some generators — breaks the file even when every page object is intact.",
    errorMessages: [
      { source: "Adobe Acrobat / Reader", message: "There was an error opening this document. The file is damaged and could not be repaired." },
      { source: "Google Chrome", message: "Failed to load PDF document." },
      { source: "pdf.js (Firefox)", message: "Invalid or corrupted PDF file." },
      { source: "macOS Preview", message: "It may be damaged or use a file format that Preview doesn’t recognize." },
    ],
    headline: "Repair Corrupted PDF Documents & Rebuild xref Tables",
    metaTitle: "Repair Corrupted PDF Files Free (No Upload) - RepairAnyFile",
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
      "Files with no %PDF- header anywhere",
      "An xref table that exists but has wrong offsets — the engine rebuilds xref only when it is missing entirely",
      "Missing xref on PDFs over 25 MB: large files are patched in streaming mode (leading garbage and %%EOF only)",
      "Pages whose content streams were damaged or never written",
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
        question: "What does 'The file is damaged and could not be repaired' mean?",
        answer:
          "Acrobat could not locate the objects through the xref table and its own reconstruction failed. When the xref is missing, the engine scans every 'N 0 obj' offset, finds the /Catalog, and writes a fresh xref, trailer and startxref.",
      },
      {
        question: "Why was junk before %PDF- a problem?",
        answer:
          "PDFs saved from email gateways or web servers sometimes have bytes prepended. Readers expect the header at the start, so the engine trims everything before %PDF-.",
      },
      {
        question: "My PDF opens but pages are blank. Can it help?",
        answer:
          "Blank pages mean the page content streams are damaged or empty. The engine repairs the structure around them, not the page contents.",
      },
      {
        question: "Does it work on a 300 MB scanned PDF?",
        answer:
          "Yes for header and %%EOF fixes, which stream. Rebuilding a missing xref needs the whole file in memory, so it runs only on PDFs up to 25 MB.",
      },
    ],
  },
  {
    slug: "csv",
    name: "CSV",
    category: "document",
    extensions: [".csv", ".tsv"],
    intro:
      "CSV has no header or checksum — it is plain text where commas separate fields and double quotes wrap fields that contain commas or line breaks. One stray NUL byte, an invalid UTF-8 sequence from a mixed-encoding export, or an unclosed quote is enough to shift every following column or make an import stop entirely.",
    errorMessages: [
      { source: "Python csv module / pandas", message: "_csv.Error: line contains NUL" },
      { source: "Python", message: "UnicodeDecodeError: 'utf-8' codec can't decode byte 0xff in position 0: invalid start byte" },
      { source: "pandas", message: "ParserError: Error tokenizing data. C error: EOF inside string starting at row 412" },
      { source: "PostgreSQL COPY", message: "invalid byte sequence for encoding \"UTF8\": 0x00" },
    ],
    headline: "Repair Malformed CSV & TSV Spreadsheets Online",
    metaTitle: "Repair Corrupted CSV Files Free (No Upload) - RepairAnyFile",
    metaDescription:
      "Clean invalid UTF-8 bytes, strip NUL (0x00) characters, and balance unclosed quotes in corrupted CSV & TSV files locally—no data uploaded.",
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
      "Rows where delimiters are missing, so values have merged into one column",
      "Quotes that are balanced but in the wrong place",
      "Characters that were already replaced by '?' or the � symbol before the file reached you",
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
        question: "How does it fix 'line contains NUL'?",
        answer:
          "It removes every 0x00 byte. NUL bytes usually come from a file saved as UTF-16 or from a disk error, and no CSV parser accepts them.",
      },
      {
        question: "What happens to invalid UTF-8 bytes?",
        answer:
          "Each invalid byte sequence is replaced with the Unicode replacement character (�), so the file becomes valid UTF-8 and the rest of the row survives.",
      },
      {
        question: "Will it break multi-line cells inside quotes?",
        answer:
          "Only if the file has an odd total number of quotes. When the count is even, quoting is left exactly as it is. When it is odd, each line with an odd quote count gets a closing quote — check the preview for long quoted cells.",
      },
      {
        question: "Does it work for TSV?",
        answer:
          "Yes. .tsv files get the same NUL, encoding and quote clean-up.",
      },
    ],
  },
  {
    slug: "zip",
    name: "ZIP",
    category: "archive",
    extensions: [".zip"],
    intro:
      "A ZIP archive stores each file behind its own local header (PK\\x03\\x04) and then lists them all in a central directory with a 22-byte End-of-Central-Directory record at the very end. Because the index is the last thing written, a partial download loses it first — but every local header and its compressed data before the cut are still usable.",
    errorMessages: [
      { source: "Windows Explorer", message: "Windows cannot open the folder. The Compressed (zipped) Folder 'C:\\Users\\you\\Downloads\\photos.zip' is invalid." },
      { source: "7-Zip", message: "Unexpected end of archive" },
      { source: "Info-ZIP unzip (macOS/Linux terminal)", message: "End-of-central-directory signature not found. Either this file is not a zipfile, or it constitutes one disk of a multi-part archive." },
      { source: "macOS Archive Utility", message: "Unable to expand “photos.zip”. (Error 79 - Inappropriate file type or format.)" },
    ],
    headline: "Repair Corrupted ZIP Archives Online Free",
    metaTitle: "Repair Corrupted ZIP Files Free (No Upload) - RepairAnyFile",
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
      "Password-protected / encrypted ZIP entries",
      "Entries whose compressed data was overwritten or cut off part-way",
      "Archives with more than 65,535 entries (Zip64 central directories are not written yet)",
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
        question: "How can it rebuild a ZIP without the central directory?",
        answer:
          "Each file inside a ZIP also has a local header with its name, method, CRC and sizes. The engine scans for every PK\\x03\\x04 header, reads sizes from data descriptors when needed, and writes a new central directory and EOCD record.",
      },
      {
        question: "Is the last file in a truncated ZIP recovered?",
        answer:
          "Its entry is kept with the bytes that exist, but if the compressed data was cut, extracting that one file will fail its CRC check. Every entry before it extracts normally.",
      },
      {
        question: "Why does Windows still refuse a repaired archive?",
        answer:
          "Windows' built-in ZIP support does not handle every compression method or encryption. Try 7-Zip on the repaired file.",
      },
    ],
  },
  {
    slug: "json",
    name: "JSON",
    category: "document",
    extensions: [".json"],
    intro:
      "JSON is strict: every string, object and array must be closed, trailing commas are forbidden, and the text must be valid Unicode. Log exports, API dumps and config files cut off by a crash or a size limit are the most common damage — the data is fine, but the closing brackets never arrived.",
    errorMessages: [
      { source: "JavaScript (Chrome, Node.js)", message: "SyntaxError: Unexpected end of JSON input" },
      { source: "Firefox", message: "SyntaxError: JSON.parse: unexpected end of data at line 1 column 1 of the JSON data" },
      { source: "Python json", message: "json.decoder.JSONDecodeError: Unexpected UTF-8 BOM (decode using utf-8-sig): line 1 column 1 (char 0)" },
      { source: "jq", message: "parse error: Unfinished JSON term at EOF at line 2, column 0" },
    ],
    headline: "Repair Corrupted & Truncated JSON Files Online Free",
    metaTitle: "Repair Corrupted JSON Files Free (No Upload) - RepairAnyFile",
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
      "Keys or values that were cut off — closing brackets make the file parse, but missing data stays missing",
      "Unquoted keys, single-quoted strings, comments or other non-JSON syntax",
      "A value cut off mid-number or mid-keyword (e.g. 'tru') which is left as is",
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
        question: "How does it fix 'Unexpected end of JSON input'?",
        answer:
          "It tracks every open string, object and array and appends the missing closing quote, ] and } in the right order.",
      },
      {
        question: "Will it change commas inside strings?",
        answer:
          "No. String boundaries and escaped quotes are tracked, so only trailing commas outside strings — before } or ] — are removed.",
      },
      {
        question: "Why did Python complain about a BOM?",
        answer:
          "Some Windows editors add a UTF-8 byte-order mark (EF BB BF). Python's json module rejects it; the engine strips it.",
      },
    ],
  },
  {
    slug: "xml",
    name: "XML",
    category: "document",
    extensions: [".xml"],
    intro:
      "XML parsers stop at the first error: an unclosed element, a control character such as 0x08 that XML 1.0 forbids, or invalid UTF-8. Exports from databases, feeds and sitemaps that are cut off by a timeout typically fail with 'premature end of data', even though everything before the cut is well-formed.",
    errorMessages: [
      { source: "libxml2 (PHP, Python lxml, xmllint)", message: "Premature end of data in tag catalog line 2" },
      { source: "libxml2", message: "PCDATA invalid Char value 8" },
      { source: ".NET XmlReader", message: "'\\b', hexadecimal value 0x08, is an invalid character." },
      { source: "Firefox", message: "XML Parsing Error: no element found" },
    ],
    headline: "Repair Corrupted XML Files & Unclosed Tags Online Free",
    metaTitle: "Repair Corrupted XML Files Free (No Upload) - RepairAnyFile",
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
      "Unescaped < or & characters inside text",
      "A tag cut off mid-name or mid-attribute (left in place, so the result may still need a manual edit)",
      "Elements and text that were never written before the cut",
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
        question: "What does 'PCDATA invalid Char value 8' mean?",
        answer:
          "The file contains a control byte (here 0x08, backspace) that XML 1.0 does not allow. The engine strips 0x00–0x08, 0x0B, 0x0C and 0x0E–0x1F.",
      },
      {
        question: "How are unclosed tags closed?",
        answer:
          "The engine keeps a stack of open elements and appends the missing end tags in reverse order, so the document nests correctly.",
      },
      {
        question: "Does it handle namespaced tags?",
        answer:
          "Yes. A prefixed element such as <ns:item> is closed with </ns:item>. Declarations, processing instructions and self-closing tags are not counted as open elements.",
      },
    ],
  },
  {
    slug: "svg",
    name: "SVG",
    category: "image",
    extensions: [".svg"],
    intro:
      "An SVG is an XML document, so the same strict rules apply: an export cut off before </svg>, or a stray control byte from a broken copy-paste, makes browsers show an error page or nothing at all. Because SVG is text, everything written before the cut is still readable.",
    errorMessages: [
      { source: "Firefox", message: "XML Parsing Error: no root element found" },
      { source: "Chrome / Safari", message: "This page contains the following errors: error on line 12 at column 1: Premature end of data in tag svg line 1" },
      { source: "Inkscape", message: "Failed to load the requested file icon.svg" },
    ],
    headline: "Repair Corrupted SVG Vector Graphics Online Free",
    metaTitle: "Repair Corrupted SVG Files Free (No Upload) - RepairAnyFile",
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
      "Path data (the d attribute) cut off mid-number",
      "Embedded raster images whose base64 data was truncated",
      "Shapes that were never written before the cut",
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
        question: "Why does my SVG show 'no root element found'?",
        answer:
          "The root <svg> element is not closed or the file contains invalid characters before it. The engine strips invalid control bytes and closes open <svg>, <g> and other elements.",
      },
      {
        question: "Can I export a repaired SVG as PNG?",
        answer:
          "Yes. When it renders in the preview, 'Save Clean Copy (Re-encode)' saves the rendered image as PNG.",
      },
      {
        question: "Are my gradients and styles kept?",
        answer:
          "Yes. The engine only removes invalid bytes and appends missing end tags; all existing markup is kept.",
      },
    ],
  },
  {
    slug: "mp4",
    name: "MP4",
    category: "video",
    extensions: [".mp4"],
    intro:
      "An MP4 is a tree of 'atoms' (boxes): ftyp identifies the file, mdat holds the raw audio and video samples, and moov is the index that tells a player the codecs, frame sizes, and where every sample sits in mdat. Most cameras and recorders write moov last, so a crashed recording usually has a full mdat and no moov — which is a different problem from a cut-off download that still has its index.",
    errorMessages: [
      { source: "FFmpeg / VLC log", message: "moov atom not found" },
      { source: "FFmpeg", message: "Invalid data found when processing input" },
      { source: "Windows Movies & TV", message: "Can't play. This item was encoded in a format that's not supported. 0xc00d36c4" },
      { source: "VLC media player", message: "Your input can't be opened: VLC is unable to open the MRL. Check the log for details." },
    ],
    headline: "Repair Corrupted MP4 Videos & Truncated Atoms Online",
    metaTitle: "Repair Corrupted MP4 Files Free (No Upload) - RepairAnyFile",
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
      "Recalculates zeroed or oversized `mdat` media atom sizes (preserving trailing `moov` boxes)",
      "Rebuilds a missing `moov` index locally when you attach a matching healthy reference MP4/MOV from the same camera/app and settings",
      "Probes playable video metadata and renders an in-browser video player",
    ],
    cannotFix: [
      "Rebuilding a missing `moov` index without a matching healthy reference video recorded on the same device and settings",
      "Frames beyond the point where the file was cut",
      "Damage inside the encoded video or audio frames",
      "Encrypted / DRM-protected video",
    ],
    steps: [
      {
        title: "Inspect MP4 Atoms",
        detail: "Walks `ftyp`, `moov`, and `mdat` box headers.",
      },
      {
        title: "Fix mdat Size or Rebuild moov",
        detail: "Updates truncated or zeroed `mdat` byte lengths without swallowing a trailing `moov`. If `moov` is missing, attach a healthy reference MP4/MOV to rebuild it locally.",
      },
      {
        title: "Verify Playback",
        detail: "Probes video dimensions/duration and renders a local player.",
      },
    ],
    faqs: [
      {
        question: "Can RepairAnyFile fix 'moov atom not found'?",
        answer:
          "Yes, if you have a matching healthy reference video recorded on the same camera or app with the same settings. After the engine reports a Partial Recovery for the missing moov index, attach that reference clip locally to rebuild moov in WebAssembly. Without a matching reference video, the missing index cannot be invented; untrunc is a desktop alternative with additional codec heuristics.",
      },
      {
        question: "What does the MP4 repair actually change?",
        answer:
          "When the mdat atom has a size of zero or claims more bytes than the file holds, the engine rewrites it to end at a valid trailing moov atom (or EOF if none is present). If moov is missing and you supply a reference MP4/MOV, it copies the sample-table template and re-indexes surviving media data locally.",
      },
      {
        question: "How large an MP4 can I check?",
        answer:
          "MP4 is not a streaming format here, so the whole file is loaded into memory: up to 512 MB on desktop browsers and 150 MB on phones.",
      },
      {
        question: "Why does my repaired video not preview?",
        answer:
          "Preview uses your browser's decoders. HEVC (H.265) is not available in every browser, so a structurally fine file may still not preview. Try VLC after downloading.",
      },
    ],
  },
  {
    slug: "mov",
    name: "MOV",
    category: "video",
    extensions: [".mov"],
    intro:
      "QuickTime MOV is the format that MP4 was based on, and it uses the same atom structure: ftyp (often 'qt  '), moov for the index and mdat for the media. iPhones and Macs record MOV, frequently with HEVC video or, on pro devices, ProRes, so a MOV that 'won't open' can be either a damaged container or simply a codec the player lacks.",
    errorMessages: [
      { source: "QuickTime Player", message: "The document “IMG_0423.MOV” could not be opened. The file isn’t compatible with QuickTime Player." },
      { source: "Adobe Premiere Pro", message: "File import failure: The file has no audio or video streams." },
      { source: "FFmpeg", message: "moov atom not found" },
    ],
    headline: "Repair Corrupted QuickTime (MOV) Videos Online Free",
    metaTitle: "Repair Corrupted MOV Files Free (No Upload) - RepairAnyFile",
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
      "MOV recordings whose moov atom was never written",
      "ProRes or HEVC video that your browser cannot decode in the preview (the file itself may be fine)",
      "Damage inside the encoded frames, or frames past a cut-off",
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
        question: "Why won't my iPhone MOV play on Windows?",
        answer:
          "Many iPhone videos are HEVC (H.265). Windows needs the HEVC Video Extensions to play them, so an intact file can still fail. Check the result card: if the atoms are valid, the issue is the codec, not corruption.",
      },
      {
        question: "What does MOV repair change?",
        answer:
          "It walks the top-level atoms and rewrites a zeroed or overlong mdat size to match the file. When moov is missing it says so plainly and labels the result Partial Recovery.",
      },
      {
        question: "Why won't a repaired MOV preview in Chrome?",
        answer:
          "Chrome does not decode ProRes, and HEVC support varies by device. Download the file and open it in QuickTime Player or VLC.",
      },
    ],
  },
  {
    slug: "sqlite",
    name: "SQLite",
    category: "document",
    extensions: [".db", ".sqlite", ".sqlite3"],
    intro:
      "SQLite databases store their page size, total page count, format version, and freelist pointers in a 100-byte header at offset 0 of Page 1. If a file copy cuts off mid-transfer or a header field is overwritten, SQLite tools reject the entire database with 'database disk image is malformed' even when all table B-tree pages are intact.",
    errorMessages: [
      { source: "SQLite CLI / Python sqlite3", message: "sqlite3.DatabaseError: database disk image is malformed" },
      { source: "SQLite CLI", message: "Error: file is not a database" },
      { source: "DB Browser for SQLite", message: "Invalid file format" },
    ],
    headline: "Repair Corrupted SQLite (.db / .sqlite) Databases Free",
    metaTitle: "Repair Corrupted SQLite Files Free - RepairAnyFile",
    metaDescription:
      "Fix corrupted SQLite 3 database headers, invalid page sizes, mismatched page counts, and broken freelist pointers 100% locally in your browser.",
    summary:
      "Restores the 16-byte `SQLite format 3` magic header, infers valid page sizes, trims unaligned trailing bytes, updates page count, and resets out-of-bounds freelist pointers.",
    symptoms: [
      "\"database disk image is malformed\" or \"file is not a database\" when opening a .db or .sqlite file",
      "Truncated SQLite backup with mismatched header page count",
      "Corrupted freelist trunk pointer prevents DB Browser from opening tables",
    ],
    repairs: [
      "Restores corrupted 16-byte `SQLite format 3\\0` magic header",
      "Infers and repairs invalid page size fields (512–65536 bytes)",
      "Trims unaligned trailing bytes and updates the 32-bit page count",
      "Resets out-of-bounds freelist trunk pointers and invalid text encoding flags",
    ],
    cannotFix: [
      "Files smaller than 100 bytes missing the Page 1 database header",
      "Encrypted SQLCipher databases without the decryption key",
      "Corrupted interior B-tree cell payloads (use `sqlite3 .recover` after header repair)",
    ],
    steps: [
      {
        title: "Validate 100-Byte Header",
        detail: "Checks magic bytes, page size, format version, and text encoding.",
      },
      {
        title: "Align Pages & Freelist",
        detail: "Trims incomplete trailing pages, updates page count, and clears bad freelist pointers.",
      },
      {
        title: "Download Locally",
        detail: "Saves the repaired .db/.sqlite file directly with zero uploads.",
      },
    ],
    faqs: [
      {
        question: "Why does SQLite say 'file is not a database'?",
        answer:
          "SQLite checks the first 16 bytes for `SQLite format 3\\0` and validates the page size at bytes 16–17. Restoring those header fields often lets tools open the file immediately.",
      },
      {
        question: "What if tables are still damaged after header repair?",
        answer:
          "Download the repaired file and run `sqlite3 repaired.db \".recover\" > dump.sql` in your terminal to extract surviving rows from intact B-tree leaf pages.",
      },
      {
        question: "Is my database uploaded anywhere?",
        answer:
          "No. All SQLite header inspection and repair runs 100% locally inside your browser via WebAssembly.",
      },
    ],
  },
  {
    slug: "avi",
    name: "AVI",
    category: "video",
    extensions: [".avi"],
    intro:
      "AVI (Audio Video Interleave) stores video and audio frames inside a RIFF/`AVI ` container followed by an `idx1` frame index at the end of the file. When a recording stops abruptly or a download finishes early, the `RIFF` size, `movi` list size, or `idx1` table becomes wrong or missing—causing VLC to ask whether to rebuild the index or disabling seeking.",
    errorMessages: [
      { source: "VLC Media Player", message: "This AVI file is broken. Seeking will not work correctly. Do you want to try to fix it?" },
      { source: "Windows Media Player", message: "Windows Media Player cannot play the file. The Player might not support the file type or codec." },
      { source: "FFmpeg", message: "Invalid chunk size / non-interleaved AVI missing idx1" },
    ],
    headline: "Repair Corrupted AVI Video Files & Broken idx1 Index Free",
    metaTitle: "Repair Corrupted AVI Files Free (No Upload) - RepairAnyFile",
    metaDescription:
      "Fix corrupted AVI RIFF headers, movi chunk sizes, and missing or truncated idx1 indexes 100% locally in your browser. Zero uploads via WebAssembly.",
    summary:
      "Validates the `RIFF`/`AVI ` header, recalculates `movi` list sizes, scans `##dc`/`##db`/`##wb` media chunks, and rebuilds missing or truncated `idx1` indexes locally.",
    symptoms: [
      "VLC displays 'This AVI file is broken. Seeking will not work correctly' on open",
      "Scrubbing or fast-forwarding freezes playback or jumps back to 0:00",
      "Truncated screen recording or dashcam `.avi` plays with wrong total duration",
    ],
    repairs: [
      "Restores corrupted `RIFF` signature and `AVI ` form type markers",
      "Recalculates mismatched 32-bit `RIFF` and `LIST movi` chunk sizes",
      "Scans `##dc`, `##db`, and `##wb` media chunks respecting word alignment",
      "Rebuilds missing or truncated `idx1` frame index tables",
      "Safely detects and refuses OpenDML (`AVIX` / >2 GB) containers instead of corrupting offsets",
    ],
    cannotFix: [
      "OpenDML multi-RIFF (`AVIX`) AVI files larger than 2 GB (use FFmpeg on desktop)",
      "Missing or overwritten video/audio frame payloads inside `movi`",
      "Legacy proprietary codecs that your media player cannot decode after indexing",
    ],
    steps: [
      {
        title: "Validate RIFF & Guard OpenDML",
        detail: "Checks the `RIFF`/`AVI ` header and refuses `AVIX` / >2 GB files before modifying bytes.",
      },
      {
        title: "Scan `movi` Chunks & Rebuild `idx1`",
        detail: "Walks every `##dc`, `##db`, and `##wb` chunk to compute relative offsets and write a clean `idx1`.",
      },
      {
        title: "Download & Test in VLC",
        detail: "Saves the repaired `.avi` locally—zero bytes ever leave your browser.",
      },
    ],
    faqs: [
      {
        question: "Why does VLC say my AVI file is broken or missing an index?",
        answer:
          "AVI players rely on the `idx1` table at the end of the file to jump between frames. If recording ended suddenly before `idx1` was written, VLC must rebuild or skip seeking.",
      },
      {
        question: "What happens if I drop an OpenDML AVI larger than 2 GB?",
        answer:
          "RepairAnyFile detects `AVIX` chunks and >2 GB sizes and stops safely without modifying your file, preventing broken 32-bit offsets.",
      },
      {
        question: "Can Chrome or Safari preview the repaired AVI inline?",
        answer:
          "Most web browsers do not natively play AVI containers. Download the repaired file and test playback in VLC, mpv, or your desktop video player.",
      },
    ],
  },
  {
    slug: "m4a",
    name: "M4A",
    category: "audio",
    extensions: [".m4a", ".m4b"],
    intro:
      "M4A and M4B audio files use the ISO Base Media File Format (ISOBMFF)—the same `ftyp`/`moov`/`mdat` atom structure as MP4 video—to hold AAC or ALAC recordings from iPhone Voice Memos, Zoom, podcasts, and audiobooks. When a recorder crashes mid-session, `mdat` size fields or `moov` metadata atoms are left incomplete.",
    errorMessages: [
      { source: "Apple Voice Memos / QuickTime", message: "This file isn't compatible with QuickTime Player." },
      { source: "VLC / Windows Media Player", message: "Cannot play M4A audio — invalid or missing moov atom." },
      { source: "FFmpeg", message: "moov atom not found / Error opening input file" },
    ],
    headline: "Repair Corrupted M4A & M4B Audio Files Free",
    metaTitle: "Repair Corrupted M4A Files Free (No Upload) - RepairAnyFile",
    metaDescription:
      "Fix corrupted M4A and M4B audio recordings by repairing ISOBMFF ftyp, mdat, and moov atoms locally in your browser with inline audio playback preview.",
    summary:
      "Reuses ISOBMFF `ftyp`/`mdat`/`moov` atom repair tailored for `M4A ` and `M4B ` brands, with inline `<audio>` preview to confirm playback immediately.",
    symptoms: [
      "iPhone Voice Memo or Zoom `.m4a` recording fails to open or shows 0:00 duration",
      "Audiobook `.m4b` stopped playing after an interrupted transfer or SD card error",
      "Media player reports `moov atom not found` or incompatible audio file",
    ],
    repairs: [
      "Detects `M4A `, `M4B `, and `M4P ` brands inside the ISOBMFF `ftyp` header",
      "Repairs zeroed or mismatched `mdat` box lengths when `moov` is present",
      "Supports reference-file `moov` structure reconstruction when `moov` is missing",
      "Provides inline browser `<audio>` playback preview for AAC/ALAC streams supported by your browser",
    ],
    cannotFix: [
      "DRM-protected iTunes `.m4p` or encrypted audiobook files",
      "Recordings where the raw AAC/ALAC `mdat` audio frames were overwritten with zeros",
      "Missing `moov` atoms without a healthy reference recording from the same device/settings",
    ],
    steps: [
      {
        title: "Parse M4A/M4B Atom Tree",
        detail: "Reads `ftyp`, `mdat`, and `moov` boxes locally in WebAssembly without uploading audio.",
      },
      {
        title: "Repair Container Bounds",
        detail: "Fixes truncated `mdat` sizes and validates metadata box alignment.",
      },
      {
        title: "Preview & Save",
        detail: "Play back the recovered audio right in the browser before downloading.",
      },
    ],
    faqs: [
      {
        question: "Why do M4A and M4B files break like MP4 videos?",
        answer:
          "Because M4A/M4B are audio-only ISOBMFF containers built on the same `ftyp`/`mdat`/`moov` box layout as MP4. An interrupted write leaves `moov` or `mdat` lengths inconsistent.",
      },
      {
        question: "Can I listen to the repaired M4A before downloading?",
        answer:
          "Yes—RepairAnyFile renders an inline HTML5 `<audio>` player for M4A files so you can verify audio playback immediately.",
      },
      {
        question: "Does this remove DRM from purchased M4B/M4P files?",
        answer:
          "No. RepairAnyFile only fixes container corruption and cannot decrypt FairPlay or other DRM-protected audio.",
      },
    ],
  },
  {
    slug: "epub",
    name: "EPUB",
    category: "document",
    extensions: [".epub"],
    intro:
      "An EPUB eBook is a specialized ZIP archive with strict container rules: the very first entry must be an uncompressed `mimetype` file containing `application/epub+zip`, and `META-INF/container.xml` must point to the book's OPF package document. Even a small download cutoff breaks the ZIP End of Central Directory (EOCD) or violates the `mimetype` rule.",
    errorMessages: [
      { source: "Calibre", message: "Error: Failed to open book — zipfile.BadZipFile: File is not a zip file" },
      { source: "Apple Books / Kobo", message: "This book can't be opened. It may be damaged or in an unrecognized format." },
      { source: "EPUBCheck", message: "PKG-006: Mimetype file entry is missing or not the first file in the archive." },
    ],
    headline: "Repair Corrupted EPUB eBook Files Free",
    metaTitle: "Repair Corrupted EPUB Files Free (No Upload) - RepairAnyFile",
    metaDescription:
      "Fix corrupted EPUB eBooks locally by rebuilding ZIP EOCD directories and verifying uncompressed mimetype and META-INF/container.xml entries.",
    summary:
      "Rebuilds damaged ZIP Central Directories and EOCD records inside `.epub` archives, checks that `mimetype` is first and uncompressed (`application/epub+zip`), and verifies `META-INF/container.xml`.",
    symptoms: [
      "Calibre or Apple Books reports that the `.epub` is not a valid ZIP file",
      "Incomplete eBook download fails with missing End of Central Directory",
      "EPUBCheck rejects the archive because `mimetype` is compressed or missing `META-INF/container.xml`",
    ],
    repairs: [
      "Carves intact local ZIP entries (`PK\\x03\\x04`) and rebuilds the Central Directory and EOCD",
      "Verifies the first entry is named `mimetype`, stored uncompressed (method 0), and equals `application/epub+zip`",
      "Checks for the required `META-INF/container.xml` manifest entry",
      "Flags extra-field padding violations on the `mimetype` header",
    ],
    cannotFix: [
      "DRM-locked `.epub` files (Adobe ADEPT / Kindle KFX) without authorized keys",
      "Broken internal XHTML chapter markup or missing OPF/NCX files inside an otherwise valid ZIP",
      "Archives where the local deflate payloads were truncated mid-stream",
    ],
    steps: [
      {
        title: "Rebuild EPUB ZIP Directory",
        detail: "Scans local headers and reconstructs a valid Central Directory and EOCD record.",
      },
      {
        title: "Check EPUB Spec Rules",
        detail: "Confirms uncompressed `mimetype` is entry #1 with zero extra padding and checks `META-INF/container.xml`.",
      },
      {
        title: "Download Locally",
        detail: "Saves the repaired `.epub` directly in your browser for Calibre, Apple Books, or Kobo.",
      },
    ],
    faqs: [
      {
        question: "Why does my EPUB fail to open even though it unzips?",
        answer:
          "The EPUB spec requires `mimetype` (`application/epub+zip`) to be the very first entry, stored uncompressed with no extra header bytes, plus a valid `META-INF/container.xml`. Re-zipping manually often breaks those rules.",
      },
      {
        question: "Can RepairAnyFile remove Adobe DRM from an eBook?",
        answer:
          "No. It only repairs container/ZIP structure and checks EPUB compliance—encrypted DRM content is never altered.",
      },
      {
        question: "Are my eBooks uploaded to a server?",
        answer:
          "No. All EPUB parsing and ZIP directory rebuilding runs 100% client-side in WebAssembly.",
      },
    ],
  },
  {
    slug: "heic",
    name: "HEIC",
    category: "image",
    extensions: [".heic", ".heif"],
    intro:
      "HEIC/HEIF photos from iPhones, iPads, and modern cameras use the ISO Base Media File Format (ISOBMFF) with `ftyp` brands like `heic`, `heix`, `mif1`, or `msf1`—storing image tiles and item locations inside `meta`, `hdlr`, `pitm`, `iinf`, `iloc`, `idat`, and `mdat` boxes. They are NOT MP4 videos and must never be processed with `moov` atom repair.",
    errorMessages: [
      { source: "Windows Photos", message: "It looks like we don't support this file format / This HEIC file appears to be damaged." },
      { source: "macOS Preview / Photos", message: "The file couldn't be opened because it isn't in the correct format." },
      { source: "ImageMagick / libheif", message: "Invalid iloc offset or truncated ISOBMFF meta box" },
    ],
    headline: "Repair Corrupted HEIC & HEIF Photo Containers Free",
    metaTitle: "Repair Corrupted HEIC Files Free (No Upload) - RepairAnyFile",
    metaDescription:
      "Repair corrupted HEIC and HEIF ISOBMFF containers (ftyp, meta, iloc, mdat) locally in your browser without treating them as MP4 video. Zero uploads.",
    summary:
      "Parses `ftyp`/`meta`/`hdlr`/`pitm`/`iinf`/`iloc`/`idat`/`mdat` boxes dedicated to HEIC images, fixes bad box sizes, clamps out-of-bounds `iloc` offsets, and strips trailing garbage bytes.",
    symptoms: [
      "iPhone HEIC photo refuses to open in Windows Photos or macOS Preview",
      "Cloud sync or AirDrop transfer left trailing garbage bytes after `mdat`",
      "HEIC decoder rejects file due to out-of-bounds `iloc` extent offsets or bad box sizes",
    ],
    repairs: [
      "Dedicated HEIC/HEIF brand detection (`heic`, `heix`, `mif1`, `msf1`) separate from MP4/MOV",
      "Validates and repairs top-level and `meta` child box lengths (`ftyp`, `meta`, `hdlr`, `pitm`, `iinf`, `iloc`, `idat`, `mdat`)",
      "Clamps out-of-bounds `iloc` extent offsets and lengths back inside container bounds",
      "Strips trailing garbage bytes appended after the final valid ISOBMFF box",
    ],
    cannotFix: [
      "Missing HEVC/H.265 compressed image tile bitstreams inside `mdat`",
      "Chrome/Firefox inline pixel preview (browsers lack native HEIC `<img>` decoding—download to verify)",
      "Zeroed-out or encrypted image files without an `ftyp` header",
    ],
    steps: [
      {
        title: "Parse HEIC Box Hierarchy",
        detail: "Reads `ftyp` and `meta` child boxes directly in WebAssembly without invoking MP4 `moov` logic.",
      },
      {
        title: "Clamp `iloc` & Strip Garbage",
        detail: "Fixes invalid box lengths, clamps out-of-range `iloc` extents, and trims trailing bytes.",
      },
      {
        title: "Verify in Apple Photos / Windows",
        detail: "Download the verified container and open it in Apple Photos, Preview, or the Windows HEIF extension.",
      },
    ],
    faqs: [
      {
        question: "Why doesn't Chrome or Firefox show a preview image for HEIC?",
        answer:
          "Chrome and Firefox do not natively decode HEIC inside `<img>` tags due to licensing. RepairAnyFile verifies the container structure in WebAssembly so you can download and open it in Apple Photos or with the Windows HEIF Image Extension.",
      },
      {
        question: "Why shouldn't HEIC files be repaired with an MP4 tool?",
        answer:
          "Both use ISOBMFF boxes, but MP4 relies on a `moov` video index while HEIC stores image metadata in `meta`/`iloc`/`iinf`. Running MP4 `moov` logic on an HEIC photo can corrupt or reject a valid image.",
      },
      {
        question: "Are my iPhone photos uploaded to any server?",
        answer:
          "No. Every HEIC box check and `iloc` repair runs 100% locally inside your browser with zero bytes uploaded.",
      },
    ],
  },
  {
    slug: "psd",
    name: "PSD",
    category: "image",
    extensions: [".psd", ".psb"],
    intro:
      "Adobe Photoshop PSD and PSB (Large Document Format) files open with a fixed 26-byte `8BPS` header declaring version, channels, dimensions, bit depth, and color mode—followed by three length-prefixed sections (Color Mode Data, Image Resources, and Layer & Mask Information) before the raw Image Data. If any section length overflows or reserved header bytes are corrupted, Photoshop refuses to load the document even when your layers remain intact.",
    errorMessages: [
      { source: "Adobe Photoshop", message: "Could not complete your request because the file is not compatible with this version of Photoshop." },
      { source: "Adobe Photoshop", message: "Could not complete your request because of a disk error / unexpected end-of-file." },
      { source: "GIMP / Photopea", message: "Error loading PSD file: Invalid header or section length." },
    ],
    headline: "Repair Corrupted Photoshop PSD & PSB Files Free",
    metaTitle: "Repair Corrupted PSD Files Free (No Upload) - RepairAnyFile",
    metaDescription:
      "Fix corrupted Adobe Photoshop PSD and PSB files by repairing 8BPS headers, reserved bytes, and overflowing section lengths locally in your browser.",
    summary:
      "Validates the 26-byte `8BPS` header (version, reserved zeros, geometry, depth, color mode) and clamps overflowing Color Mode, Image Resources, and Layer & Mask section lengths.",
    symptoms: [
      "Photoshop says the PSD is 'not compatible with this version of Photoshop'",
      "Interrupted save left an overflowing Layer & Mask Information section length",
      "Non-zero reserved bytes in offsets 6–11 cause Photopea or GIMP to reject the file",
    ],
    repairs: [
      "Restores corrupted `8BPS` signature and invalid PSD/PSB version fields",
      "Zeroes corrupted reserved bytes at header offsets 6–11",
      "Clamps overflowing Color Mode Data, Image Resources, and Layer & Mask section lengths",
      "Reports exact geometry, channel count, and bit depth transparently",
    ],
    cannotFix: [
      "Severely truncated PSDs missing the 26-byte `8BPS` header or valid width/height/channels",
      "Zeroed-out compressed layer pixel channels inside the trailing Image Data block",
      "Inline browser `<img>` previews (download to verify in Photoshop, Photopea, or GIMP)",
    ],
    steps: [
      {
        title: "Validate 8BPS Header",
        detail: "Checks signature, version (1=PSD, 2=PSB), reserved zeros, channels, dimensions, and bit depth.",
      },
      {
        title: "Clamp Section Lengths",
        detail: "Walks Color Mode Data, Image Resources, and Layer & Mask Info to fix overflowing lengths.",
      },
      {
        title: "Download & Open in Photoshop",
        detail: "Saves the repaired PSD/PSB locally—zero bytes ever leave your browser.",
      },
    ],
    faqs: [
      {
        question: "Why does Photoshop claim my PSD is 'not compatible'?",
        answer:
          "That message is commonly triggered by corrupted reserved bytes (offsets 6–11), a flipped version flag, or a section length pointing past EOF—not necessarily an actual version mismatch.",
      },
      {
        question: "Does this support large PSB files too?",
        answer:
          "Yes—the parser recognizes version 2 (`PSB`) headers, 300,000 px max dimensions, and 64-bit Layer & Mask section lengths, within browser memory limits.",
      },
      {
        question: "Are my layered design files uploaded anywhere?",
        answer:
          "No. Every PSD/PSB header check and section clamp runs 100% locally in your browser via WebAssembly.",
      },
    ],
  },
  {
    slug: "dng",
    name: "DNG",
    category: "image",
    extensions: [".dng"],
    intro:
      "Adobe Digital Negative (DNG) is an open RAW photography format built directly on the TIFF/EP container specification (`II*\\0` little-endian or `MM\\0*` big-endian). If a camera card transfer glitches or header magic version `42` / IFD0 pointer breaks, Lightroom, Camera Raw, and Darktable fail to import the photo even though the sensor data remains intact.",
    errorMessages: [
      { source: "Adobe Lightroom / Camera Raw", message: "The file appears to be unsupported or damaged." },
      { source: "macOS Preview / Photos", message: "The file could not be opened because it isn't in the correct format." },
      { source: "ExifTool / LibRaw", message: "Bad TIFF header or out-of-bounds IFD0 pointer." },
    ],
    headline: "Repair Corrupted Adobe DNG RAW Photo Containers Free",
    metaTitle: "Repair Corrupted DNG Files Free (No Upload) - RepairAnyFile",
    metaDescription:
      "Fix corrupted Adobe DNG RAW files by repairing TIFF/EP magic headers, version 42 flags, and out-of-bounds IFD0 pointers locally in your browser.",
    summary:
      "Reuses our TIFF/EP binary container repair engine to restore `II*\\0`/`MM\\0*` magic headers, fix version `42`, and terminate out-of-bounds IFD0 directory pointers on `.dng` files.",
    symptoms: [
      "Lightroom reports 'The file appears to be unsupported or damaged' on a `.dng` import",
      "Photo recovered from an SD card has a broken TIFF byte-order or version `42` header",
      "Out-of-bounds next-IFD pointer prevents Darktable or ExifTool from reading tags",
    ],
    repairs: [
      "Restores corrupted TIFF/EP byte-order signatures and magic version `42`",
      "Validates and terminates out-of-bounds IFD0 and next-IFD directory pointers",
      "Reports clear container-level verification status without altering RAW sensor pixels",
    ],
    cannotFix: [
      "Proprietary non-DNG RAW formats (`.cr3`, `.nef`, `.arw`)",
      "Overwritten or zeroed-out Bayer/linear sensor data inside image strips/tiles",
      "Inline browser `<img>` previews (download to verify in Lightroom, Camera Raw, or Darktable)",
    ],
    steps: [
      {
        title: "Validate TIFF/EP Header",
        detail: "Checks byte order (`II`/`MM`), magic version `42`, and initial IFD0 offset.",
      },
      {
        title: "Fix IFD Pointers",
        detail: "Repairs or safely terminates out-of-bounds directory pointers while preserving sensor bytes.",
      },
      {
        title: "Verify in Lightroom or Darktable",
        detail: "Download your repaired `.dng` and open it locally in your RAW editor.",
      },
    ],
    faqs: [
      {
        question: "Why can a TIFF repair engine fix DNG RAW files?",
        answer:
          "Because Adobe's DNG specification is built directly on top of TIFF/EP. Header magic, byte order, and IFD directory chaining follow the same binary layout.",
      },
      {
        question: "Does this modify my RAW sensor image quality?",
        answer:
          "No. RepairAnyFile only touches container header and IFD pointer bytes—it never re-encodes or degrades RAW pixel data.",
      },
      {
        question: "Can Chrome or Firefox preview DNG files inline?",
        answer:
          "No—browsers do not natively decode RAW DNG images in `<img>` tags. Download the verified file to open in Lightroom, Camera Raw, or Darktable.",
      },
    ],
  },
  {
    slug: "ai",
    name: "AI",
    category: "document",
    extensions: [".ai"],
    intro:
      "Modern Adobe Illustrator (`.ai` CS and newer) files are PDF-compatible containers under the hood—starting with `%PDF-`, storing vector objects, and ending with a cross-reference (`xref`) table and `%%EOF` marker. When a save crashes or a transfer appends garbage bytes, Illustrator can refuse to open the artwork even when the vector streams are intact.",
    errorMessages: [
      { source: "Adobe Illustrator", message: "Can't open the illustration. The file format is invalid or damaged." },
      { source: "Adobe Illustrator", message: "An unknown error has occurred while opening this file." },
      { source: "Acrobat / PDF viewers", message: "There was an error opening this document. The file is damaged and could not be repaired." },
    ],
    headline: "Repair Corrupted Adobe Illustrator (.ai) Files Free",
    metaTitle: "Repair Corrupted AI Files Free (No Upload) - RepairAnyFile",
    metaDescription:
      "Fix corrupted PDF-compatible Adobe Illustrator (.ai) files by stripping leading garbage, restoring %%EOF, and rebuilding xref tables locally.",
    summary:
      "Reuses our PDF container repair engine on modern `.ai` (CS+) files to trim leading garbage before `%PDF-`, restore missing `%%EOF` markers, and rebuild shifted `xref` tables.",
    symptoms: [
      "Illustrator displays 'Can't open the illustration' on a modern `.ai` file",
      "Leading junk bytes before `%PDF-` stop PDF readers and Illustrator from recognizing the file",
      "Truncated download is missing the trailing `%%EOF` or has a shifted `xref` table",
    ],
    repairs: [
      "Strips leading garbage bytes before the `%PDF-` container header",
      "Rebuilds missing or offset-shifted PDF cross-reference (`xref`) tables",
      "Restores missing trailing `%%EOF` end-of-file markers",
      "Processes vector artwork 100% locally in WebAssembly with zero uploads",
    ],
    cannotFix: [
      "Legacy pre-CS PostScript-only `.ai` files that are not PDF-compatible containers",
      "Illustrator files saved with 'Create PDF Compatible File' turned OFF",
      "Missing or zeroed-out compressed Illustrator Private Data streams",
    ],
    steps: [
      {
        title: "Verify PDF-Compatible Header",
        detail: "Locates the `%PDF-` header inside the `.ai` container and strips leading junk bytes.",
      },
      {
        title: "Rebuild xref & %%EOF",
        detail: "Scans indirect objects to reconstruct shifted `xref` offsets and restores the `%%EOF` trailer.",
      },
      {
        title: "Open in Illustrator",
        detail: "Download the repaired `.ai` file and verify layers/paths in Adobe Illustrator or a PDF viewer.",
      },
    ],
    faqs: [
      {
        question: "Why does a PDF repair tool work on Adobe Illustrator (.ai) files?",
        answer:
          "Since Illustrator CS, `.ai` files default to saving a full PDF-compatible wrapper around the vector artwork. Repairing the `%PDF-` header, `xref` table, and `%%EOF` marker restores readability for both Illustrator and PDF viewers.",
      },
      {
        question: "What about older .ai files saved without PDF compatibility?",
        answer:
          "Legacy PostScript-only `.ai` files do not use `%PDF-` or `xref` tables and cannot be rebuilt with this engine.",
      },
      {
        question: "Are my client vector files uploaded to any server?",
        answer:
          "No. RepairAnyFile runs completely inside your browser via WebAssembly—zero bytes leave your device.",
      },
    ],
  },
];
