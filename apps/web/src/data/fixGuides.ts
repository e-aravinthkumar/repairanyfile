import type { FormatStep } from "./formats";

/**
 * Long-form error guides served at /fix/[slug].
 *
 * Content rule: describe only what the Rust/WASM engine in crates/ actually
 * does. When the engine cannot fix something, say so plainly and point to
 * what can. Keep this file free of runtime imports so `node --test` can load
 * it directly (type-only imports are erased).
 */

export interface FixGuideFaq {
  question: string;
  answer: string;
}

export interface FixIssueSeoEntry {
  slug: string;
  /** Primary format tool for this error (/repair/[formatSlug]). */
  formatSlug: string;
  /** Other format tools this guide is relevant to (linked from those /repair pages). */
  alsoAppliesTo?: string[];
  headline: string;
  metaTitle: string;
  metaDescription: string;
  symptom: string;
  /** One-paragraph explanation of what the error actually means. */
  intro: string;
  /** Short summary of what the engine changes. */
  howWeFixIt: string;
  causes: string[];
  /** Step-by-step fix using the tool (also emitted as HowTo JSON-LD). */
  steps: FormatStep[];
  cannotRecover: string[];
  faqs: FixGuideFaq[];
  /** Slugs of related error guides, most relevant first. */
  relatedGuides: string[];
}

const PRIVACY_FAQ = (what: string): FixGuideFaq => ({
  question: `Is my ${what} uploaded anywhere?`,
  answer:
    "No. The repair engine is Rust compiled to WebAssembly and runs in a Web Worker inside your browser tab. The file is read from your disk into memory, repaired, and offered back as a download. No bytes are sent to a server — you can confirm it in your browser's DevTools Network tab while a repair runs.",
});

export const FIX_ISSUE_PAGES: FixIssueSeoEntry[] = [
  {
    slug: "jpeg-invalid-marker",
    formatSlug: "jpeg",
    headline: "Fix 'Invalid JPEG Marker' Error Online Free",
    metaTitle: "Fix \"Invalid JPEG Marker\" & \"SOI Not Found in JPEG\" - RepairAnyFile",
    metaDescription:
      "Fix \"Invalid JPEG marker\" and \"SOI not found in JPEG\" errors free in your browser. Restores missing FF D8 headers & markers—0 bytes uploaded.",
    symptom:
      "Image viewers report 'Invalid JPEG marker', 'Starts with 0x...', or refuse to render photos recovered from an SD card.",
    intro:
      "A JPEG file is a chain of segments, each introduced by a two-byte marker that starts with 0xFF: SOI (start of image), quantization tables (DQT), the frame header with the image size (SOF), Huffman tables (DHT), the start of scan (SOS) followed by compressed pixel data, and finally EOI (end of image). 'Invalid JPEG marker' means the decoder hit a byte where it expected one of those markers — usually because the file no longer starts with 0xFFD8, a segment's length field points into garbage, or the compressed data contains a 0xFF byte that was never escaped.",
    howWeFixIt:
      "RepairAnyFile restores the 0xFFD8 SOI header, injects standard baseline Huffman tables (DHT) when they are missing, escapes stray 0xFF scan bytes, strips malformed APPn/EXIF metadata, trims bytes after the end marker, and appends 0xFFD9 EOI when the file was cut short.",
    causes: [
      "The photo was recovered by a carving tool from a formatted or failing SD card, so the first bytes (including the SOI marker) are missing or preceded by junk.",
      "A copy, download, or card read was interrupted, cutting off the end of the compressed data and the EOI marker.",
      "A camera, phone, or editing app wrote an EXIF (APP1) or other APPn metadata segment with a broken length or a damaged TIFF header inside it.",
      "The image is a frame extracted from Motion-JPEG video, which omits Huffman tables and relies on the decoder to supply the standard ones.",
      "Bit errors in storage turned ordinary scan bytes into 0xFF values that decoders read as bogus markers.",
    ],
    steps: [
      {
        title: "Open the JPEG repair tool",
        detail:
          "Drop the .jpg or .jpeg file onto the box above, or press Choose Files. You can add several photos at once; they are processed one after another in a local Web Worker.",
      },
      {
        title: "Let the engine rebuild the marker structure",
        detail:
          "The engine skips leading junk up to the first marker and writes a fresh SOI, walks every segment, stops cleanly at a segment cut off by the end of the file, and strips EXIF/APPn blocks whose structure is broken.",
      },
      {
        title: "Fix the compressed scan",
        detail:
          "If no DHT segment exists it inserts the standard baseline Huffman tables. Inside the scan it adds the required 0x00 stuffing after stray 0xFF bytes, trims a dangling 0xFF at a truncated end, removes trailing bytes after EOI, and appends EOI if it is missing.",
      },
      {
        title: "Check the browser decode result",
        detail:
          "Your browser then tries to decode the repaired file. The result card shows whether it failed before and opens now, with the pixel dimensions, plus a preview and a technical log of every change.",
      },
      {
        title: "Download the repaired photo",
        detail:
          "Download the repaired_ copy. If the picture renders but your editor still complains, use Save Clean Copy (Re-encode) to export the visible pixels as a brand-new image file.",
      },
    ],
    cannotRecover: [
      "Photos missing the frame header (SOF) or the quantization tables (DQT). Without them the image size and the scale of every pixel block are unknown, and the engine reports the file as unrecoverable instead of guessing.",
      "Gray, green, or color-shifted bands inside a structurally valid file. That damage is in the compressed pixel data itself; the engine fixes the container, not the picture.",
      "The missing part of a truncated photo. A repaired truncated file opens, but only the rows that were actually saved can be shown.",
      "EXIF details (capture date, GPS, camera orientation) from a metadata segment that was malformed — that segment is removed, so a photo may appear rotated until you rotate it back.",
    ],
    faqs: [
      {
        question: "Does repairing a JPEG reduce its quality?",
        answer:
          "No. The compressed pixel data is copied byte for byte; the engine only rewrites markers, tables, and metadata around it. Quality changes only if you choose Save Clean Copy, which re-encodes the decoded pixels into a new file.",
      },
      {
        question: "Why is the bottom of my repaired photo gray?",
        answer:
          "The file was cut off or damaged partway through the scan data. Decoders draw the rows they can decode and fill the rest with gray. Those rows are not in the file, so no tool can bring them back without another copy of the photo.",
      },
      {
        question: "My photo lost its date or rotated after repair. Why?",
        answer:
          "Its EXIF segment was malformed and was stripped so the image could open. The pixels are intact; only the metadata, including the orientation flag, is gone.",
      },
      PRIVACY_FAQ("photo"),
    ],
    relatedGuides: ["png-crc-error", "mp4-moov-atom-not-found", "zip-end-of-central-directory-not-found"],
  },
  {
    slug: "png-crc-error",
    formatSlug: "png",
    headline: "Fix 'PNG CRC Error' or Missing IEND Online Free",
    metaTitle: "Fix PNG \"CRC Error\" & Missing IEND Chunk - RepairAnyFile",
    metaDescription:
      "Repair PNG files failing with CRC32 checksum errors or missing IEND chunks 100% locally in your browser. Causes, step-by-step fix, and honest limits.",
    symptom:
      "Image editors report 'CRC error in chunk IDAT/IHDR' or refuse to open a partially downloaded PNG.",
    intro:
      "A PNG starts with an 8-byte signature and is then a list of chunks — IHDR (size and color type), one or more IDAT chunks (zlib-compressed pixels), optional metadata, and an IEND terminator. Every chunk ends with a CRC-32 checksum over its type and data. Strict decoders such as libpng stop with 'CRC error' as soon as a stored checksum does not match the chunk, and many tools reject files that end without IEND.",
    howWeFixIt:
      "RepairAnyFile restores the 8-byte PNG signature, recomputes valid CRC32 checksums for every chunk, clamps truncated chunk lengths, repairs a broken zlib header on the first IDAT, trims bytes after IEND, and appends IEND when it is missing.",
    causes: [
      "A partial download or interrupted copy cut the file inside an IDAT chunk, so the last checksum and IEND never arrived.",
      "The file was transferred in text/ASCII mode (old FTP clients, some scripts), which rewrites line-ending bytes — the PNG signature contains exactly such bytes to detect this.",
      "A storage or memory error flipped bits inside a chunk, so its contents no longer match the stored checksum.",
      "A tool edited chunk data (for example metadata) without updating the checksum.",
      "Leading bytes were lost or junk was prepended, shifting the signature.",
    ],
    steps: [
      {
        title: "Open the PNG repair tool",
        detail:
          "Drop the .png file onto the box above or press Choose Files. Processing happens in your browser; nothing is uploaded.",
      },
      {
        title: "Signature and chunk walk",
        detail:
          "The engine writes a correct 8-byte signature (finding IHDR in the first bytes if the signature was shifted) and then reads chunk by chunk, clamping any chunk whose declared length runs past the end of the file.",
      },
      {
        title: "Checksums, zlib header, and terminator",
        detail:
          "Every chunk is written back with a freshly computed CRC-32. If the first IDAT has an invalid zlib header it is replaced with the standard 0x78 0x9C. Bytes after IEND are trimmed, and IEND is appended if it was missing.",
      },
      {
        title: "Verify the decode",
        detail:
          "Your browser decodes the result and the card shows whether it opens, with its dimensions, plus a preview and the technical log listing how many checksums were wrong.",
      },
      {
        title: "Download or re-encode",
        detail:
          "Download the repaired PNG. If an editor still rejects it, Save Clean Copy (Re-encode) exports the pixels the browser could decode as a fresh, spec-compliant PNG.",
      },
    ],
    cannotRecover: [
      "Damaged pixel data. A correct checksum only makes the chunk consistent again; if bits inside IDAT were flipped, the zlib stream may still fail partway and the image may be cut off or glitched from that row down.",
      "A missing IHDR chunk. Without it the width, height, and color type are unknown, so the file is reported as unrecoverable.",
      "Anything after a chunk header that is itself garbled (a non-letter chunk type). The engine stops there, keeps what came before, and closes the file with IEND.",
      "Line-ending damage spread throughout the file by a text-mode transfer. The signature is fixed, but the bytes inside the pixel data are not converted back.",
    ],
    faqs: [
      {
        question: "What does 'CRC error in chunk IDAT' actually mean?",
        answer:
          "The checksum stored after an IDAT chunk does not match the bytes in that chunk. Either the data or the checksum changed after the file was written. Many viewers ignore it; strict tools refuse to continue.",
      },
      {
        question: "Will the repair change how my image looks?",
        answer:
          "No re-encoding happens. The engine rewrites the signature, chunk lengths, checksums, and terminator around your original data. Pixels that were already damaged stay damaged; undamaged pixels are untouched.",
      },
      {
        question: "Why is only the top of my PNG visible?",
        answer:
          "The pixel data was truncated or corrupted partway through. PNG rows are decoded in order, so everything after the damaged point cannot be shown.",
      },
      PRIVACY_FAQ("image"),
    ],
    relatedGuides: ["jpeg-invalid-marker", "zip-end-of-central-directory-not-found"],
  },
  {
    slug: "wav-file-no-sound-header-corrupted",
    formatSlug: "wav",
    headline: "Fix WAV File With No Sound or Corrupted Header",
    metaTitle: "Fix WAV File With No Sound or 0:00 Duration - RepairAnyFile",
    metaDescription:
      "Repair WAV audio files that fail to play or show 0:00 duration after a recording crash — 100% private in your browser. Causes, fix steps, and limits.",
    symptom:
      "Audio players show 0:00 duration or refuse to open a large WAV file created before a recorder crash.",
    intro:
      "A WAV file is a RIFF container: a 12-byte 'RIFF … WAVE' header with the total size, a 'fmt ' chunk describing sample rate, channels, and bit depth, and a 'data' chunk holding the raw audio. Recorders usually write placeholder sizes when they start and fill in the real ones when you press stop. If recording ends any other way, the sizes stay at zero, so players think there is no audio — even though every sample is still in the file.",
    howWeFixIt:
      "RepairAnyFile restores the RIFF and WAVE tags, recalculates the RIFF and `data` chunk sizes from the audio actually present, and trims partial sample frames so the length matches the block alignment declared in the fmt chunk.",
    causes: [
      "The recorder, DAW, or phone app crashed, or the battery died, before it could write the final sizes into the header.",
      "The memory card was removed or the device lost power during recording.",
      "The file was copied while it was still being recorded, capturing a header with zero sizes.",
      "A transfer or recovery tool truncated the file, so the size in the header is larger than the data that exists.",
      "The first bytes were overwritten, damaging the 'RIFF' or 'WAVE' tags.",
    ],
    steps: [
      {
        title: "Open the WAV repair tool",
        detail:
          "Drop the .wav file onto the box above or press Choose Files. Even multi-gigabyte recordings work, because large WAV files are patched without loading the whole file into memory.",
      },
      {
        title: "Header tags and RIFF size",
        detail:
          "The engine restores the 'RIFF' and 'WAVE' identifiers if they are damaged and recalculates the overall RIFF size from the real file length.",
      },
      {
        title: "Recalculate the data chunk",
        detail:
          "It reads the block alignment from the fmt chunk, finds the data chunk, sets its size to the number of audio bytes that actually follow, and trims a trailing partial sample frame so players don't stumble on the last few bytes.",
      },
      {
        title: "Listen before you download",
        detail:
          "The browser's audio decoder checks the repaired file and the card shows its duration. Use the built-in player to confirm the recording sounds right.",
      },
      {
        title: "Download the repaired WAV",
        detail:
          "Save the repaired_ copy and keep the original until you have confirmed the repair in your audio editor.",
      },
    ],
    cannotRecover: [
      "A missing or destroyed fmt chunk. The engine does not invent the sample rate, channel count, or bit depth, so such a file will not play correctly.",
      "Audio that was never written. If the device lost power before its buffer reached the card, the end of the recording is simply not in the file; silence written as zeros stays silent.",
      "RF64 or other WAV files over 4 GB. Standard RIFF sizes are 32-bit, and RF64 containers are not supported in the browser.",
      "Metadata chunks that some recorders store after the audio (such as LIST or iXML) are counted as audio when the size is recalculated, which can add a short click at the very end.",
    ],
    faqs: [
      {
        question: "Why does my WAV show 0:00 even though the file is large?",
        answer:
          "The data size in the header is still the placeholder (often zero) the recorder wrote at the start. Players trust the header, so they see no audio. Recalculating the size from the real file length usually makes the whole recording playable again.",
      },
      {
        question: "Does the repair change the audio quality?",
        answer:
          "No. The audio samples are not decoded or re-encoded. Only header fields change, plus at most a few bytes of an incomplete final sample frame are trimmed.",
      },
      {
        question: "Can it fix a WAV file larger than 2 GB?",
        answer:
          "Yes, up to the 4 GB limit of the standard WAV format. Files over 25 MB are streamed: only the first and last 64 KB are read to compute the new header, and the rest is passed through unchanged.",
      },
      PRIVACY_FAQ("recording"),
    ],
    relatedGuides: ["mp3-skipping-corrupted-frames", "mp4-moov-atom-not-found"],
  },
  {
    slug: "mp3-skipping-corrupted-frames",
    formatSlug: "mp3",
    headline: "Fix Skipping MP3 or 0:00 Duration VBR Header",
    metaTitle: "Fix MP3 Skipping or Wrong Duration (Corrupt VBR Header) - RepairAnyFile",
    metaDescription:
      "Resynchronize MPEG audio frames and strip broken Xing/Info VBR headers locally in your browser. Causes, step-by-step fix, and what can't be recovered.",
    symptom:
      "Media players show 0:00 duration, fail to seek, or stop playing at a corrupted byte gap inside an MP3.",
    intro:
      "An MP3 file is a sequence of small, independent audio frames, each starting with an 11-bit sync pattern and a header that gives its bitrate and sample rate. Players find the next frame by computing the current frame's length. When garbage bytes sit between frames, the player loses sync and skips, stutters, or stops. Variable-bitrate files also carry a Xing/Info frame at the start that tells players the duration and how to seek; if that frame is empty or wrong, players show 0:00 or seek to the wrong place.",
    howWeFixIt:
      "RepairAnyFile keeps a valid ID3v2 tag, strips a corrupt ID3v2 prefix and an empty Xing/Info VBR frame, then copies only valid, consecutive MPEG Layer III frames and drops the corrupt bytes between them.",
    causes: [
      "An incomplete download or stream capture left a gap or a cut-off final frame.",
      "Bad sectors or a failing memory card replaced a run of bytes with garbage in the middle of the file.",
      "A tag editor wrote an ID3v2 tag whose size field points past the real tag, hiding the first audio frames.",
      "An encoder or streaming tool wrote a Xing/Info header with a zero frame count and never updated it.",
      "Two files were joined or cut with a tool that did not split on frame boundaries.",
    ],
    steps: [
      {
        title: "Open the MP3 repair tool",
        detail: "Drop the .mp3 file onto the box above or press Choose Files. Processing is local.",
      },
      {
        title: "Check the ID3v2 tag",
        detail:
          "A valid ID3v2 tag (title, artist, cover art) is kept as is. If its size field points past the end of the file, the broken tag header is stripped so the audio frames behind it can be found.",
      },
      {
        title: "Resynchronize the frames",
        detail:
          "The engine scans for MPEG-1, 2, and 2.5 Layer III frame headers. When resyncing after garbage it accepts a frame only if the next frame header is also valid, which prevents false matches on random bytes. Garbage between frames and an incomplete last frame are dropped.",
      },
      {
        title: "Remove an empty VBR header",
        detail:
          "A Xing/Info frame with a zero frame count is removed, so players calculate duration from the audio frames instead of trusting a broken header.",
      },
      {
        title: "Play and download",
        detail:
          "The browser decoder checks the result and shows the duration. Listen with the built-in player, then download the repaired_ copy.",
      },
    ],
    cannotRecover: [
      "Audio inside the damaged stretch. Corrupt bytes are removed, not reconstructed, so the repaired file is slightly shorter and may jump at that point.",
      "Glitches inside a frame whose header is valid. The engine checks frame structure, not the audio content, so such a frame is kept as is.",
      "MP2 (Layer II) or Layer I audio — only Layer III frames are recognized.",
      "An accurate seek table. The engine removes an empty VBR header but does not write a new one, so a VBR file's displayed duration may be an estimate. An ID3v1 tag at the very end of the file may also be dropped.",
    ],
    faqs: [
      {
        question: "Does the repair re-encode my MP3?",
        answer:
          "No. Valid frames are copied bit for bit, so there is no generation loss. Only garbage bytes, an empty VBR header frame, and a broken tag header are removed.",
      },
      {
        question: "Why does my repaired MP3 still show a slightly wrong duration?",
        answer:
          "For variable-bitrate files without a valid Xing/Info header, players estimate the duration from the first frames' bitrate. The audio plays fully; only the displayed length may be off. Re-saving the file in an audio editor writes a fresh VBR header.",
      },
      {
        question: "Will my tags and cover art survive?",
        answer:
          "Yes, if the ID3v2 tag at the start is intact. If its size field is corrupt, the tag is removed so the audio can be reached, and you would need to re-tag the file.",
      },
      PRIVACY_FAQ("audio"),
    ],
    relatedGuides: ["wav-file-no-sound-header-corrupted", "mp4-moov-atom-not-found"],
  },
  {
    slug: "excel-cannot-open-file-format-not-valid",
    formatSlug: "xlsx",
    alsoAppliesTo: ["zip"],
    headline: "Fix 'Excel Cannot Open the File Because the File Format Is Not Valid'",
    metaTitle: "Fix \"Excel File Format or Extension Is Not Valid\" - RepairAnyFile",
    metaDescription:
      "Recover .xlsx workbooks when Excel says the file format or extension is not valid. 100% client-side WebAssembly. Causes, fix steps, and limits.",
    symptom:
      "Microsoft Excel shows 'Excel cannot open the file because the file format or file extension is not valid' after an interrupted transfer.",
    intro:
      "An .xlsx workbook is a ZIP archive of XML parts — the workbook, one part per sheet, shared strings, styles, and so on. The archive's table of contents (the central directory and its End-of-Central-Directory record) is stored at the very end of the file. When that end is missing, Excel cannot read the archive at all and reports that the format or extension is not valid. The same message appears when the file is not a ZIP archive in the first place, for example an old .xls or a CSV that was renamed to .xlsx.",
    howWeFixIt:
      "The WASM OOXML carver scans for intact Local File Headers inside the .xlsx ZIP container, resolves bit-3 Data Descriptors, and writes a new Central Directory and End-of-Central-Directory record.",
    causes: [
      "An email attachment, browser download, or USB copy was interrupted, so the last part of the file — where the directory lives — is missing.",
      "An app or script that writes .xlsx as a stream crashed before it finished, leaving entries without a directory.",
      "A cloud-sync conflict or a failing drive saved only part of the file.",
      "The file is a different format with an .xlsx name: a legacy .xls, a CSV, or an HTML table exported by a web app.",
      "The workbook is password-protected. Encrypted Office files are not ZIP archives, so ZIP-level tools cannot read them.",
    ],
    steps: [
      {
        title: "Open the XLSX repair tool",
        detail:
          "Drop the .xlsx file onto the box above or press Choose Files. Workbooks up to 512 MB on desktop (150 MB on phones) are processed in memory in your browser.",
      },
      {
        title: "Check the container",
        detail:
          "If the file already starts with a ZIP header and has a valid directory, the engine says so — the problem is then inside one of the XML parts, and Excel's own repair is the next step.",
      },
      {
        title: "Carve entries and rebuild the directory",
        detail:
          "Otherwise the engine finds every 'PK\\x03\\x04' local file header, takes each entry's size from its header or its trailing data descriptor (or the distance to the next header), copies the compressed data unchanged, and writes a fresh central directory and EOCD record.",
      },
      {
        title: "Download and open in Excel",
        detail:
          "Download the repaired_ workbook. If Excel says it found a problem with some content and asks whether to recover as much as it can, choose Yes.",
      },
      {
        title: "Use Open and Repair for XML-level damage",
        detail:
          "If Excel still refuses, use File → Open → Browse, select the file, click the arrow next to Open, and choose Open and Repair. Excel can then rebuild or extract data from damaged sheet XML.",
      },
    ],
    cannotRecover: [
      "Files that are not ZIP-based at all (legacy .xls, CSV or HTML renamed to .xlsx). With no ZIP entries to carve, the engine reports the file as unrecoverable; renaming it to its real extension usually lets Excel open it.",
      "The part of the last entry that was cut off. That sheet's XML is incomplete, so Excel may drop it or recover only the rows before the cut.",
      "Password-protected workbooks, malformed XML inside a sheet, and archives needing Zip64 (over 65,535 entries) — these are outside what the engine handles.",
      "Damaged compressed data inside an entry. Entries are copied as is and their CRCs are not re-verified, so a damaged sheet is reported by Excel, not fixed here.",
    ],
    faqs: [
      {
        question: "Will my formulas and formatting survive?",
        answer:
          "Everything stored in intact entries survives exactly, because entries are copied byte for byte. Formulas, styles, and charts are lost only if the entry that holds them was cut off or damaged.",
      },
      {
        question: "Excel says 'We found a problem with some content'. Is that bad?",
        answer:
          "It is Excel's own repair step. Choose Yes and Excel rebuilds what it can from the recovered parts. Review the result and save it as a new file.",
      },
      {
        question: "My file is really an old .xls. Can this tool help?",
        answer:
          "No — legacy .xls files use a different binary format the engine does not parse. Try renaming the file to .xls and opening it in Excel, or use Excel's Open and Repair.",
      },
      PRIVACY_FAQ("spreadsheet"),
    ],
    relatedGuides: [
      "docx-word-experienced-error-trying-to-open",
      "zip-end-of-central-directory-not-found",
      "json-unexpected-end-of-json-input",
    ],
  },
  {
    slug: "pdf-xref-missing-damaged",
    formatSlug: "pdf",
    headline: "Fix 'Damaged PDF' or Missing xref Table Online Free",
    metaTitle: "Fix PDF \"Damaged and Could Not Be Repaired\" (Missing xref) - RepairAnyFile",
    metaDescription:
      "Rebuild missing PDF xref cross-reference tables and %%EOF trailers 100% locally in your browser. Causes, step-by-step fix, and honest limits.",
    symptom:
      "PDF readers report 'There was an error opening this document' or fail on a truncated download missing its xref table or %%EOF trailer.",
    intro:
      "A PDF is a set of numbered objects (pages, fonts, images, content streams) followed by a cross-reference table — the xref — that lists the byte offset of every object, a trailer that names the root catalog, and a final %%EOF marker. Readers jump to the end of the file first to find the xref. When the end is missing, or junk bytes precede the %PDF- header, strict readers report the file as damaged even though most of the objects are still present.",
    howWeFixIt:
      "RepairAnyFile trims leading garbage before `%PDF-`, scans the file for indirect `obj` definitions to rebuild a missing `xref` table and `trailer` pointing at the `/Catalog`, and appends `%%EOF`.",
    causes: [
      "A browser download, email attachment, or upload was cut off, so the xref table, trailer, and %%EOF at the end were never written.",
      "The app saving the PDF crashed or the disk filled up during the save.",
      "A server or script prepended bytes (HTTP headers, a byte-order mark, log output) before the %PDF- header.",
      "A copy from a failing drive or card truncated the file.",
    ],
    steps: [
      {
        title: "Open the PDF repair tool",
        detail: "Drop the .pdf file onto the box above or press Choose Files. Nothing is uploaded.",
      },
      {
        title: "Find the real start",
        detail:
          "The engine searches for the %PDF- header anywhere in the file and removes any bytes before it.",
      },
      {
        title: "Rebuild the cross-reference table",
        detail:
          "If the file has no xref table or xref stream, it scans for every 'N G obj' definition, records its byte offset, locates the /Catalog object, and appends a new xref table, a trailer with /Size and /Root, startxref, and %%EOF.",
      },
      {
        title: "Close the file",
        detail:
          "If an xref is present but the last kilobyte has no %%EOF marker, the marker is appended.",
      },
      {
        title: "Download and re-save",
        detail:
          "Download the repaired_ PDF and open it. Once it opens, use your reader's Save As or Print to PDF to write a clean copy with a fully regenerated structure.",
      },
    ],
    cannotRecover: [
      "A PDF that still contains an xref table or xref stream with wrong offsets. The engine only rebuilds a missing index; in that case open the file in Chrome, Firefox, or Acrobat, which reconstruct offsets themselves, then Save As.",
      "Pages whose objects were in the missing part of the file, and objects packed inside compressed object streams (PDF 1.5+) that were cut off — they appear blank or are missing.",
      "Password-protected PDFs that lost their trailer. The rebuilt trailer contains only /Size and /Root, so the encryption dictionary cannot be recreated.",
      "Files over 25 MB are streamed: leading junk is trimmed and %%EOF appended, but the xref is not rebuilt.",
    ],
    faqs: [
      {
        question: "Will the repair change the text or images in my PDF?",
        answer:
          "No. Existing bytes are kept; the engine only removes junk before the header and appends a new index and end marker. The content streams are not touched.",
      },
      {
        question: "The tool says my PDF is already valid but it still won't open. Why?",
        answer:
          "The header, index, and end marker are present, so the damage is inside objects or streams. Try opening it in a different reader (Chrome, Firefox, Acrobat) — they handle different kinds of internal damage.",
      },
      {
        question: "Why are some pages blank after repair?",
        answer:
          "Those pages' content streams or images were in the part of the file that was lost or damaged. The page objects exist, but their drawing instructions are incomplete.",
      },
      PRIVACY_FAQ("PDF"),
    ],
    relatedGuides: [
      "docx-word-experienced-error-trying-to-open",
      "excel-cannot-open-file-format-not-valid",
      "zip-end-of-central-directory-not-found",
    ],
  },
  {
    slug: "docx-word-experienced-error-trying-to-open",
    formatSlug: "docx",
    alsoAppliesTo: ["zip", "pptx"],
    headline: "Fix 'Word Experienced an Error Trying to Open the File'",
    metaTitle: "Fix \"Word Experienced an Error Trying to Open the File\" - RepairAnyFile",
    metaDescription:
      "Recover .docx Word documents when Microsoft Word reports an error opening the file or corrupted contents. Causes, step-by-step fix, and limits.",
    symptom:
      "Microsoft Word displays 'Word experienced an error trying to open the file' on a truncated or transferred .docx.",
    intro:
      "A .docx document is a ZIP archive of XML parts: word/document.xml holds the text, other parts hold styles, headers, comments, and the images in word/media/. Word reports that it 'experienced an error trying to open the file' when it cannot read that archive — most often because the end of the file, where the ZIP directory is stored, is missing — or when one of the XML parts inside is malformed.",
    howWeFixIt:
      "RepairAnyFile carves intact OOXML Local File Headers (`PK\\x03\\x04`), resolves bit-3 Data Descriptors, and rebuilds the Central Directory and End-of-Central-Directory record. PowerPoint .pptx files use the same container and the same repair.",
    causes: [
      "An email attachment or download was truncated in transit.",
      "The document was saved to a USB drive or network share that disconnected before the save finished.",
      "A OneDrive, Dropbox, or Google Drive sync conflict kept an incomplete copy.",
      "A third-party tool generated the .docx with invalid XML inside (for example illegal characters or unclosed tags).",
    ],
    steps: [
      {
        title: "Open the DOCX repair tool",
        detail: "Drop the .docx file onto the box above or press Choose Files. Processing is local.",
      },
      {
        title: "Container check",
        detail:
          "If the archive and its directory are already valid, the engine says so: the problem is inside the XML, so skip to Word's Open and Repair below.",
      },
      {
        title: "Carve and rebuild",
        detail:
          "Otherwise every intact entry (document.xml, styles, images) is located by its local header, its size is taken from the header or the trailing data descriptor, the compressed bytes are copied unchanged, and a new directory is written.",
      },
      {
        title: "Open in Word and accept recovery",
        detail:
          "Download the repaired_ document. If Word says it found unreadable content and offers to recover the contents, click Yes, then save the result as a new file.",
      },
      {
        title: "Fall back to Open and Repair or text extraction",
        detail:
          "If Word still fails, use File → Open → Browse, choose the file, click the arrow next to Open, and select Open and Repair. As a last resort, rename the repaired copy to .zip and extract word/document.xml to salvage the raw text.",
      },
    ],
    cannotRecover: [
      "Malformed XML inside the document. The engine repairs the ZIP container only; Word's Open and Repair handles XML damage.",
      "Text or images in an entry that was cut off. If the truncation hit word/document.xml, only the part before the cut can be recovered.",
      "Password-protected documents (they are not ZIP archives), legacy .doc files, and archives needing Zip64.",
      "Damaged compressed data inside an entry — entries are copied as is and their checksums are not re-verified.",
    ],
    faqs: [
      {
        question: "Will images and formatting in my document survive?",
        answer:
          "Yes for every entry that is intact: images in word/media/ and the style parts are copied byte for byte. Only entries that were cut off or damaged are affected.",
      },
      {
        question: "Can I recover the text if Word still refuses to open the file?",
        answer:
          "Often, yes. Rename the repaired copy from .docx to .zip, open it, and extract word/document.xml. The text is inside the <w:t> elements and can be read in any text editor.",
      },
      {
        question: "Does this work for PowerPoint .pptx files too?",
        answer:
          "Yes. PPTX uses the same ZIP-based container, so the same carving and directory rebuild applies. Use the PPTX tool or drop the file here.",
      },
      PRIVACY_FAQ("document"),
    ],
    relatedGuides: [
      "excel-cannot-open-file-format-not-valid",
      "zip-end-of-central-directory-not-found",
      "pdf-xref-missing-damaged",
    ],
  },
  {
    slug: "zip-end-of-central-directory-not-found",
    formatSlug: "zip",
    alsoAppliesTo: ["xlsx", "docx", "pptx"],
    headline: "Fix 'End-of-Central-Directory Signature Not Found' ZIP Error",
    metaTitle: "Fix \"End of Central Directory Not Found\" (ZIP / DOCX) - RepairAnyFile",
    metaDescription:
      "Fix \"End of central directory signature not found\" and \"Could not find EOCD\" on ZIP, DOCX & XLSX free in your browser—no upload, instant rebuild.",
    symptom:
      "Unzip tools report 'End-of-central-directory signature not found' or 'Unexpected end of archive' on partial downloads.",
    intro:
      "Inside a ZIP archive each file is stored as a local header followed by its compressed data. The index of all files — the central directory — and the 22-byte End-of-Central-Directory (EOCD) record that points to it are written last, at the very end. Unzip tools read the EOCD first; if the archive was cut short, it is missing, and they stop with 'End-of-central-directory signature not found' even though most of the files are still inside.",
    howWeFixIt:
      "RepairAnyFile scans for intact `PK\\x03\\x04` Local File Headers and `PK\\x07\\x08` Data Descriptors, then writes a fresh Central Directory and 22-byte EOCD.",
    causes: [
      "The download or copy was interrupted before the end of the archive arrived.",
      "The archive was written by a streaming tool (a web server, backup script, or phone app) that stopped before writing the directory.",
      "The archive was saved to a FAT32 drive and hit its 4 GB file size limit.",
      "It is one part of a split or spanned archive (.z01, .z02, …, .zip) opened on its own.",
    ],
    steps: [
      {
        title: "Open the ZIP repair tool",
        detail:
          "Drop the .zip file onto the box above or press Choose Files. Archives up to 512 MB on desktop (150 MB on phones) are processed in your browser.",
      },
      {
        title: "Find every entry",
        detail:
          "The engine scans for local file headers and reads each entry's sizes from its header — or, for entries written with a trailing data descriptor, from that descriptor. If a size is missing, the entry ends where the next header begins.",
      },
      {
        title: "Write a new directory",
        detail:
          "Each entry is copied unchanged with its original compression, and a new central directory plus EOCD record is appended.",
      },
      {
        title: "Download and extract",
        detail:
          "Download the repaired_ archive and extract it with your usual tool (Explorer, Finder, 7-Zip, unzip). The extractor verifies each file's checksum as it unpacks.",
      },
      {
        title: "Check which files are complete",
        detail:
          "If one file reports a CRC or data error, it was the one being written when the archive was cut off. Every other file extracts normally.",
      },
    ],
    cannotRecover: [
      "The last file in a truncated archive is usually incomplete; it is carried into the repaired archive but will fail its checksum on extraction.",
      "Split or spanned archives need all their parts; open the first part with 7-Zip while every part is in the same folder.",
      "Zip64 archives (over 4 GB or more than 65,535 entries), and encrypted entries without their password — encrypted data is copied as is and still needs the password.",
      "RAR, 7z, and tar.gz archives are different formats and are not supported.",
    ],
    faqs: [
      {
        question: "Does the repair decompress or recompress my files?",
        answer:
          "No. Compressed data is copied exactly as it is in the original. Only the index at the end is rebuilt, so nothing is re-encoded.",
      },
      {
        question: "How do I know which files were damaged?",
        answer:
          "Your extraction tool checks every file's CRC as it unpacks. Files that report a CRC or data error are incomplete; all others are byte-identical to what was originally zipped.",
      },
      {
        question: "Can this fix Office files too?",
        answer:
          "Yes. .xlsx, .docx, and .pptx files are ZIP archives, and the same directory rebuild applies. Their dedicated tools add Office-specific guidance.",
      },
      PRIVACY_FAQ("archive"),
    ],
    relatedGuides: [
      "excel-cannot-open-file-format-not-valid",
      "docx-word-experienced-error-trying-to-open",
      "pdf-xref-missing-damaged",
    ],
  },
  {
    slug: "json-unexpected-end-of-json-input",
    formatSlug: "json",
    headline: "Fix 'Unexpected End of JSON Input' or Trailing Commas",
    metaTitle: "Fix \"Unexpected End of JSON Input\" - RepairAnyFile",
    metaDescription:
      "Strip trailing commas, remove BOM/NUL bytes, and close truncated JSON braces/brackets locally in your browser. Causes, fix steps, and limits.",
    symptom:
      "Parsers throw 'Unexpected end of JSON input' or 'Unexpected token }' on truncated API exports or hand-edited configs.",
    intro:
      "JSON parsers are strict. 'Unexpected end of JSON input' means the parser reached the end of the text while it was still inside an object, array, or string — the file was cut off. 'Unexpected token }' or ']' usually means a trailing comma before a closing bracket, which JavaScript allows in code but JSON does not. An invisible byte-order mark or NUL bytes at the start of the file produce similar 'unexpected token' errors at position 0.",
    howWeFixIt:
      "RepairAnyFile strips a UTF-8 BOM and NUL bytes, replaces invalid UTF-8, removes trailing commas outside strings, and closes an unclosed string plus any unclosed arrays and objects in the right order.",
    causes: [
      "An API response, log export, or database dump was truncated by a timeout, a size limit, or a crashed process.",
      "A configuration file was edited by hand and kept trailing commas, which JSON does not allow.",
      "A Windows editor saved the file with a UTF-8 byte-order mark.",
      "A crashed writer left NUL bytes, or the file was saved in the wrong encoding, producing invalid UTF-8.",
    ],
    steps: [
      {
        title: "Open the JSON repair tool",
        detail:
          "Drop the .json file onto the box above or press Choose Files. Exports that contain tokens or personal data never leave your device.",
      },
      {
        title: "Clean the encoding",
        detail:
          "Invalid UTF-8 sequences are replaced with the Unicode replacement character, NUL bytes are removed, and a leading byte-order mark is stripped.",
      },
      {
        title: "Remove trailing commas",
        detail:
          "Commas that are directly followed (ignoring whitespace) by } or ] are removed. Commas inside strings are never touched.",
      },
      {
        title: "Close what was left open",
        detail:
          "If the text ends inside a string, a closing quote is added; then every array and object still open is closed in the correct nesting order.",
      },
      {
        title: "Validate the result",
        detail:
          "Download the repaired_ file and run it through your parser or a JSON validator before using it, especially for truncated files.",
      },
    ],
    cannotRecover: [
      "Data after the cut. Closing brackets make a truncated file parseable, but the records that were never written are not recreated.",
      "A file cut right after a key or a colon, such as {\"name\": — adding closing brackets cannot make that valid. Delete the dangling key, then run the repair again.",
      "JSON5/JSONC features: comments, single quotes, unquoted keys, NaN, or Infinity are not converted.",
      "Extra closing brackets and other structural mistakes are left as they are, and the engine does not run a final validation pass — validate the output yourself.",
    ],
    faqs: [
      {
        question: "Does the repair change my values?",
        answer:
          "No values are rewritten. The engine only removes trailing commas, BOM and NUL bytes, replaces invalid UTF-8 bytes, and appends missing closing quotes and brackets at the end.",
      },
      {
        question: "Is the output guaranteed to be valid JSON?",
        answer:
          "Not always. Trailing commas, BOMs, and clean truncations are fixed reliably, but a file cut in the middle of a key/value pair can still be invalid. Always validate the result.",
      },
      {
        question: "Can it fix JSON with comments?",
        answer:
          "No. Comments are not part of JSON, and the engine does not remove them. Strip them in your editor or parse the file with a JSON5 parser instead.",
      },
      PRIVACY_FAQ("JSON export"),
    ],
    relatedGuides: [
      "zip-end-of-central-directory-not-found",
      "excel-cannot-open-file-format-not-valid",
    ],
  },
  {
    slug: "mp4-moov-atom-not-found",
    formatSlug: "mp4",
    alsoAppliesTo: ["mov"],
    headline: "Fix 'moov Atom Not Found' or Truncated MP4 Video",
    metaTitle: "Fix MP4 \"moov Atom Not Found\" - RepairAnyFile",
    metaDescription:
      "Fix MP4 'moov atom not found' locally in your browser. Repair truncated mdat sizes or rebuild a missing moov index using a healthy reference clip.",
    symptom:
      "Video players fail with 'moov atom not found' or 'Invalid data found' on an interrupted phone or screen recording.",
    intro:
      "MP4 and MOV files are made of 'atoms' (boxes). The mdat atom holds the raw audio and video samples; the moov atom is the index that tells a player the codecs, the frame size, and where every frame sits in mdat. Most cameras and recorders write moov last, when recording stops. If the recording is interrupted, moov is never written — and without it, players have no idea how to read the data, hence 'moov atom not found'. RepairAnyFile supports **reference-video `moov` reconstruction** right in your browser when the index is missing.",
    howWeFixIt:
      "RepairAnyFile walks the top-level `ftyp`, `moov`, and `mdat` atoms and rewrites a zeroed or overlong `mdat` size to match the end of the file. When the `moov` index is completely missing, attach a short healthy reference clip recorded on the same camera/OBS settings—WebAssembly borrows its codec sample table template and rebuilds the missing `moov` atom locally with zero uploads.",
    causes: [
      "The phone or camera battery died, or the recording app crashed, before recording was stopped.",
      "Recording stopped because the storage filled up.",
      "A screen recorder (for example OBS writing MP4) crashed or was force-closed.",
      "A download or copy was interrupted, losing the moov atom when it sits at the end of the file.",
    ],
    steps: [
      {
        title: "Diagnose the file",
        detail:
          "Drop the .mp4 or .mov file onto the box above. Videos up to 512 MB on desktop (150 MB on phones) can be inspected in your browser.",
      },
      {
        title: "Read the atom report",
        detail:
          "The engine walks the top-level atoms and reports whether ftyp, moov, and mdat are present. If moov is present but mdat has a zero size or claims more bytes than exist, the size is rewritten to match the data actually in the file.",
      },
      {
        title: "Test playback",
        detail:
          "The browser's video decoder checks the result. When moov exists, a fixed mdat size often makes the video play up to the point where the file was cut.",
      },
      {
        title: "If moov is missing, use a reference-based tool",
        detail:
          "The report will say the moov index is missing. Rebuilding it requires analysing the raw frames against a healthy video from the same device; the open-source tool untrunc does this locally using a short working clip recorded with the same camera and settings.",
      },
      {
        title: "Protect the original",
        detail:
          "Keep the original file and stop recording to the same card until it is recovered, so the data is not overwritten.",
      },
    ],
    cannotRecover: [
      "A missing moov atom. The engine diagnoses it but cannot reconstruct the index, so the file is reported as only partially repaired.",
      "Frames beyond the cut in a truncated file — players stop where the data ends.",
      "Damage inside the audio or video frames themselves; the engine works on atom sizes, not on the encoded frames.",
      "Videos larger than the in-browser memory limit (512 MB desktop, 150 MB mobile). Browser preview also depends on your browser's codecs: HEVC or ProRes files may not preview even when the container is fine.",
    ],
    faqs: [
      {
        question: "Can RepairAnyFile fix 'moov atom not found'?",
        answer:
          "Not by itself. It confirms the moov index is missing and fixes the mdat size, but rebuilding moov needs a reference video from the same device. Use a reference-based tool such as untrunc for that step.",
      },
      {
        question: "What does fixing the mdat size do?",
        answer:
          "When a recording is cut off, the mdat atom can claim more bytes than the file contains, or a size of zero. Rewriting it to the real length lets players that have a moov index read the file up to the cut instead of rejecting it.",
      },
      {
        question: "Why can't my browser preview the repaired video?",
        answer:
          "Preview uses your browser's built-in decoders. HEVC (H.265) and ProRes are not supported in every browser, so a structurally fine file may still not preview. Try VLC or your system player after downloading.",
      },
      PRIVACY_FAQ("video"),
    ],
    relatedGuides: [
      "wav-file-no-sound-header-corrupted",
      "mp3-skipping-corrupted-frames",
      "jpeg-invalid-marker",
    ],
  },
  {
    slug: "sqlite-database-disk-image-is-malformed",
    formatSlug: "sqlite",
    headline: "Fix 'database disk image is malformed' in SQLite (.db / .sqlite)",
    metaTitle: "Fix SQLite 'database disk image is malformed' - RepairAnyFile",
    metaDescription:
      "Repair corrupted SQLite 3 headers, invalid page sizes, mismatched page counts, and broken freelist pointers locally in your browser with zero uploads.",
    symptom:
      "Opening a .db or .sqlite file fails with 'database disk image is malformed' or 'file is not a database' after an interrupted copy, crash, or disk error.",
    intro:
      "Every SQLite 3 database begins with a strict 100-byte header on Page 1 (starting at byte 0). That header stores the 16-byte magic signature ('SQLite format 3\\0'), the database page size, the read/write format version bytes, the total 32-bit page count, the freelist trunk page pointer, and the text encoding flag. If an app crashes while flushing, a cloud sync cuts off mid-transfer, or a sector overwrites the first 100 bytes, SQLite CLI, Python sqlite3, and DB Browser immediately reject the entire database—even though the table B-tree leaf pages holding your rows are still intact inside the file.",
    howWeFixIt:
      "The SQLite repair module inspects the 100-byte Page 1 header, restores the 16-byte 'SQLite format 3\\0' magic string, validates or infers the database page size (512 to 65536 bytes), trims any incomplete trailing partial page so the file aligns cleanly to the page boundary, recalculates the 32-bit page count, resets out-of-bounds freelist trunk pointers, and normalizes invalid format version or UTF-8 text encoding fields—all inside your browser via WebAssembly.",
    causes: [
      "A file download, SCP transfer, or cloud sync (Dropbox, OneDrive, iCloud) cut off mid-page, leaving a partial trailing page and a mismatched 32-bit page count in bytes 28–31.",
      "Corruption or zeroing in the first 16 bytes ('SQLite format 3\\0') or the page size field (bytes 16–17), causing SQLite to report 'file is not a database'.",
      "An interrupted vacuum or crash left an out-of-bounds freelist trunk page pointer (bytes 32–35) pointing past the end of the file, triggering 'database disk image is malformed'.",
      "WAL-mode version bytes (bytes 18–19) or text encoding bytes (bytes 56–59) were overwritten with invalid values outside SQLite's allowed range.",
    ],
    steps: [
      {
        title: "Open the SQLite database locally",
        detail:
          "Drop your .db, .sqlite, or .sqlite3 file into the RepairAnyFile dropzone above. Your database never leaves your device; everything runs in a local Web Worker.",
      },
      {
        title: "Restore header fields & page alignment",
        detail:
          "The engine repairs the 16-byte magic header, infers a valid power-of-two page size if damaged, trims unaligned trailing bytes, updates the page count, and clears out-of-bounds freelist pointers.",
      },
      {
        title: "Verify & extract rows if B-tree pages were damaged",
        detail:
          "Download the repaired .db file and open it in DB Browser or SQLite. If interior B-tree pages still report errors, run `sqlite3 repaired.db \".recover\" > dump.sql` to dump all surviving rows.",
      },
    ],
    cannotRecover: [
      "Files smaller than 100 bytes that are missing the Page 1 database header entirely.",
      "Encrypted SQLCipher or SEE databases without the original encryption key or passphrase.",
      "Uncommitted transactions that only lived in an accompanying `-wal` file you do not have, or Page 1 `sqlite_schema` tables overwritten with zeros.",
    ],
    faqs: [
      {
        question: "Can SQLite repair fix a truncated .db download?",
        answer:
          "Yes. RepairAnyFile trims incomplete trailing bytes to the nearest page boundary and updates the 32-bit page count in bytes 28–31 of the 100-byte header so SQLite can mount the intact pages.",
      },
      {
        question: "Why does SQLite say 'file is not a database'?",
        answer:
          "SQLite checks bytes 0–15 for `SQLite format 3\\0` and validates the page size in bytes 16–17 before reading any table. Restoring those header fields lets SQLite tools open the database again.",
      },
      {
        question: "What if PRAGMA integrity_check still reports B-tree errors?",
        answer:
          "Header repair fixes container/geometry errors. If internal B-tree index or table pages were overwritten, run `sqlite3 repaired.db \".recover\" > recovered.sql` in your terminal after downloading to extract surviving rows into a fresh database.",
      },
      PRIVACY_FAQ("SQLite database"),
    ],
    relatedGuides: [
      "json-unexpected-end-of-json-input",
      "excel-cannot-open-file-format-not-valid",
      "pdf-xref-missing-damaged",
    ],
  },
  {
    slug: "windows-media-player-0xc00d36c4",
    formatSlug: "mp4",
    alsoAppliesTo: ["mov"],
    headline: "Fix Windows Media Player Error 0xc00d36c4 on MP4 & MOV Files",
    metaTitle: "Fix Error 0xc00d36c4 Unplayable MP4 Video (No Upload) - RepairAnyFile",
    metaDescription:
      "Fix Windows Media Player error 0xc00d36c4 locally in your browser. Repairs truncated mdat sizes and rebuilds missing moov atoms using a healthy reference video.",
    symptom:
      "Windows Media Player or Films & TV refuses to open an MP4/MOV clip with 'Can't play — This item is unplayable, please reacquire the content (0xc00d36c4)'.",
    intro:
      "Error 0xc00d36c4 means Windows Media Foundation could not parse the MP4/MOV container header or locate valid sample tables inside the moov atom. This commonly happens when a camera, drone, or screen recorder stops abruptly before writing the final moov index or updating the mdat atom size. Even though the file is large on disk, Windows refuses to play it until the container boundaries and track index are restored.",
    howWeFixIt:
      "RepairAnyFile inspects the `ftyp`, `mdat`, and `moov` boxes in WebAssembly, fixes zeroed or truncated `mdat` lengths, and—if the `moov` atom is missing—lets you attach a healthy reference clip from the same camera to reconstruct a playable `moov` index locally with zero server uploads.",
    causes: [
      "Recording stopped mid-stream due to dead battery, full SD card, or OBS/browser crash before finalizing the MP4 container.",
      "The `mdat` box header still reports `0` or an oversized length that points past the actual end of the file, causing Windows Media Foundation to abort.",
      "A partial download or USB transfer cut off the trailing `moov` atom at the end of the file.",
      "Leading junk bytes or corrupted `ftyp` brand headers prevent Windows Media Foundation from recognizing the container.",
    ],
    steps: [
      {
        title: "Drop the unplayable MP4 or MOV file",
        detail:
          "Select the video showing 0xc00d36c4 in the dropzone above. Videos stay on your device in WebAssembly memory (up to 512 MB on desktop, 150 MB on mobile).",
      },
      {
        title: "Repair container atoms locally",
        detail:
          "The engine validates `ftyp` and recalculates `mdat` box bounds. If `moov` is intact, the video is immediately patched and verified in your browser.",
      },
      {
        title: "Attach a reference clip if moov is missing",
        detail:
          "If the report says `moov` is missing, click Select Reference Video and choose a short healthy clip recorded on the same device and settings so the engine can rebuild `moov`.",
      },
      {
        title: "Download and test playback",
        detail:
          "Save the repaired MP4/MOV and test it in Windows Media Player or VLC, keeping your original file untouched.",
      },
    ],
    cannotRecover: [
      "Files whose `mdat` media payload itself is zeroed out or overwritten with random sector garbage.",
      "Videos encrypted with FairPlay, PlayReady, or camera-specific DRM.",
      "Clips exceeding the safe browser memory cap (512 MB desktop / 150 MB mobile); use desktop `untrunc` for multi-gigabyte 4K videos.",
    ],
    faqs: [
      {
        question: "Why does Windows show 0xc00d36c4 when the MP4 file size is large?",
        answer:
          "The raw H.264/HEVC video frames are still inside `mdat`, which is why the file is large—Windows just cannot find a valid `moov` index or matching `mdat` length to decode them.",
      },
      {
        question: "Do I need a reference video for every 0xc00d36c4 error?",
        answer:
          "Only when the `moov` atom is completely missing. If `moov` is present and only `mdat` size or `ftyp` is damaged, RepairAnyFile fixes it in one pass.",
      },
      {
        question: "Does RepairAnyFile convert or re-encode my video?",
        answer:
          "No. It performs lossless container-level atom repair in WebAssembly without re-encoding video or audio frames.",
      },
      PRIVACY_FAQ("MP4 video"),
    ],
    relatedGuides: [
      "mp4-moov-atom-not-found",
      "quicktime-cannot-open-mov",
      "wav-file-no-sound-header-corrupted",
    ],
  },
  {
    slug: "quicktime-cannot-open-mov",
    formatSlug: "mov",
    alsoAppliesTo: ["mp4"],
    headline: "Fix QuickTime 'The Document Could Not Be Opened' on MOV Videos",
    metaTitle: "Fix QuickTime Cannot Open MOV File (No Upload) - RepairAnyFile",
    metaDescription:
      "Repair unplayable QuickTime MOV files locally in your browser. Fixes broken ftyp/mdat container sizes and rebuilds missing moov atoms from a reference MOV.",
    symptom:
      "QuickTime Player on macOS displays 'The document could not be opened. The file is not compatible with QuickTime Player' or 'An unknown error occurred'.",
    intro:
      "QuickTime MOV files share the ISO Base Media File Format atom layout with MP4. When an iPhone, DSLR, or screen recording cuts out before writing the `moov` atom or finalizing `mdat`, QuickTime rejects the file immediately with 'The document could not be opened'—even though the raw video frames and audio samples are still sitting inside the `mdat` box on disk.",
    howWeFixIt:
      "RepairAnyFile validates the `ftyp` header, clamps `mdat` box lengths to the real file size, and reconstructs missing `moov` sample tables when paired with a healthy reference MOV from the same camera—all 100% locally in your browser with zero uploads.",
    causes: [
      "Camera or iPhone lost power or ran out of storage while recording before the `moov` box could be written.",
      "SD card was removed from a macOS Mac before the MOV write buffer flushed, leaving an unfinalized `mdat` length.",
      "AirDrop, iCloud, or browser transfer truncated the trailing `moov` atom at the end of the video.",
      "Corrupted `mdat` atom length makes QuickTime seek past EOF and abort immediately.",
      "A broken `ftyp` brand header prevents QuickTime Player from identifying the container stream.",
    ],
    steps: [
      {
        title: "Keep a backup of the unplayable MOV",
        detail:
          "Save an untouched copy of your original `.mov` clip on disk before attempting any container or metadata edits.",
      },
      {
        title: "Load the broken MOV locally",
        detail:
          "Drop the `.mov` file into the repair box above (up to 512 MB on desktop, 150 MB on mobile). Nothing is uploaded—all atom scanning runs inside WebAssembly.",
      },
      {
        title: "Check atom diagnostics",
        detail:
          "See whether `ftyp`, `mdat`, and `moov` were detected. Damaged or zeroed `mdat` sizes are patched automatically to match the real end of the file.",
      },
      {
        title: "Rebuild missing moov if needed",
        detail:
          "If `moov` is absent, record a 5-second working `.mov` clip from the same camera/resolution and attach it as a reference video to reconstruct the track index.",
      },
      {
        title: "Download and open in QuickTime or VLC",
        detail:
          "Download the repaired copy and test playback locally. Note that ProRes/HEVC clips may still require QuickTime or VLC on desktop even if browser preview cannot decode them.",
      },
    ],
    cannotRecover: [
      "Overwritten or zeroed `mdat` media frames inside the recording.",
      "Clips larger than 512 MB on desktop (150 MB on mobile).",
      "Corrupted H.264/ProRes elementary bitstream errors inside intact containers.",
      "DRM-protected iTunes or QuickTime movie files.",
    ],
    faqs: [
      {
        question: "Why won't my repaired ProRes MOV preview inside Chrome?",
        answer:
          "Browsers only decode H.264/VP9/AV1 in `<video>` tags. Download the repaired MOV and open it in QuickTime Player or VLC to verify full playback of ProRes or HEVC streams.",
      },
      {
        question: "Can a reference MP4 fix a broken MOV?",
        answer:
          "For best results, use a working `.mov` clip recorded with the exact same camera, resolution, and frame rate so the reconstructed `stsd` codec box matches your broken footage.",
      },
      {
        question: "Is my private video uploaded to any cloud server?",
        answer:
          "No. Everything runs locally in your browser's WebAssembly sandbox with zero bytes sent over the network.",
      },
      PRIVACY_FAQ("MOV video"),
    ],
    relatedGuides: [
      "mp4-moov-atom-not-found",
      "windows-media-player-0xc00d36c4",
      "mp3-skipping-corrupted-frames",
    ],
  },
  {
    slug: "photoshop-invalid-jpeg-marker",
    formatSlug: "jpeg",
    headline: "Fix Photoshop 'Unknown or Invalid JPEG Marker Type Is Found'",
    metaTitle: "Fix Photoshop Unknown or Invalid JPEG Marker Error - RepairAnyFile",
    metaDescription:
      "Fix Photoshop's 'unknown or invalid JPEG marker type is found' error locally in your browser by repairing SOI, DHT, EXIF APP1, and EOI markers.",
    symptom:
      "Adobe Photoshop refuses to open a JPG with 'Could not complete your request because an unknown or invalid JPEG marker type is found', even when the photo thumbnail still appears in Windows Explorer or Finder.",
    intro:
      "JPEG files are structured as `0xFF` marker segments (`SOI`, `APP0/APP1`, `DQT`, `SOF0`, `DHT`, `SOS`, `EOI`). If a single `APP1` EXIF segment has a corrupted length, an unescaped `0xFF` byte appears, or leading garbage precedes `0xFF 0xD8`, Photoshop halts with an invalid marker error before ever attempting to decode the compressed scan data. Repairing the marker stream lets Photoshop and browsers read the untouched pixels cleanly.",
    howWeFixIt:
      "RepairAnyFile strips junk bytes before `SOI`, quarantines malformed `APP1` EXIF segments, injects standard baseline `DHT` Huffman tables if missing, trims dangling trailing `0xFF` bytes, and ensures a valid `EOI` (`0xFF 0xD9`)—all locally in WebAssembly without re-compressing pixels. You can also inspect the exact marker bytes patched using `/tools/hex-diff`.",
    causes: [
      "Corrupted `APP1` EXIF metadata or oversized segment length written by buggy camera firmware or a photo editor.",
      "Leading garbage bytes prepended before the `FF D8` Start of Image marker during disk recovery or file transfer.",
      "Missing standard `DHT` Huffman tables in raw camera, scanner, or MJPEG-derived JPEGs.",
      "Truncated download or SD card write leaving a dangling `0xFF` without `0xD9` EOI.",
      "Embedded Photoshop `APP13` IPTC or `COM` comment markers with invalid lengths.",
    ],
    steps: [
      {
        title: "Keep a backup of the original JPEG",
        detail:
          "Leave your original file untouched on disk. RepairAnyFile reads a copy into browser memory and writes a separate repaired download.",
      },
      {
        title: "Load locally into the browser engine",
        detail:
          "Drop the `.jpg` or `.jpeg` file above. The Rust/WASM image engine scans every `0xFF` marker segment in milliseconds with zero network uploads.",
      },
      {
        title: "Quarantine broken metadata & fix markers",
        detail:
          "Invalid EXIF `APP1` headers are safely stripped while preserving `DQT` quantization tables, `SOF` dimensions, and compressed `SOS` scan data, and missing `DHT` / `EOI` markers are restored.",
      },
      {
        title: "Verify in browser & download",
        detail:
          "Check the repaired preview directly in the UI—and if the photo was truncated mid-frame, use Export Salvaged PNG to lock in the visible portion for Photoshop.",
      },
    ],
    cannotRecover: [
      "JPEGs missing both `DQT` quantization tables and `SOF` frame headers, because image dimensions and decoding tables cannot be guessed.",
      "Encrypted or completely zeroed-out scan payloads where no compressed image blocks survive.",
      "Pixels below the truncation point in cut-off photos (only the intact top portion can be salvaged via Canvas PNG export).",
    ],
    faqs: [
      {
        question: "Will stripping broken EXIF APP1 change my photo's resolution?",
        answer:
          "No. Removing malformed EXIF metadata does not touch pixel dimensions, color quantization tables, or image sharpness—it only removes the broken metadata header segment.",
      },
      {
        question: "What if Photoshop still won't open a half-downloaded JPEG?",
        answer:
          "Use our built-in Canvas PNG salvage button on partially decoded JPEGs to export the visible image as a clean, standard PNG that Photoshop can open immediately.",
      },
      {
        question: "Can I batch-fix multiple JPEGs from an SD card?",
        answer:
          "Yes. Drop multiple JPEGs at once and download all repaired photos in a single ZIP archive without uploading any files.",
      },
      PRIVACY_FAQ("JPEG photo"),
    ],
    relatedGuides: [
      "jpeg-invalid-marker",
      "windows-photos-unsupported-file-format",
      "png-crc-error",
    ],
  },
  {
    slug: "windows-photos-unsupported-file-format",
    formatSlug: "webp",
    alsoAppliesTo: ["jpeg", "png"],
    headline: "Fix Windows Photos 'It Looks Like We Don't Support This File Format'",
    metaTitle: "Fix Windows Photos 'Don't Support This File Format' - RepairAnyFile",
    metaDescription:
      "Fix WebP, JPEG, and PNG images with Windows Photos unsupported file format errors by repairing RIFF, SOI, and chunk headers locally in your browser.",
    symptom:
      "Windows Photos opens a black screen with 'It looks like we don't support this file format' even though the file has a .webp, .jpg, or .png extension and a normal file size.",
    intro:
      "When a WebP file has a broken `RIFF`/`WEBP` header, odd chunk padding mismatch, or truncated `EXIF` chunk—or when a JPEG/PNG has a wrong extension or damaged signature—Windows Photos reports an unsupported format error instead of a corruption message. Fixing the container header and chunk alignment restores compatibility immediately.",
    howWeFixIt:
      "RepairAnyFile detects the true binary format from magic bytes, repairs `RIFF` chunk sizes and odd-byte padding in WebP (or `SOI`/PNG signature headers), and verifies the output decodes cleanly in your browser with zero server uploads. Even if a messaging app saved a WebP image with a `.jpg` filename, the engine handles it accurately.",
    causes: [
      "A `.webp` image saved with a `.jpg` or `.png` extension by a chat app, or with a truncated `RIFF` chunk size.",
      "Odd-length WebP subchunks missing the required `0x00` RIFF alignment pad byte, causing Windows Photos to abort.",
      "Truncated `EXIF` or `XMP` chunk appended at the end of an otherwise valid image.",
      "Damaged JPEG `FF D8` or PNG `89 50 4E 47` signature bytes from a broken download or SD card write.",
      "Leading junk bytes prepended before the `RIFF` or `SOI` header.",
    ],
    steps: [
      {
        title: "Drop the image file",
        detail:
          "Drop the `.webp`, `.jpg`, or `.png` file above—even if its extension is wrong, the WASM detector inspects leading magic bytes first.",
      },
      {
        title: "Repair container & chunk alignment",
        detail:
          "For WebP, RepairAnyFile clamps chunk sizes, inserts missing `0x00` RIFF padding bytes, and recalculates the total `RIFF` length. For JPEG and PNG, it restores signatures, markers, and CRC32 checksums.",
      },
      {
        title: "Check real format if extension was wrong",
        detail:
          "If a messaging app saved a WebP image as `.jpg`, you can also use `/tools/file-identifier` to download it with its true `.webp` extension.",
      },
      {
        title: "Preview and download",
        detail:
          "Confirm the image renders cleanly in the preview panel and download the repaired file to open in Windows Photos.",
      },
    ],
    cannotRecover: [
      "Files whose `VP8`/`VP8L` bitstream or `IDAT` pixel data is completely overwritten with zeros or random bytes, leaving no decodable image blocks.",
      "Unsupported proprietary RAW camera formats (.cr3, .nef, .arw) outside our 28 supported formats.",
      "HEIC/AVIF files that require vendor decoders not included in the container repair engine.",
    ],
    faqs: [
      {
        question: "Why does Windows Photos say unsupported format for a .jpg file?",
        answer:
          "Often the file is actually a WebP or PNG saved with a `.jpg` extension by a messaging app, or its leading magic bytes were corrupted. Use our Magic Bytes Identifier tool (`/tools/file-identifier`) to check the true format.",
      },
      {
        question: "Does WebP repair preserve transparency (alpha channel)?",
        answer:
          "Yes. Container chunk alignment and RIFF size fixes leave the underlying `VP8L` or `ALPH` pixel data completely untouched.",
      },
      {
        question: "Can I convert a partially repaired image to PNG?",
        answer:
          "Yes. If the browser decodes part of the image, the Preview panel offers a 1-click PNG export so you can open it anywhere.",
      },
      PRIVACY_FAQ("image"),
    ],
    relatedGuides: [
      "jpeg-invalid-marker",
      "png-crc-error",
      "photoshop-invalid-jpeg-marker",
    ],
  },
  {
    slug: "png-idat-decompression-error",
    formatSlug: "png",
    headline: "Fix PNG 'IDAT Decompression Error' & Zlib Stream Corruption",
    metaTitle: "Fix PNG IDAT Zlib Decompression Error (No Upload) - RepairAnyFile",
    metaDescription:
      "Repair PNG images failing with IDAT zlib header or CRC32 errors locally in your browser. Fixes IHDR/IDAT chunk CRCs, zlib headers, and missing IEND.",
    symptom:
      "Image viewers, browsers, or Python/PIL fail on a PNG with 'IDAT: invalid stored block lengths', 'zlib decompression error', or 'broken data stream' before rendering the image.",
    intro:
      "PNG pixel data is stored across one or more `IDAT` chunks compressed with a zlib stream (`CMF`/`FLG` header bytes like `0x78 0x9C`). If the 8-byte PNG signature, `IHDR` CRC, `IDAT` zlib header, or trailing `IEND` chunk is corrupted, decoders refuse to render the image and abort with zlib decompression or CRC errors even when the image rows are intact. Fixing those chunk headers and recalculating CRC32 checksums restores decoding without re-encoding pixels.",
    howWeFixIt:
      "RepairAnyFile restores truncated 8-byte PNG signatures, repairs invalid `IDAT` zlib headers (`0x78 0x9C`), recomputes IEEE CRC32 checksums on every chunk, trims garbage after `IEND`, and appends a valid `IEND` trailer—all inside local WebAssembly. Truncated PNGs whose upper rows still decode can also be exported cleanly via Canvas.",
    causes: [
      "HTTP or FTP transfer in ASCII mode mangled `0x0D 0x0A` bytes inside the 8-byte PNG signature or `IDAT` stream.",
      "Corrupted 2-byte zlib `CMF`/`FLG` header at the start of the first `IDAT` chunk (`0x78 0x9C`).",
      "Zeroed or mismatched 4-byte CRC32 checksums on `IHDR` or `IDAT` after metadata editing.",
      "Missing `IEND` chunk at the end of a truncated download or trailing junk bytes appended after `IEND`.",
      "Incorrect chunk length fields in `tEXt` or `eXIf` metadata chunks.",
    ],
    steps: [
      {
        title: "Drop the broken PNG",
        detail:
          "Drop the `.png` file above. The Rust/WASM PNG engine parses every chunk (`IHDR`, `PLTE`, `IDAT`, `IEND`) from byte 0 without uploading your image.",
      },
      {
        title: "Repair signature, zlib header & CRCs",
        detail:
          "Truncated 8-byte signatures and damaged `IDAT` zlib headers (`0x78 0x9C`) are patched, invalid chunk CRCs are recalculated, and missing `IEND` trailers are appended automatically.",
      },
      {
        title: "Verify pixel decoding in browser",
        detail:
          "The browser image decoder tests the repaired PNG immediately so you can see the result right away.",
      },
      {
        title: "Check visual preview & salvage if truncated",
        detail:
          "If the PNG stops mid-image, the browser Canvas salvage option exports all decoded rows into a fresh, valid PNG.",
      },
    ],
    cannotRecover: [
      "PNGs with `IHDR` width or height set to `0` or completely missing `IDAT` pixel chunks, because no pixel rows exist to decode.",
      "Corrupted deflate compressed bits deep inside the middle of an `IDAT` chunk (though rows above the break can often be Canvas-salvaged into a clean PNG).",
      "Zeroed-out PNG files that contain no valid image chunks or `IHDR` metadata.",
    ],
    faqs: [
      {
        question: "Can PNG chunk CRC32 errors be fixed without losing pixels?",
        answer:
          "Yes, when only the CRC32 trailer or `IDAT` zlib header bytes were damaged, recomputing the checksum restores the exact original pixels losslessly.",
      },
      {
        question: "What if bytes after IEND were appended by malware or a broken uploader?",
        answer:
          "RepairAnyFile detects and trims trailing garbage bytes after the `IEND` chunk cleanly so strict decoders stop rejecting the file.",
      },
      {
        question: "Can partially downloaded PNGs still be saved?",
        answer:
          "Yes. After container repair, if the browser decodes the top rows of a truncated PNG, you can export the visible portion via Canvas PNG salvage.",
      },
      PRIVACY_FAQ("PNG image"),
    ],
    relatedGuides: [
      "png-crc-error",
      "windows-photos-unsupported-file-format",
      "gif-image-truncated-before-trailer",
    ],
  },
  {
    slug: "gif-image-truncated-before-trailer",
    formatSlug: "gif",
    headline: "Fix Truncated GIF Images & Corrupted GIF89a Headers",
    metaTitle: "Fix Corrupted or Truncated GIF File (No Upload) - RepairAnyFile",
    metaDescription:
      "Repair GIF images with damaged GIF87a/GIF89a headers or missing 0x3B trailer bytes locally in your browser with zero file uploads.",
    symptom:
      "A GIF animation or image fails to load, freezes on the first frame, or triggers 'unexpected end of file' or 'corrupt image' in web browsers, Photoshop, and desktop image viewers.",
    intro:
      "Every GIF begins with a 6-byte `GIF87a` or `GIF89a` signature and must terminate with a single `0x3B` (`;`) trailer byte. When a download cuts short, a messaging app drops the final packet, or a header byte is overwritten, viewers and editors reject the whole file or freeze instead of playing the intact frames. Restoring the 6-byte header and appending the missing `0x3B` trailer allows every complete frame before the truncation point to animate cleanly again.",
    howWeFixIt:
      "RepairAnyFile validates and restores the `GIF89a` signature when damaged and appends the missing `0x3B` trailer byte (streaming files over 25 MB in constant memory via `File.slice()`), letting browsers and editors render every intact frame. Because streaming edge-patching only reads the head and tail of large GIFs, even multi-hundred-megabyte animations repair in milliseconds without exhausting RAM.",
    causes: [
      "Browser or messaging app interrupted a GIF download before the final `0x3B` trailer byte arrived.",
      "Corrupted first 6 bytes (`GIF89a` or `GIF87a`) from storage, email encoding, or copy errors.",
      "Trailing junk bytes appended after the `0x3B` trailer causing strict parsers to fail.",
      "Truncated animation loop where the final image block was cut off mid-write.",
    ],
    steps: [
      {
        title: "Keep a copy of the original GIF",
        detail:
          "Save a backup of the broken `.gif` on your drive before testing repairs so you never lose the raw animation frames.",
      },
      {
        title: "Drop the corrupted GIF",
        detail:
          "Drop any `.gif` file above—large animated GIFs over 25 MB stream cleanly via `File.slice()` in constant memory without uploading.",
      },
      {
        title: "Restore header & 0x3B trailer",
        detail:
          "The engine repairs a damaged `GIF89a` signature, trims trailing junk bytes if needed, and appends a valid `0x3B` terminator.",
      },
      {
        title: "Verify playback in the browser preview",
        detail:
          "Check that the repaired GIF animates and decodes cleanly in the preview panel, or inspect the exact patched header and trailer bytes in `/tools/hex-diff`.",
      },
      {
        title: "Download the clean GIF",
        detail:
          "Save the repaired `.gif` copy to your device while keeping your original file untouched on disk.",
      },
    ],
    cannotRecover: [
      "Animated frames located beyond the truncation point in a cut-off file—playback stops cleanly at the last complete frame rather than crashing.",
      "Zeroed-out LZW image data blocks inside the middle of a frame that cannot be decompressed.",
      "Files whose Logical Screen Descriptor width and height are both zeroed out, preventing viewers from allocating a canvas.",
    ],
    faqs: [
      {
        question: "Will repairing a truncated GIF keep all surviving animation frames?",
        answer:
          "Yes. Appending the `0x3B` trailer lets browsers and editors play every complete frame present before the cut without re-encoding.",
      },
      {
        question: "Does this work for large animated GIFs?",
        answer:
          "Yes. GIFs over 25 MB use streaming edge-patching so they patch in constant memory without exhausting browser RAM.",
      },
      {
        question: "Can I inspect the exact bytes patched in the GIF header or trailer?",
        answer:
          "Yes—drop the GIF into our Corrupted vs. Repaired Hex Diff tool (`/tools/hex-diff`) to see the exact hex bytes modified.",
      },
      PRIVACY_FAQ("GIF image"),
    ],
    relatedGuides: [
      "png-crc-error",
      "png-idat-decompression-error",
      "windows-photos-unsupported-file-format",
    ],
  },
  {
    slug: "tiff-bad-magic-number-ifd-error",
    formatSlug: "tiff",
    headline: "Fix TIFF 'Not a TIFF File / Bad Magic Number' & Broken IFD Offsets",
    metaTitle: "Fix Corrupted TIFF Header & IFD Offset Error - RepairAnyFile",
    metaDescription:
      "Repair TIFF files with corrupted II*/MM* magic headers or out-of-bounds IFD offsets locally in your browser using WebAssembly.",
    symptom:
      "Photoshop, Preview, or libtiff tools fail with 'Not a TIFF or MDI file, bad magic number' or hang indefinitely on an out-of-bounds Image File Directory (IFD) pointer.",
    intro:
      "TIFF files start with a 4-byte endianness & magic header (`49 49 2A 00` for little-endian or `4D 4D 00 2A` for big-endian) followed by an offset to the first Image File Directory (IFD). Corrupting the magic bytes or leaving a dangling next-IFD pointer prevents Photoshop, Preview, and libtiff from opening the image—or worse, traps readers in an out-of-bounds IFD seek. Restoring the endian header and capping the IFD chain recovers intact scanned pages cleanly.",
    howWeFixIt:
      "RepairAnyFile restores valid `II*\\0` / `MM\\0*` magic headers and clamps or terminates out-of-bounds `next_ifd` directory pointers so compliant decoders can read all intact pages safely inside your browser. Removing looping or out-of-bounds IFD links prevents Photoshop and libtiff from hanging or aborting before reading page 1.",
    causes: [
      "Scanner, medical imaging, or GIS export crashed before writing the final IFD terminator (`0x00000000`).",
      "Corrupted first 4 header bytes breaking the little-endian `49 49 2A 00` or big-endian `4D 4D 00 2A` signature.",
      "Multi-page TIFF truncated mid-directory leaving an invalid `next_ifd` offset pointing past the end of the file.",
      "File transfer or storage error shifted or zeroed the IFD0 offset at bytes 4–7.",
    ],
    steps: [
      {
        title: "Keep a backup of the original TIFF",
        detail:
          "Save a copy of the unreadable `.tif` or `.tiff` file before running any desktop batch converter or metadata editor.",
      },
      {
        title: "Drop the TIFF file locally",
        detail:
          "Select your `.tif` or `.tiff` file above. All header and IFD inspection stays 100% inside your browser with zero server uploads.",
      },
      {
        title: "Inspect structure if needed",
        detail:
          "You can also check the byte offsets and IFD chain in `/inspect` to see which directory entries and image strips are intact.",
      },
      {
        title: "Repair header & IFD chain",
        detail:
          "The Rust TIFF fixer validates the `II*\\0` / `MM\\0*` byte-order mark and terminates any out-of-bounds `next_ifd` pointers so readers don't seek past EOF.",
      },
      {
        title: "Download and open in your TIFF viewer",
        detail:
          "Save the repaired TIFF and open it in Photoshop, Preview, GIMP, or ImageMagick to verify every intact page.",
      },
    ],
    cannotRecover: [
      "TIFFs whose compressed LZW, JPEG, or Deflate strip/tile data is zeroed out or missing from the file.",
      "BigTIFF (>4 GB) files exceeding browser memory limits.",
      "Proprietary RAW camera formats (.nef, .cr2, .dng) that wrap custom vendor tags inside a TIFF container—convert or inspect them with vendor tools.",
    ],
    faqs: [
      {
        question: "Why won't my browser preview a 16-bit or CMYK TIFF?",
        answer:
          "Most web browsers do not natively render TIFF in `<img>` tags. Download the repaired TIFF and open it in Photoshop, Preview, or GIMP to view the image.",
      },
      {
        question: "Does TIFF repair alter image compression or color profile?",
        answer:
          "No. Only the container magic header and IFD directory pointers are patched; pixel strips, tiles, and ICC profiles stay untouched.",
      },
      {
        question: "Can this fix multi-page scanned TIFF documents?",
        answer:
          "Yes. Terminating broken trailing `next_ifd` pointers lets viewers open every intact page recorded before the corruption.",
      },
      PRIVACY_FAQ("TIFF image"),
    ],
    relatedGuides: [
      "photoshop-invalid-jpeg-marker",
      "bmp-ico-invalid-header",
      "png-crc-error",
    ],
  },
  {
    slug: "bmp-ico-invalid-header",
    formatSlug: "bmp",
    alsoAppliesTo: ["ico"],
    headline: "Fix Invalid BMP Bitmap Header & Corrupted ICO Directory",
    metaTitle: "Fix Corrupted BMP Header & ICO Directory (No Upload) - RepairAnyFile",
    metaDescription:
      "Repair BMP files with corrupted BM/bfSize headers and Windows ICO files with wrong icon directory byte counts locally in your browser.",
    symptom:
      "Windows or an image editor reports 'Invalid Bitmap File' for a `.bmp` or refuses to load a `.ico` favicon/icon resource due to mismatched header sizes or out-of-bounds icon directory offsets.",
    intro:
      "BMP files rely on an exact `BM` (`0x42 0x4D`) signature and a 32-bit `bfSize` field matching the total file length, while Windows `.ico` files store an `ICONDIR` header where each entry's `dwBytesInRes` and `dwImageOffset` must stay within file bounds. When an export truncates or header bytes are damaged, viewers reject the whole bitmap or icon even when the underlying pixel buffer is intact. Recomputing `bfSize` and clamping `ICONDIR` bounds restores compatibility immediately.",
    howWeFixIt:
      "RepairAnyFile restores `BM` signatures and recalculates `bfSize` on BMPs (streaming files >25 MB in constant memory), and repairs `ICONDIR` reserved fields and out-of-bounds entry sizes on ICO files locally in WebAssembly. Once the header length matches the actual file size on disk, Windows Photos, browsers, and favicon tools can render the intact pixel data immediately.",
    causes: [
      "Truncated bitmap export leaving `bfSize` larger than the actual file on disk.",
      "Corrupted `0x42 0x4D` (`BM`) signature bytes at offset 0 preventing Windows from recognizing the bitmap.",
      "Malformed `ICONDIR` entry offsets or byte sizes (`dwBytesInRes`) in a generated `.ico` favicon.",
      "Multi-icon `.ico` file where one entry's `dwImageOffset` points past EOF.",
    ],
    steps: [
      {
        title: "Keep an untouched backup copy",
        detail:
          "Duplicate your broken `.bmp` or `.ico` into another folder before testing edits so the original pixel bytes remain completely safe.",
      },
      {
        title: "Drop the BMP or ICO file",
        detail:
          "Drop the `.bmp` or `.ico` file above—no upload required. Large BMPs over 25 MB stream cleanly via `File.slice()` in constant memory.",
      },
      {
        title: "Recalculate header & directory bounds",
        detail:
          "The engine patches `BM` and `bfSize` for BMP, or validates `ICONDIR` reserved fields and `dwBytesInRes` entry sizes for ICO.",
      },
      {
        title: "Verify in browser preview",
        detail:
          "Confirm the repaired bitmap or icon renders properly in the preview panel with transparency support before downloading.",
      },
      {
        title: "Download the clean file",
        detail:
          "Save the fixed `.bmp` or `.ico` and open it in your image editor, Windows Explorer, or website build.",
      },
    ],
    cannotRecover: [
      "BMP or ICO files whose DIB pixel array is zeroed out or completely missing from the file, leaving no image rows to render.",
      "Files whose `BITMAPINFOHEADER` width or height is corrupted to `0`, preventing viewers from allocating an image buffer.",
      "PNG-compressed ICO entries whose internal PNG `IDAT` stream was destroyed or zeroed out during a failed save.",
      "Corrupted OS/2 BMP v1 headers that use legacy 12-byte `BITMAPCOREHEADER` structures instead of standard Windows DIB headers.",
    ],
    faqs: [
      {
        question: "Can this fix a 100 MB uncompressed BMP?",
        answer:
          "Yes. BMP files larger than 25 MB are patched using streaming `File.slice()` in constant memory without loading the full bitmap into RAM.",
      },
      {
        question: "Does ICO repair support multi-size favicons?",
        answer:
          "Yes. It validates and clamps each directory entry inside multi-icon `.ico` files so browsers and Windows Explorer can load intact sizes.",
      },
      {
        question: "Are my BMP or ICO files uploaded to a server?",
        answer:
          "Never. All header patching and browser preview verification run locally in WebAssembly.",
      },
      PRIVACY_FAQ("BMP/ICO image"),
    ],
    relatedGuides: [
      "tiff-bad-magic-number-ifd-error",
      "png-crc-error",
      "windows-photos-unsupported-file-format",
    ],
  },
  {
    slug: "powerpoint-found-problem-with-content",
    formatSlug: "pptx",
    alsoAppliesTo: ["xlsx", "docx", "zip"],
    headline: "Fix 'PowerPoint Found a Problem with Content' in PPTX Files",
    metaTitle: "Fix PowerPoint Found a Problem With Content (PPTX) - RepairAnyFile",
    metaDescription:
      "Fix corrupted PPTX presentations locally in your browser by rebuilding missing ZIP Central Directories and salvaging intact slides and media.",
    symptom:
      "Microsoft PowerPoint shows 'PowerPoint found a problem with content in presentation.pptx. PowerPoint can attempt to repair the presentation' and then fails to recover any slides.",
    intro:
      "A `.pptx` file is a ZIP archive containing `ppt/slides/*.xml`, `[Content_Types].xml`, and embedded images/media. When a USB drive is pulled early, PowerPoint crashes during save, or an email attachment cuts off, the trailing ZIP Central Directory is lost, causing PowerPoint to fail before it ever reads the surviving slides. Because each slide XML and media file has its own `PK\\x03\\x04` local header, carving the archive from byte 0 recovers your presentation without uploading confidential slides.",
    howWeFixIt:
      "RepairAnyFile scans the `.pptx` for intact `PK\\x03\\x04` local file headers, handles bit-3 data descriptors, and writes a fresh Central Directory + EOCD record—or lets you extract individual slides and images via our ZIP Salvage tool locally. Rebuilding the trailing ZIP directory makes PowerPoint recognize the archive immediately so it can recover surviving slide XML.",
    causes: [
      "PowerPoint crashed or the laptop slept/shut down while saving to a USB stick or network share.",
      "Email attachment or cloud download truncated the end of the `.pptx` archive before the Central Directory arrived.",
      "Missing or mismatched End of Central Directory (EOCD) record (`PK\\x05\\x06`) at the tail of the file.",
      "Cloud sync conflict wrote a partial `.pptx` ZIP container.",
    ],
    steps: [
      {
        title: "Keep a backup of the broken PPTX",
        detail:
          "Copy the original `.pptx` file into a separate backup folder before running any desktop repair wizard so you never lose surviving slide XML.",
      },
      {
        title: "Drop the broken PPTX locally",
        detail:
          "Your confidential slide deck never leaves your browser—all ZIP carving runs locally in WebAssembly.",
      },
      {
        title: "Rebuild the PPTX ZIP structure",
        detail:
          "RepairAnyFile scans from byte 0, handles bit-3 data descriptors, and reconstructs the Central Directory and EOCD from surviving local headers automatically.",
      },
      {
        title: "Open in PowerPoint or salvage embedded media",
        detail:
          "Download the repaired `.pptx` and open it in PowerPoint (accept PowerPoint's prompt if an XML tag needs cleanup), or extract embedded images and slide XML directly with `/tools/zip-salvage`.",
      },
    ],
    cannotRecover: [
      "Password-protected or DRM-encrypted PPTX presentations where the ZIP entries are encrypted and cannot be parsed without credentials.",
      "Slides whose compressed deflate streams were overwritten with zeros or random disk sectors.",
      "Legacy binary `.ppt` (Office 97–2003 OLE2) files that do not use the modern OpenXML ZIP container.",
      "Decks exceeding safe browser memory limits (512 MB desktop / 150 MB mobile); split or extract media via desktop ZIP tools if larger.",
    ],
    faqs: [
      {
        question: "Can I extract just the photos from a broken PowerPoint file?",
        answer:
          "Yes! Open our Damaged ZIP & Office Entry Extractor tool (`/tools/zip-salvage`) to download individual images from `ppt/media/` even if PowerPoint refuses to open the deck.",
      },
      {
        question: "Does this keep my confidential business slides private?",
        answer:
          "Yes. Zero bytes are uploaded—everything runs locally in WebAssembly inside your browser tab.",
      },
      {
        question: "What if PowerPoint still asks to repair after opening the fixed PPTX?",
        answer:
          "Click Repair in PowerPoint—once our engine restores the ZIP Central Directory, PowerPoint can usually parse and clean up any truncated XML slide tags automatically.",
      },
      PRIVACY_FAQ("PowerPoint presentation"),
    ],
    relatedGuides: [
      "excel-cannot-open-file-format-not-valid",
      "docx-word-experienced-error-trying-to-open",
      "zip-end-of-central-directory-not-found",
    ],
  },
  {
    slug: "csv-garbled-encoding-unclosed-quotes",
    formatSlug: "csv",
    headline: "Fix Broken CSV Files: Unclosed Quotes, NUL Bytes & Truncated Rows",
    metaTitle: "Fix Broken CSV Unclosed Quotes & NUL Bytes (No Upload) - RepairAnyFile",
    metaDescription:
      "Repair corrupted CSV exports locally in your browser. Closes dangling quotes, strips NUL bytes, and cleans truncated rows without uploading sensitive data.",
    symptom:
      "Excel, Python pandas, PostgreSQL, or a database importer fails on a CSV with 'EOF inside string starting at row...', 'NUL character in input', or merged and shifted columns across rows.",
    intro:
      "CSV exports frequently break when a process crashes mid-write (leaving an unclosed double quote `\"` on the final row) or writes `0x00` NUL bytes that crash Python's `csv` module, pandas, and SQL loaders. Because a single unclosed quote turns the rest of the file into one giant broken string, databases and spreadsheets reject the entire import. Fixing those bytes locally avoids uploading sensitive customer or financial spreadsheets to random online tools.",
    howWeFixIt:
      "RepairAnyFile strips `0x00` NUL bytes, detects dangling odd quote counts across the file, closes the unclosed quote cleanly at EOF, and preserves valid multi-line quoted fields—all in local WebAssembly. You can also preview the parsed table rows directly in the browser or open `/tools/data-validator` to inspect and copy the cleaned CSV output.",
    causes: [
      "Export script or database dump crashed mid-row leaving an unclosed `\"` field on the final line.",
      "Storage corruption or binary concatenation introduced `0x00` NUL bytes that break Python and SQL CSV parsers.",
      "Truncated download cut off the last line of a large CSV export mid-quote.",
      "Mixed line endings or BOM artifacts near the start of the export.",
    ],
    steps: [
      {
        title: "Keep a backup of the raw CSV export",
        detail:
          "Duplicate the broken `.csv` file before opening it in Excel—Excel can silently reformat dates or strip leading zeros if you save over a malformed file.",
      },
      {
        title: "Drop the broken CSV locally",
        detail:
          "Select the `.csv` file above—sensitive customer, CRM, or financial rows stay strictly in your browser with zero uploads.",
      },
      {
        title: "Strip NUL bytes & balance quotes",
        detail:
          "The Rust CSV fixer removes `0x00` NUL bytes and closes any dangling quote at EOF cleanly without flattening valid multi-line quoted fields.",
      },
      {
        title: "Preview rows in browser",
        detail:
          "Inspect the repaired table preview right in the browser (or use `/tools/data-validator`) to confirm columns align cleanly.",
      },
      {
        title: "Download the clean CSV",
        detail:
          "Save the fixed `.csv` and import it cleanly into Excel, Google Sheets, Python pandas, or PostgreSQL without delimiter errors.",
      },
    ],
    cannotRecover: [
      "Rows that were truncated before being written to disk by the exporting process or database query.",
      "Semantic delimiter confusion where unquoted commas or tabs exist inside plain text fields across multiple columns.",
      "Binary `.xlsx` spreadsheets renamed to `.csv` (use `/repair/xlsx` for Excel workbooks instead).",
      "Mojibake character corruption where an upstream database already exported invalid UTF-8 replacement characters instead of original text.",
    ],
    faqs: [
      {
        question: "Will this break valid multi-line quoted cells in my CSV?",
        answer:
          "No. Our Rust CSV parser tracks quote state across lines so valid multi-line cells remain completely intact.",
      },
      {
        question: "Is it safe for sensitive customer or financial CSVs?",
        answer:
          "Yes—100% client-side WebAssembly with zero server uploads, making it safe for PII and internal exports.",
      },
      {
        question: "Can I preview the cleaned CSV rows before downloading?",
        answer:
          "Yes. Both the main dropzone and our JSON/XML/CSV Validator tool (`/tools/data-validator`) render a clean table preview right in your browser.",
      },
      PRIVACY_FAQ("CSV file"),
    ],
    relatedGuides: [
      "json-unexpected-end-of-json-input",
      "excel-cannot-open-file-format-not-valid",
      "sqlite-database-disk-image-is-malformed",
    ],
  },
  {
    slug: "xml-svg-parsing-error-mismatched-tag",
    formatSlug: "xml",
    alsoAppliesTo: ["svg"],
    headline: "Fix XML & SVG 'Parsing Error: Premature End of Data / Unclosed Tag'",
    metaTitle: "Fix XML & SVG Parsing Error Unclosed Tag (No Upload) - RepairAnyFile",
    metaDescription:
      "Repair malformed XML and SVG files locally in your browser. Strips NUL bytes and closes truncated or unclosed tags without uploading data.",
    symptom:
      "Browsers, Illustrator, Figma, or XML parsers fail with 'XML Parsing Error: no root element found / premature end of data in tag' or 'unclosed token' and refuse to render the document.",
    intro:
      "XML and SVG files require every opened tag (`<g>`, `<svg>`, `<row>`) to have a matching closing tag (`</g>`, `</svg>`, `</row>`) and forbid `0x00` NUL bytes. A truncated write leaves open tags on the stack and breaks the entire document in browsers, Illustrator, and XML parsers, hiding all intact vector shapes or config entries written before the cut. Stripping NUL bytes and balancing the open tag stack restores valid XML parsing locally.",
    howWeFixIt:
      "RepairAnyFile strips invalid NUL bytes, tracks the open tag stack from top to bottom, and appends the exact missing closing tags in reverse order so XML parsers and browsers can render the file locally. You can also validate, inspect, and copy the repaired markup directly in `/tools/data-validator` without pasting confidential configs online.",
    causes: [
      "Truncated SVG vector export from Figma, Illustrator, or Inkscape missing its closing `</svg>` tag.",
      "Application log or XML data dump cut off before writing `</root>` or nested closing tags.",
      "NUL (`0x00`) bytes injected by disk or buffer corruption causing XML parsers to reject the entire file.",
      "Interrupted API response or download that stopped mid-element.",
    ],
    steps: [
      {
        title: "Keep a backup of the broken XML or SVG",
        detail:
          "Save an untouched copy of your original `.xml` or `.svg` file before editing so you can compare tags or inspect raw offsets anytime.",
      },
      {
        title: "Drop the broken XML or SVG",
        detail:
          "Drop the `.xml` or `.svg` file above. All parsing happens in local WebAssembly with zero server uploads.",
      },
      {
        title: "Strip NUL bytes & close open tags",
        detail:
          "The engine removes illegal `0x00` control bytes, walks the open element stack, and closes any unclosed tags in reverse order.",
      },
      {
        title: "Preview SVG or XML output",
        detail:
          "Verify the SVG renders cleanly (with checkerboard backdrop for transparency) or inspect the XML tree in `/tools/data-validator`.",
      },
      {
        title: "Download the valid file",
        detail:
          "Save the repaired `.xml` or `.svg` file for Figma, Illustrator, browsers, or your backend config without exposing internal markup.",
      },
    ],
    cannotRecover: [
      "Elements truncated after the cut-off point in an incomplete export—only tags written before the truncation survive.",
      "Binary garbage replacing the XML declaration and root tags at the start of the document.",
      "Deep semantic schema mismatches where required application attributes or namespaces are missing.",
      "Encoded binary formats such as `.svgz` (gzip-compressed SVG) that must be decompressed before XML tag balancing.",
    ],
    faqs: [
      {
        question: "Can I preview a repaired SVG right in the browser?",
        answer:
          "Yes. Repaired SVGs render in the preview panel with a transparency checkerboard so you can verify vector paths immediately.",
      },
      {
        question: "Does this also work on XML configuration files and RSS feeds?",
        answer:
          "Yes, any UTF-8 XML document with truncated trailing tags or NUL bytes can be repaired locally without uploading config secrets.",
      },
      {
        question: "Can I copy the repaired XML output directly?",
        answer:
          "Yes—our Data Validator tool (`/tools/data-validator`) lets you inspect and copy clean XML/JSON/CSV in one click.",
      },
      PRIVACY_FAQ("XML/SVG file"),
    ],
    relatedGuides: [
      "json-unexpected-end-of-json-input",
      "csv-garbled-encoding-unclosed-quotes",
      "docx-word-experienced-error-trying-to-open",
    ],
  },
  {
    slug: "zip-unexpected-end-of-archive",
    formatSlug: "zip",
    alsoAppliesTo: ["xlsx", "docx", "pptx"],
    headline: "Fix 7-Zip & WinRAR 'Unexpected End of Archive' on ZIP Files",
    metaTitle: "Fix WinRAR & 7-Zip \"Unexpected End of Archive\" (Free) - RepairAnyFile",
    metaDescription:
      "Fix WinRAR & 7-Zip \"Unexpected end of archive\" errors on truncated ZIP files free in your browser. Rebuilds directory locally—zero uploads.",
    symptom:
      "7-Zip, WinRAR, or Windows Explorer fails with 'Unexpected end of archive' or 'Cannot open file as archive' on a `.zip` file whose download or write stopped near the end.",
    intro:
      "When a ZIP download stops at 98% or a large archive is truncated, the trailing Central Directory and End of Central Directory (EOCD) record are missing. Standard extractors only look at the end of the file and refuse to list any of the intact files inside—even though 98% of the compressed entries are sitting intact at the start of the archive. Scanning from byte 0 for `PK\\x03\\x04` local headers lets you rebuild the directory or extract healthy files one by one.",
    howWeFixIt:
      "RepairAnyFile scans from byte 0 for every intact `PK\\x03\\x04` local header, supports bit-3 data descriptors (`PK\\x07\\x08`), and synthesizes a new Central Directory + EOCD—or lets you extract healthy entries one by one locally. Even when the final 1–2% of a download is missing, carving earlier local headers restores access to all intact files inside the archive.",
    causes: [
      "Browser or curl download interrupted near the end of a large ZIP, losing the trailing index.",
      "ZIP writer crashed or ran out of disk space before appending the Central Directory.",
      "Corrupted EOCD signature (`PK\\x05\\x06`) or comment length mismatch at the end of the file.",
      "USB drive ejected early while copying a multi-file archive.",
    ],
    steps: [
      {
        title: "Drop the incomplete ZIP",
        detail:
          "Select the `.zip` file above (up to 512 MB desktop / 150 MB mobile). All archive carving runs locally in your browser.",
      },
      {
        title: "Carve local headers & rebuild index",
        detail:
          "The Rust ZIP carver scans for every `PK\\x03\\x04` entry, handles bit-3 data descriptors (`PK\\x07\\x08`), and writes a valid Central Directory + EOCD.",
      },
      {
        title: "Or extract individual healthy files",
        detail:
          "If one large entry inside the ZIP is corrupted, open `/tools/zip-salvage` to browse and extract every intact file individually.",
      },
      {
        title: "Download & unzip with 7-Zip or Explorer",
        detail:
          "Save the rebuilt `.zip` and extract your recovered files safely using 7-Zip, WinRAR, macOS Archive Utility, or Windows Explorer.",
      },
    ],
    cannotRecover: [
      "Files whose own compressed deflate stream was cut off mid-entry before the entry's CRC32 could be completed.",
      "Encrypted ZIP entries without the original password—container rebuilding cannot decrypt AES or ZipCrypto payloads.",
      "Archives exceeding safe browser RAM limits (512 MB desktop / 150 MB mobile).",
      "Multi-part `.z01`/`.z02` split archives where one or more volume segments are missing.",
    ],
    faqs: [
      {
        question: "Can I extract healthy files from a broken ZIP without rebuilding the whole archive?",
        answer:
          "Yes! Try our Damaged ZIP & Office Entry Extractor (`/tools/zip-salvage`) to browse and download individual intact files directly in your browser.",
      },
      {
        question: "Why does 7-Zip say 'Unexpected end of archive' even when 99% downloaded?",
        answer:
          "Because the ZIP table of contents (Central Directory) sits in the last few kilobytes of the file; losing the final 1% hides all earlier entries.",
      },
      {
        question: "Does this support .xlsx, .docx, and .pptx archives too?",
        answer:
          "Yes—all modern Office formats are ZIP containers and work with both full archive repair and individual entry extraction.",
      },
      PRIVACY_FAQ("ZIP archive"),
    ],
    relatedGuides: [
      "zip-end-of-central-directory-not-found",
      "excel-cannot-open-file-format-not-valid",
      "docx-word-experienced-error-trying-to-open",
    ],
  },
  {
    slug: "vlc-avi-broken-index",
    formatSlug: "avi",
    headline: "Fix VLC 'This AVI File Is Broken' / Missing idx1 Index",
    metaTitle: "Fix VLC AVI Broken Index Error Free (No Upload) - RepairAnyFile",
    metaDescription:
      "Fix VLC 'This AVI file is broken. Seeking will not work correctly' by rebuilding missing or truncated idx1 indexes locally in your browser. Zero uploads.",
    symptom:
      "VLC pops up: 'Because this AVI file is broken or incomplete, seeking will not work correctly. Do you want to try to repair it?'—or scrubbing jumps straight back to the beginning of the video.",
    intro:
      "AVI (Audio Video Interleave) stores compressed video and audio frames sequentially inside a `LIST movi` chunk, followed by a master frame lookup table called `idx1` at the very end of the file. When a screen recorder, dashcam, CCTV DVR, or download cuts off before closing the file properly, the `RIFF` header size, the `movi` list size, and the `idx1` index table are left missing, zeroed, or truncated. Even when every single video frame is still sitting intact inside `movi`, media players cannot calculate timestamps or jump forward until that index is rebuilt. RepairAnyFile scans your AVI's `movi` media chunks locally in Rust and WebAssembly, fixes mismatched RIFF and `movi` lengths, and writes a fresh `idx1` table without uploading a single byte.",
    howWeFixIt:
      "The AVI repair engine in `repair-video` validates the 12-byte `RIFF`/`AVI ` header first and immediately checks for OpenDML multi-RIFF (`AVIX`) markers or files larger than 2 GB—refusing those safely so 32-bit `idx1` offsets can never corrupt a large recording. For standard AVI files, it walks `LIST movi` respecting RIFF two-byte word alignment, collects every valid video (`##dc`, `##db`) and audio (`##wb`) chunk along with its exact relative offset from the `movi` tag, recalculates the declared `RIFF` and `movi` chunk sizes, and appends a complete `idx1` chunk whenever the existing index is missing or shorter than the scanned chunks.",
    causes: [
      "A screen recorder, dashcam, or webcam capture app crashed or lost power before writing the closing `idx1` index chunk at the end of the file.",
      "An interrupted browser download, FTP transfer, or USB card removal cut off the final few kilobytes containing the `idx1` table.",
      "A CCTV or capture card wrote placeholder `0` values into the 32-bit `RIFF` or `LIST movi` size headers and exited without patching them.",
      "An older editing tool appended unindexed chunks or truncated `idx1` partway through a remux operation, leaving players unable to seek.",
      "A file larger than 2 GB used OpenDML (`AVIX`) extensions, which exceed standard 32-bit AVI `idx1` offset limits and require desktop FFmpeg.",
    ],
    steps: [
      {
        title: "Keep a backup copy of the original AVI",
        detail:
          "Before repairing any important dashcam or screen recording, copy the `.avi` to a safe folder so your original bytes remain untouched. RepairAnyFile never modifies files on disk automatically.",
      },
      {
        title: "Drop the broken AVI into the repair tool",
        detail:
          "Select your `.avi` file above. The browser checks for `RIFF`/`AVI ` headers and safely aborts if it detects OpenDML (`AVIX`) or a file larger than 2 GB so it will never corrupt 64-bit offsets.",
      },
      {
        title: "Scan movi chunks and rebuild idx1 locally",
        detail:
          "WebAssembly walks every `##dc`, `##db`, and `##wb` chunk inside `LIST movi`, repairs mismatched `RIFF` and `movi` sizes, and reconstructs a clean `idx1` index with accurate relative offsets.",
      },
      {
        title: "Download and verify seeking in VLC or mpv",
        detail:
          "Because Chrome, Safari, and Firefox do not play AVI natively, download the repaired file and open it in VLC, mpv, or Windows Media Player to confirm the seeking prompt is gone and scrubbing works smoothly.",
      },
    ],
    cannotRecover: [
      "OpenDML multi-RIFF (`AVIX`) AVI files or recordings larger than 2 GB—use `ffmpeg -i input.avi -c copy output.avi` on desktop to rebuild 64-bit indexes safely.",
      "Recordings where the actual compressed video/audio chunks inside `LIST movi` were overwritten with zeros or cut off before capture began.",
      "Files encoded with legacy or proprietary CCTV codecs that require a vendor-specific Windows decoder even after the container index is fixed.",
    ],
    faqs: [
      {
        question: "Should I let VLC rebuild the index temporarily or fix the file permanently?",
        answer:
          "VLC's built-in repair prompt only builds a temporary index in RAM—it resets every time you close VLC. Rebuilding `idx1` with RepairAnyFile writes a permanent, spec-compliant index directly into a new downloaded `.avi` copy.",
      },
      {
        question: "Why does RepairAnyFile refuse OpenDML (AVIX) or >2 GB AVI files?",
        answer:
          "Classic AVI `idx1` entries store 32-bit offsets. Writing 32-bit offsets onto a multi-RIFF OpenDML (`AVIX`) file over 2 GB can break seeking permanently, so our engine detects those files and stops safely instead of guessing.",
      },
      {
        question: "Is my dashcam or security camera video uploaded anywhere?",
        answer:
          "No. All AVI header checks, `movi` scanning, and `idx1` reconstruction run 100% locally in your browser via Rust and WebAssembly—zero bytes leave your device.",
      },
      PRIVACY_FAQ("AVI video"),
    ],
    relatedGuides: [
      "mp4-moov-atom-not-found",
      "wav-file-no-sound-header-corrupted",
    ],
  },
  {
    slug: "m4a-audio-wont-play",
    formatSlug: "m4a",
    headline: "Fix Corrupted M4A & M4B Audio Files That Won't Play",
    metaTitle: "Fix M4A Audio Won't Play Error Free (No Upload) - RepairAnyFile",
    metaDescription:
      "Fix corrupted M4A and M4B recordings from Voice Memos or Zoom that won't play or show 0:00 duration by repairing ftyp, mdat, and moov atoms locally.",
    symptom:
      "An iPhone Voice Memo, Zoom recording, podcast download, or `.m4b` audiobook fails to open in QuickTime, Apple Music, VLC, or Windows Media Player—often reporting 'This file isn't compatible' or 'moov atom not found'.",
    intro:
      "Many people assume `.m4a` and `.m4b` audio files work like MP3s, where you can slice anywhere into the file and hear sound. In reality, M4A and M4B are audio-only ISO Base Media File Format (ISOBMFF) containers—the exact same `ftyp`/`mdat`/`moov` atom tree used by MP4 video. If an iPhone runs out of battery during a Voice Memo, a recorder app crashes, or a download drops before finalizing metadata, the `mdat` box length can stay zeroed or the `moov` index atom can be left incomplete. RepairAnyFile inspects those ISOBMFF boxes locally in WebAssembly, repairs header and `mdat` lengths, supports reference-file `moov` reconstruction when needed, and renders an inline HTML5 `<audio>` preview so you can listen right away.",
    howWeFixIt:
      "Our `repair-core` detector recognizes `M4A `, `M4B `, and `M4P ` brands inside the `ftyp` header (while keeping HEIC photos strictly separated from audio/video logic). In `repair-video`, the ISOBMFF parser walks top-level atoms, repairs zeroed or mismatched `mdat` box sizes when an intact `moov` atom is present, preserves `M4A ` brand headers if rebuilding an `ftyp` atom, and lets you supply a healthy reference M4A/M4B recording from the same device and settings to reconstruct a missing `moov` index.",
    causes: [
      "A phone battery died, iOS closed Voice Memos unexpectedly, or a meeting recorder crashed before finalizing the `moov` metadata atom.",
      "An incomplete cloud sync (iCloud, Google Drive, Dropbox) or browser download truncated the trailing `moov` index box.",
      "An `mdat` audio data box was initialized with size `0` or a placeholder length during streaming and never patched at recording end.",
      "An SD card transfer error damaged the `ftyp` brand header or appended trailing garbage bytes after the last valid ISOBMFF box.",
      "A purchased `.m4p`/`.m4b` file uses Apple FairPlay DRM encryption rather than ordinary container corruption.",
    ],
    steps: [
      {
        title: "Keep the original M4A/M4B untouched",
        detail:
          "Save a backup copy of the broken voice memo or audiobook before attempting repairs. All processing runs in browser memory so your original file stays untouched on disk.",
      },
      {
        title: "Drop the M4A file into RepairAnyFile",
        detail:
          "Select your `.m4a` or `.m4b` file above. The engine identifies the `M4A `/`M4B ` `ftyp` brand automatically and parses the `mdat` and `moov` atom hierarchy locally.",
      },
      {
        title: "Use a reference file if moov is missing",
        detail:
          "If the report shows `mdat` audio data is intact but `moov` is missing, supply a short working `.m4a` recorded on the exact same app and sample rate to reconstruct the container index.",
      },
      {
        title: "Test inline audio playback and download",
        detail:
          "Use the built-in `<audio>` player preview to verify the repaired recording plays cleanly, then download your fixed `.m4a` file with zero uploads.",
      },
    ],
    cannotRecover: [
      "FairPlay or DRM-protected `.m4p` / `.m4b` files purchased from stores without authorized playback credentials.",
      "Recordings where the actual AAC or ALAC compressed frames inside `mdat` were wiped or overwritten with all zeros.",
      "Files missing `moov` when no matching healthy reference recording exists to supply codec parameters (ASC/esds).",
    ],
    faqs: [
      {
        question: "Why does my iPhone Voice Memo say 0:00 or refuse to play?",
        answer:
          "iPhone Voice Memos are `.m4a` ISOBMFF files. If recording stops abruptly, the app never updates the `moov` duration and sample table—even though the recorded AAC audio inside `mdat` may still be intact.",
      },
      {
        question: "Can I preview the repaired M4A audio in the browser?",
        answer:
          "Yes. RepairAnyFile displays an inline `<audio>` player for repaired `.m4a` files so you can confirm playback right in Chrome, Safari, Edge, or Firefox before downloading.",
      },
      {
        question: "Will this work on .m4b audiobooks?",
        answer:
          "Yes, unencrypted `.m4b` audiobooks share the exact same ISOBMFF container structure and are detected and repaired by the M4A engine.",
      },
      PRIVACY_FAQ("M4A audio recording"),
    ],
    relatedGuides: [
      "mp4-moov-atom-not-found",
      "wav-file-no-sound-header-corrupted",
    ],
  },
  {
    slug: "epub-corrupt-cannot-open",
    formatSlug: "epub",
    headline: "Fix Corrupted EPUB eBook That Won't Open in Calibre or Apple Books",
    metaTitle: "Fix Corrupt EPUB Cannot Open Free (No Upload) - RepairAnyFile",
    metaDescription:
      "Fix corrupted EPUB eBooks that fail in Calibre, Apple Books, or Kobo by rebuilding ZIP EOCD directories and checking mimetype and container.xml locally.",
    symptom:
      "Calibre throws `zipfile.BadZipFile: File is not a zip file`, Apple Books refuses to import the book, or EPUBCheck fails with `PKG-006: Mimetype file entry is missing or not the first file in the archive`.",
    intro:
      "Every `.epub` eBook is actually a ZIP archive with two strict structural requirements that ordinary ZIP files do not enforce. First, the very first entry inside the archive must be named `mimetype`, must be stored uncompressed (method 0) with zero extra-field padding, and must contain the exact 20-byte ASCII string `application/epub+zip`. Second, the archive must include `META-INF/container.xml` pointing readers to the book's OPF manifest. If an eBook download drops the final kilobytes—wiping out the ZIP End of Central Directory (EOCD)—or if someone manually unzips and re-zips a book with macOS Finder or Windows Explorer, eReaders immediately reject it. RepairAnyFile rebuilds the ZIP directory locally in WebAssembly and audits both EPUB spec rules transparently.",
    howWeFixIt:
      "Our `repair-sheet` EPUB engine reuses the same local-header (`PK\\x03\\x04`) carver and EOCD/Central Directory rebuilder proven on ZIP and Office (`DOCX`/`XLSX`/`PPTX`) archives, including bit-3 data descriptor handling. Once the ZIP container is verified or rebuilt, it inspects the entry list in order to confirm entry #1 is an uncompressed `mimetype` equal to `application/epub+zip` with no extra header bytes, and verifies that `META-INF/container.xml` exists inside the archive—flagging exact compliance errors if either rule is violated.",
    causes: [
      "An interrupted browser or cloud download cut off the trailing ZIP End of Central Directory (EOCD) record at the end of the `.epub` file.",
      "Manually extracting and re-zipping an `.epub` compressed the `mimetype` file or placed `META-INF/` or `__MACOSX/` ahead of `mimetype`.",
      "An eBook converter or editor inserted extra-field padding bytes into the `mimetype` local file header, tripping strict EPUBCheck validation.",
      "A sync error or partial copy removed or renamed `META-INF/container.xml`, leaving Calibre and Apple Books unable to find the book's chapters.",
      "Adobe ADEPT or proprietary store DRM prevents container readers from inspecting or modifying encrypted book contents.",
    ],
    steps: [
      {
        title: "Keep a backup copy of your original EPUB",
        detail:
          "Always preserve the original `.epub` before repairing it. RepairAnyFile processes every byte in browser memory and only saves a brand-new downloaded copy.",
      },
      {
        title: "Drop the broken EPUB into RepairAnyFile",
        detail:
          "Select the `.epub` above. Even if the extension was changed to `.bin` or `.zip`, our magic-byte detector recognizes the `application/epub+zip` `mimetype` header and routes it to the EPUB engine.",
      },
      {
        title: "Rebuild EOCD and review EPUB spec checks",
        detail:
          "The engine carves intact local ZIP entries, rebuilds the Central Directory and EOCD if missing, and reports whether `mimetype` (entry #1, uncompressed) and `META-INF/container.xml` pass validation.",
      },
      {
        title: "Download or extract individual chapters",
        detail:
          "Download the repaired `.epub` and test it in Calibre, Apple Books, or Kobo. If one internal XHTML file is corrupted, use `/tools/zip-salvage` to extract intact chapters and cover images directly.",
      },
    ],
    cannotRecover: [
      "DRM-protected `.epub` files (Adobe ADEPT, Kindle/KFX, or Apple FairPlay) without the authorized decryption keys.",
      "Malformed internal XHTML chapter markup, missing OPF spine entries, or broken CSS inside a structurally valid ZIP container.",
      "Archives whose local compressed deflate streams were cut off before the entry payload finished writing.",
    ],
    faqs: [
      {
        question: "Why does EPUBCheck say mimetype must be uncompressed and first?",
        answer:
          "The EPUB Open Container Format (OCF) spec puts `mimetype` at byte offset 30 uncompressed with no extra bytes so operating systems and readers can identify an eBook immediately from its first 58 bytes without parsing the ZIP directory.",
      },
      {
        question: "Can I rescue chapters and images from a badly damaged EPUB?",
        answer:
          "Yes. Because EPUB is a ZIP container, you can also open `/tools/zip-salvage` to browse and extract intact HTML chapters, fonts, and cover images individually.",
      },
      {
        question: "Does RepairAnyFile remove eBook DRM?",
        answer:
          "No. RepairAnyFile only repairs ZIP container structure and validates EPUB metadata rules; it does not bypass or remove DRM.",
      },
      PRIVACY_FAQ("EPUB eBook"),
    ],
    relatedGuides: [
      "zip-end-of-central-directory-not-found",
      "zip-unexpected-end-of-archive",
    ],
  },
  {
    slug: "heic-corrupted-cannot-open-windows",
    formatSlug: "heic",
    headline: "Fix Corrupted HEIC Photos That Won't Open on Windows or Mac",
    metaTitle: "Fix Corrupted HEIC Cannot Open Free (No Upload) - RepairAnyFile",
    metaDescription:
      "Fix corrupted HEIC and HEIF iPhone photos that won't open in Windows Photos or macOS Preview by repairing ISOBMFF ftyp, meta, and iloc boxes locally.",
    symptom:
      "Windows Photos displays 'It looks like we don't support this file format' or macOS Preview reports 'The file couldn't be opened because it isn't in the correct format' on an iPhone `.heic` or `.heif` photo.",
    intro:
      "HEIC/HEIF photos captured on iPhones, iPads, and modern mirrorless cameras store compressed HEVC image tiles inside an ISO Base Media File Format (ISOBMFF) container—identified by `ftyp` brands such as `heic`, `heix`, `mif1`, or `msf1`. Because they share the same box-based syntax as MP4 video, naive repair tools mistakenly look for an MP4 `moov` atom and reject or break valid photos. Real HEIC containers store image metadata inside `meta` child boxes (`hdlr`, `pitm`, `iinf`, `iloc`, `idat`) alongside the raw pixels in `mdat`. RepairAnyFile uses a dedicated HEIC parser inside `repair-image` to validate and repair box sizes, clamp out-of-bounds `iloc` extent pointers, and strip trailing garbage bytes completely offline in your browser.",
    howWeFixIt:
      "First, `repair-core` checks HEIC/HEIF brands (`heic`, `heix`, `hevc`, `hevx`, `mif1`, `msf1`) before checking MP4/MOV/M4A so an HEIC photo is never sent to the video engine. Then `repair-image::repair_heic` walks top-level boxes (`ftyp`, `meta`, `mdat`, `free`, `skip`, `uuid`) and `meta` child boxes (`hdlr`, `pitm`, `iinf`, `iloc`, `idat`, `iprp`), repairing zeroed or overflowing box sizes, clamping out-of-range `iloc` extent offsets/lengths back inside container bounds, and trimming trailing garbage appended after the final valid box.",
    causes: [
      "An AirDrop, iCloud Photos, WhatsApp document, or USB copy stopped mid-transfer and left trailing garbage bytes after the `mdat` box.",
      "A damaged `meta` or top-level box header declared a size larger than the actual file length, causing Windows Photos or Preview to abort reading.",
      "Out-of-bounds `iloc` item-location offsets or lengths pointed past the end of the file after SD card or storage recovery.",
      "Windows lacks the Microsoft HEIF Image Extensions codec—so even a healthy `.heic` can fail to open until the extension is installed.",
      "Running an MP4 `moov` repair tool on an HEIC photo altered box headers because MP4 and HEIC use different metadata structures.",
    ],
    steps: [
      {
        title: "Verify your Windows HEIF extension first",
        detail:
          "If every `.heic` photo fails on Windows 10/11, install Microsoft's free HEIF Image Extensions (plus HEVC Video Extensions if required) before assuming the file itself is corrupted.",
      },
      {
        title: "Drop the damaged HEIC into RepairAnyFile",
        detail:
          "Select the `.heic` or `.heif` file above. Our magic-byte detector routes it strictly to the HEIC image engine—never to MP4 `moov` repair—and processes everything locally.",
      },
      {
        title: "Repair box sizes, iloc offsets, and trailing bytes",
        detail:
          "WebAssembly repairs invalid top-level and `meta` child box lengths, clamps overflowing `iloc` offsets/lengths inside container bounds, and strips trailing garbage bytes.",
      },
      {
        title: "Download and open in Apple Photos or Windows",
        detail:
          "Because Chrome and Firefox cannot render HEIC inside `<img>` tags, download the verified container and open it in Apple Photos, macOS Preview, or Windows Photos with the HEIF extension.",
      },
    ],
    cannotRecover: [
      "HEIC files whose underlying HEVC/H.265 image bitstream inside `mdat` was overwritten with zeros or lost during deletion.",
      "Inline pixel previews inside Chrome or Firefox—those browsers do not ship native HEIC `<img>` decoders, so verification is container-level until downloaded.",
      "Encrypted files or severely truncated files missing both the `ftyp` header and `meta` box.",
    ],
    faqs: [
      {
        question: "Why does RepairAnyFile say 'Container verified' instead of showing an HEIC preview?",
        answer:
          "Chrome and Firefox cannot decode HEIC photos inside `<img>` tags due to licensing restrictions. RepairAnyFile verifies and repairs the ISOBMFF container in WebAssembly so you can download it and open it in Apple Photos, macOS Preview, or Windows Photos (with the HEIF extension).",
      },
      {
        question: "Why did Windows Photos say it doesn't support this file format?",
        answer:
          "Either the HEIC container header (`meta`/`iloc`/box size) is damaged—which RepairAnyFile repairs—or your Windows PC needs Microsoft's HEIF Image Extensions installed.",
      },
      {
        question: "Is an HEIC photo ever treated as an MP4 video?",
        answer:
          "No. Our magic-byte detector checks `heic`, `heix`, `mif1`, and `msf1` brands first and routes them exclusively to the dedicated HEIC image container parser in `repair-image`.",
      },
      PRIVACY_FAQ("HEIC photo"),
    ],
    relatedGuides: [
      "windows-photos-unsupported-file-format",
      "jpeg-invalid-marker",
    ],
  },
  {
    slug: "photoshop-psd-not-compatible",
    formatSlug: "psd",
    headline: "Fix Photoshop 'Not Compatible With This Version of Photoshop' PSD Error",
    metaTitle: "Fix Photoshop PSD Not Compatible Error Free - RepairAnyFile",
    metaDescription:
      "Fix Adobe Photoshop PSD/PSB 'not compatible' and 'unexpected end-of-file' errors by repairing 8BPS headers and section lengths locally—no uploads.",
    symptom:
      "Adobe Photoshop displays 'Could not complete your request because the file is not compatible with this version of Photoshop' or 'unexpected end-of-file' when opening a `.psd` or `.psb` design file.",
    intro:
      "When Adobe Photoshop throws a 'not compatible with this version' error on a `.psd` or `.psb` file you saved yourself, it rarely means your copy of Photoshop is too old. A PSD file begins with a strict 26-byte `8BPS` header containing the signature, version (`1` for PSD, `2` for PSB), six reserved zero bytes, channel count, height, width, bit depth, and color mode. Directly after offset 26 sit three length-prefixed binary sections: Color Mode Data, Image Resources, and Layer & Mask Information, followed by the composite Image Data. If a crash, cloud-sync conflict, or disk glitch flips a reserved byte or writes a section length larger than the remaining file bytes, Photoshop aborts immediately. RepairAnyFile checks and repairs those `8BPS` headers and section bounds completely offline inside your browser.",
    howWeFixIt:
      "Our `repair-image` PSD parser validates the 26-byte `8BPS` signature and version field (`1` for standard PSD up to 30,000 px, `2` for PSB up to 300,000 px), clears corrupted non-zero reserved bytes at offsets 6–11, verifies channel count (`1–56`), dimensions, bit depth (`1/8/16/32`), and color mode, and then walks all three length-prefixed sections (using 64-bit length for PSB Layer & Mask Information). Any declared section length that overflows the remaining file bytes is clamped cleanly back to the available payload, and the tool reports exact container geometry transparently so you never lose your original file on disk.",
    causes: [
      "A cloud-sync interruption (Dropbox, Google Drive, OneDrive, iCloud) saved a partial `.psd` whose Layer & Mask Information length points past the end of the file.",
      "Photoshop or macOS/Windows crashed mid-save, leaving corrupted non-zero bytes in the reserved header field (offsets 6–11) or flipping the version flag.",
      "A USB drive disconnect or SD card glitch damaged the `8BPS` signature at bytes 0–3, causing Photoshop, Photopea, and GIMP to reject the entire document.",
      "A file larger than 2 GB or 30,000 pixels was saved with mismatched PSD vs. PSB headers or truncated Image Resources metadata.",
    ],
    steps: [
      {
        title: "Keep a backup of the original PSD/PSB",
        detail:
          "Copy the damaged `.psd` or `.psb` file before repairing it. RepairAnyFile processes every byte in local browser memory and always saves a separate downloaded file.",
      },
      {
        title: "Drop the PSD into RepairAnyFile",
        detail:
          "Select the file above. Our detector checks the `8BPS` signature (or `.psd`/`.psb` extension) and routes it directly to the Photoshop container parser in WebAssembly.",
      },
      {
        title: "Repair 8BPS header and clamp section lengths",
        detail:
          "The engine verifies dimensions, channels, and color mode, zeroes invalid reserved bytes at offsets 6–11, and clamps any overflowing Color Mode, Image Resources, or Layer & Mask section lengths.",
      },
      {
        title: "Download and open in Photoshop, Photopea, or GIMP",
        detail:
          "Because web browsers cannot display PSD/PSB files inside `<img>` tags, download the repaired copy and test it in Adobe Photoshop, Photopea, or GIMP to inspect your layers and composite image.",
      },
    ],
    cannotRecover: [
      "Files truncated below the 26-byte `8BPS` header or with invalid width, height, or channel counts (cannot safely invent image geometry).",
      "PSD layers whose underlying compressed PackBits/ZIP channel payloads were overwritten with all zeros on disk.",
      "Inline pixel previews inside Chrome, Firefox, or Safari—download the container-verified file to inspect in a PSD editor.",
    ],
    faqs: [
      {
        question: "Why does Photoshop say a PSD is 'not compatible' when I made it in the same app?",
        answer:
          "Photoshop uses that generic error whenever the `8BPS` header, reserved zero bytes, or one of the three section length headers fails validation—even when the actual image layers are still intact.",
      },
      {
        question: "Does this support Large Document Format (.psb) files?",
        answer:
          "Yes. The parser recognizes version 2 (`PSB`) headers, 300,000 px max dimensions, and 64-bit Layer & Mask section lengths, subject to browser memory limits.",
      },
      {
        question: "Will my layers or composite image be flattened?",
        answer:
          "No. RepairAnyFile only patches invalid header fields and overflowing section lengths—it does not flatten layers or re-encode your artwork.",
      },
      PRIVACY_FAQ("Photoshop PSD file"),
    ],
    relatedGuides: [
      "tiff-bad-magic-number-ifd-error",
      "jpeg-invalid-marker",
    ],
  },
  {
    slug: "dng-raw-file-corrupted",
    formatSlug: "dng",
    headline: "Fix Corrupted Adobe DNG RAW Files That Won't Open in Lightroom",
    metaTitle: "Fix Corrupted DNG RAW File Free (No Upload) - RepairAnyFile",
    metaDescription:
      "Fix corrupted Adobe DNG RAW files that fail in Lightroom, Camera Raw, or Darktable by repairing TIFF/EP magic headers and IFD pointers locally.",
    symptom:
      "Adobe Lightroom or Camera Raw displays 'The file appears to be unsupported or damaged', or Darktable/ExifTool rejects a `.dng` RAW photo with 'Bad TIFF header' or an out-of-bounds IFD0 pointer.",
    intro:
      "Adobe Digital Negative (DNG) is the open standard RAW format used by smartphones, drones, cinema cameras, and Lightroom workflows. Under the hood, every `.dng` file is a TIFF/EP container starting with either `II*\\0` (little-endian Intel byte order) or `MM\\0*` (big-endian Motorola byte order), followed by an offset pointing to the first Image File Directory (`IFD0`). When an SD card transfer stalls, a card reader drops power, or recovery software carves a photo with a flipped magic version `42` or an out-of-bounds next-IFD pointer, RAW editors refuse to read the file even though the sensor data itself is intact. RepairAnyFile repairs those TIFF/EP container headers locally in WebAssembly without touching a single RAW sensor pixel.",
    howWeFixIt:
      "Our `repair-core` detector routes `.dng` files with TIFF magic (`II*\\0` / `MM\\0*`) or `.dng` extensions to `repair-image::repair_dng`, which reuses our battle-tested TIFF/EP repair engine. It validates the byte-order marker, restores the TIFF magic version `42` (`0x002A`), checks `IFD0` and chained next-IFD directory offsets against the file length, safely terminates out-of-bounds directory pointers so readers stop cleanly instead of crashing, and reports `ContainerOnly` verification transparently.",
    causes: [
      "An SD card, CFexpress card, or USB cable was disconnected during camera import before Lightroom finished copying the `.dng` file.",
      "File recovery utilities (like PhotoRec) reconstructed a `.dng` with a corrupted byte-order marker or an overflowing `next_ifd` pointer past EOF.",
      "A mobile phone or drone camera wrote a flawed TIFF magic version (`!= 42`) into the first 4 bytes of the RAW container during a crash.",
      "Actual Bayer or linear RAW image strips inside the file were zeroed out by overwritten flash memory blocks.",
    ],
    steps: [
      {
        title: "Stop writing to the camera card if applicable",
        detail:
          "If corrupted `.dng` photos are still on an SD card, copy them off to a backup folder first and avoid capturing new photos on that card until recovery is complete.",
      },
      {
        title: "Drop the DNG file into RepairAnyFile",
        detail:
          "Select your `.dng` file above. It is routed to the dedicated DNG (TIFF/EP) container engine inside WebAssembly with zero server uploads.",
      },
      {
        title: "Repair TIFF/EP magic header and IFD pointers",
        detail:
          "The engine checks byte order, restores magic version `42`, validates `IFD0`, and terminates any out-of-bounds `next_ifd` pointers while leaving RAW sensor pixels completely untouched.",
      },
      {
        title: "Download and open in Lightroom, Camera Raw, or Darktable",
        detail:
          "Because browsers cannot render RAW DNG files inside `<img>` tags, download the repaired `.dng` copy and import it into Lightroom, Adobe Camera Raw, Darktable, or RawTherapee to verify full RAW development.",
      },
    ],
    cannotRecover: [
      "Proprietary camera RAW formats such as Canon `.cr3`, Nikon `.nef`, or Sony `.arw` (convert healthy files to DNG or use desktop recovery tools).",
      "Corrupted or zeroed-out Bayer/linear sensor strips where the raw pixel payload itself was overwritten.",
      "Inline browser previews—browsers lack native DNG RAW decoders, so verification is container-level until opened in a desktop RAW editor.",
    ],
    faqs: [
      {
        question: "Why does RepairAnyFile reuse its TIFF engine for DNG files?",
        answer:
          "Adobe's DNG specification is built directly on TIFF/EP. Both formats share the exact same `II`/`MM` byte-order header, magic version `42`, and IFD directory chaining rules.",
      },
      {
        question: "Will repairing my DNG reduce RAW dynamic range or bit depth?",
        answer:
          "No. RepairAnyFile only patches the container header and out-of-bounds IFD pointers. Your 12-bit, 14-bit, or 16-bit RAW sensor data is never re-encoded.",
      },
      {
        question: "Why don't I see an image preview in Chrome or Firefox?",
        answer:
          "Web browsers cannot decode RAW DNG image data inside `<img>` tags. Download the container-verified file and open it in Lightroom, Camera Raw, or Darktable.",
      },
      PRIVACY_FAQ("DNG RAW photo"),
    ],
    relatedGuides: [
      "tiff-bad-magic-number-ifd-error",
      "photoshop-psd-not-compatible",
    ],
  },
  {
    slug: "illustrator-ai-cannot-open",
    formatSlug: "ai",
    headline: "Fix 'Can't Open the Illustration' Adobe Illustrator (.ai) Error",
    metaTitle: "Fix Illustrator AI Cannot Open Error Free - RepairAnyFile",
    metaDescription:
      "Fix Adobe Illustrator 'Can't open the illustration' errors on modern PDF-compatible .ai files by stripping garbage and rebuilding xref tables locally.",
    symptom:
      "Adobe Illustrator displays 'Can't open the illustration. The file format is invalid or damaged' or 'An unknown error has occurred' when opening a modern `.ai` artwork file.",
    intro:
      "Since Adobe Illustrator CS, `.ai` files are saved by default as PDF-compatible containers—meaning they begin with a `%PDF-` header, contain standard PDF indirect objects alongside Illustrator private vector data, and conclude with a cross-reference (`xref`) table and `%%EOF` marker. When an export crashes, an email attachment picks up leading junk bytes, or a download drops the trailing `%%EOF`, Illustrator refuses to open the entire vector file even when the paths, text, and artboards inside remain intact. RepairAnyFile applies our client-side PDF container repair engine to modern `.ai` files, stripping leading garbage, restoring `%%EOF`, and rebuilding shifted `xref` tables with zero uploads.",
    howWeFixIt:
      "When `repair-core` sees a `.ai` file starting with `%PDF-` (or bearing a `.ai` extension), it routes it to `repair-sheet::repair_ai`, which reuses our PDF recovery pipeline. The engine trims leading junk bytes before the `%PDF-` signature, scans indirect PDF objects (`N G obj`) to rebuild missing or offset-shifted `xref` cross-reference tables, restores a missing trailing `%%EOF` marker, and notes transparently that legacy pre-CS PostScript-only `.ai` files require a different format pipeline.",
    causes: [
      "An interrupted Illustrator save, power loss, or network-drive disconnect cut off the trailing `xref` table and `%%EOF` marker.",
      "An email client, FTP transfer, or download wrapper prepended leading garbage bytes before the `%PDF-` header signature.",
      "Cloud storage sync conflicts shifted byte offsets inside the `.ai` file so existing `xref` entries no longer point to the right PDF objects.",
      "A legacy `.ai` file was saved with 'Create PDF Compatible File' unchecked, producing a PostScript-only stream rather than a PDF container.",
    ],
    steps: [
      {
        title: "Keep a backup copy of your original .ai file",
        detail:
          "Copy the damaged `.ai` artwork before repairing it. RepairAnyFile works entirely inside browser memory and never overwrites your original file.",
      },
      {
        title: "Drop the .ai file into RepairAnyFile",
        detail:
          "Select the `.ai` file above. Modern PDF-compatible `.ai` files (CS and newer) are detected automatically and processed locally in WebAssembly.",
      },
      {
        title: "Strip leading garbage and rebuild xref / %%EOF",
        detail:
          "The engine removes junk bytes before `%PDF-`, scans indirect objects to reconstruct shifted `xref` offsets, and restores any missing trailing `%%EOF` marker.",
      },
      {
        title: "Download and open in Illustrator or a PDF viewer",
        detail:
          "Save the repaired `.ai` file locally and open it in Adobe Illustrator to confirm your vector paths and artboards load cleanly. If Illustrator still struggles, try opening the same file in Acrobat or Chrome as a PDF to salvage vector pages.",
      },
    ],
    cannotRecover: [
      "Legacy pre-CS PostScript-only `.ai` files that do not start with a `%PDF-` container header.",
      "Modern `.ai` files explicitly saved with 'Create PDF Compatible File' disabled—those lack standard PDF object wrappers.",
      "Files whose compressed Illustrator Private Data or vector content streams were overwritten or zeroed out on disk.",
    ],
    faqs: [
      {
        question: "Why does a PDF repair tool work on Adobe Illustrator (.ai) files?",
        answer:
          "Modern Illustrator `.ai` files (CS and newer) use a PDF-compatible wrapper starting with `%PDF-` and ending with `xref`/`%%EOF`. Fixing that wrapper often restores access in both Illustrator and PDF readers.",
      },
      {
        question: "What if Illustrator still gives an error after repairing the .ai file?",
        answer:
          "Rename a copy of the repaired file to `.pdf` and open it in Acrobat, Preview, or Inkscape—if the PDF-compatible layer is intact, you can often salvage your vector artwork even when private Illustrator metadata was damaged.",
      },
      {
        question: "Are my client logos or vector files uploaded anywhere?",
        answer:
          "No. Every `.ai` scan and `xref` rebuild happens 100% locally inside your browser via Rust and WebAssembly—zero bytes are uploaded.",
      },
      PRIVACY_FAQ("Adobe Illustrator .ai file"),
    ],
    relatedGuides: [
      "pdf-xref-missing-damaged",
      "photoshop-psd-not-compatible",
    ],
  },
  {
    slug: "word-found-unreadable-content-docx",
    formatSlug: "docx",
    headline: "Fix 'Word Found Unreadable Content' Error in DOCX Files",
    metaTitle: "Fix 'Word Found Unreadable Content' DOCX Error - RepairAnyFile",
    metaDescription:
      "Fix 'Word found unreadable content in .docx. Do you want to recover the contents?' locally by rebuilding ZIP EOCD directories—no uploads.",
    symptom:
      "Microsoft Word displays: 'Word found unreadable content in [file].docx. Do you want to recover the contents of this document?'—or loops the same warning every time you save and reopen.",
    intro:
      "Modern `.docx` files are ZIP packages containing XML text, styles, relationships, and embedded images inside folders such as `word/document.xml` and `word/media/`. When Microsoft Word warns that it 'found unreadable content', either the outer ZIP End of Central Directory (EOCD) was truncated during a save/sync, or an internal XML part (a shape, table, hyperlink, or corrupted image reference) broke schema validation. Standard web recovery sites ask you to upload confidential contracts or resumes to a remote server. RepairAnyFile runs entirely inside your browser via Rust and WebAssembly—rebuilding damaged ZIP structures locally so you can reopen the document or extract `word/document.xml` and `word/media/` without uploading a single byte.",
    howWeFixIt:
      "Our `repair-sheet` engine scans the `.docx` archive from byte 0 for every `PK\\x03\\x04` local file header, handles bit-3 data descriptors (`PK\\x07\\x08`), and writes a clean Central Directory and EOCD record when the trailing ZIP index is missing or offset-shifted. Once the outer container is valid, you can open it with Word's built-in Open and Repair feature or switch to `/tools/zip-salvage` to browse and download individual intact assets (including `word/document.xml` and embedded media) directly in browser memory.",
    causes: [
      "A cloud-sync client (OneDrive, Google Drive, Dropbox) or USB disconnect truncated the final kilobytes of the `.docx`, leaving an incomplete ZIP Central Directory.",
      "Microsoft Word crashed while writing an embedded image, text box, or nested content control inside `word/document.xml`.",
      "Email attachment filtering or Windows 'Mark of the Web' blocking caused Word to fail reading an external or downloaded `.docx`.",
      "Saving repeatedly over a damaged document keeps re-triggering the unreadable-content loop because a hidden broken XML tag stays in the final paragraph mark.",
    ],
    steps: [
      {
        title: "Copy the DOCX locally and unblock if needed",
        detail:
          "Move the file out of OneDrive or a USB drive onto your desktop. Right-click → Properties → check 'Unblock' (if visible) and keep a backup copy before attempting repair.",
      },
      {
        title: "Rebuild the outer DOCX ZIP structure locally",
        detail:
          "Drop the `.docx` file above. WebAssembly carves intact local ZIP entries and rebuilds a valid Central Directory and EOCD record with zero server uploads.",
      },
      {
        title: "Break the unreadable-content loop in Word",
        detail:
          "Open the repaired `.docx` via Word → File → Open → Browse → dropdown → 'Open and Repair'. Copy everything except the very final paragraph mark into a brand-new blank document and save under a new name.",
      },
      {
        title: "Salvage raw XML text or images if needed",
        detail:
          "If Word still rejects an internal XML tag, open `/tools/zip-salvage` to extract `word/document.xml` (your raw text) and everything inside `word/media/` directly in your browser.",
      },
    ],
    cannotRecover: [
      "Password-encrypted `.docx` files without the decryption password—ZIP rebuilding cannot decrypt Office Agile Encryption.",
      "Documents whose compressed `word/document.xml` deflate stream was overwritten with zeros or truncated mid-entry.",
      "Complex custom macro code (`vbaProject.bin`) or tracked changes if their internal XML part itself was deleted.",
    ],
    faqs: [
      {
        question: "Why does Word keep showing 'unreadable content' every time I reopen a saved file?",
        answer:
          "Usually one hidden XML element (an image, shape, or final paragraph mark) remains corrupted inside the document. Copying all content except the final paragraph mark into a brand-new blank document breaks the loop permanently.",
      },
      {
        question: "Can I extract my photos and raw text even if Word still won't open it?",
        answer:
          "Yes. Because `.docx` is a ZIP container, `/tools/zip-salvage` lets you download intact images from `word/media/` and inspect `word/document.xml` directly in your browser.",
      },
      {
        question: "Does Open and Repair work better after fixing the ZIP directory?",
        answer:
          "Yes. Word's Open and Repair often refuses to even start when the outer ZIP EOCD is missing; rebuilding the EOCD locally lets Word parse the surviving XML parts.",
      },
      PRIVACY_FAQ("Word DOCX document"),
    ],
    relatedGuides: [
      "docx-word-experienced-error-trying-to-open",
      "zip-end-of-central-directory-not-found",
    ],
  },
  {
    slug: "pdf-end-of-file-marker-missing",
    formatSlug: "pdf",
    headline: "Fix Missing PDF End-of-File Marker (%%EOF Not Found)",
    metaTitle: "Fix Missing PDF EOF Marker (%%EOF) Free - RepairAnyFile",
    metaDescription:
      "Repair PDF end of file marker errors (%%EOF not found) locally in your browser. Strips leading junk and restores trailers with zero uploads.",
    symptom:
      "PDF viewers, Python `pypdf`/`pdfplumber`, or Ghostscript fail with 'EOF marker not found', 'Missing %%EOF', or 'Unexpected end of file' on a truncated or poorly transferred PDF.",
    intro:
      "Every valid PDF file finishes with a trailer dictionary, a `startxref` byte offset pointer, and the closing ASCII marker `%%EOF`. PDF parsers read backwards from the last 1,024 bytes of the file looking for `%%EOF` before attempting to display a single page. When a browser download drops at 99%, an email gateway strips trailing newlines, or a backend script cuts off output mid-stream, those final bytes disappear—causing Adobe Acrobat, Chrome, and Python libraries like `pypdf` to abort immediately even though almost every page and font stream is already saved inside the file. RepairAnyFile scans your PDF locally in WebAssembly, strips leading garbage, rebuilds object offsets, and restores a valid `%%EOF` marker with zero server uploads.",
    howWeFixIt:
      "Our `repair-sheet` PDF engine trims any leading junk bytes before the `%PDF-` signature, scans indirect PDF objects (`N G obj ... endobj`) to locate surviving pages and content streams, reconstructs a fresh cross-reference (`xref`) table and `trailer` dictionary when offsets were shifted or missing, and appends a properly formatted `startxref` and closing `%%EOF` marker.",
    causes: [
      "An interrupted browser download, curl request, or HTTP proxy timeout stopped writing just before the final `%%EOF` bytes.",
      "An application generated a PDF in memory and closed the file stream prematurely without flushing the trailer dictionary.",
      "An email client or FTP transfer in ASCII mode corrupted line endings or truncated trailing bytes past the last object.",
      "A wrapper or malware scanner prepended junk bytes before `%PDF-`, throwing off `startxref` and `%%EOF` lookups.",
    ],
    steps: [
      {
        title: "Keep a backup of the original PDF",
        detail:
          "Copy the damaged `.pdf` before repairing it. RepairAnyFile runs in browser memory and always saves a brand-new downloaded copy without touching your original file.",
      },
      {
        title: "Drop the PDF into RepairAnyFile",
        detail:
          "Select the broken `.pdf` above. The Rust PDF parser runs locally via WebAssembly—no contracts, invoices, or bank statements are ever uploaded.",
      },
      {
        title: "Rebuild xref offsets and restore %%EOF",
        detail:
          "The engine strips leading garbage before `%PDF-`, scans indirect objects to reconstruct shifted `xref` positions, and appends a clean `startxref` + `%%EOF` terminator.",
      },
      {
        title: "Verify in Chrome, Acrobat, or Preview",
        detail:
          "Download the repaired PDF and open it in Adobe Acrobat, macOS Preview, or Chrome. Check the final page carefully in case the original truncation cut off the very last content stream.",
      },
    ],
    cannotRecover: [
      "Encrypted or password-protected PDFs whose trailer encryption dictionary was truncated without the original key.",
      "PDFs where the compressed page content stream (`stream ... endstream`) on the final page itself was cut off before completion.",
      "All-zero files or empty exports that do not contain a `%PDF-` header or any indirect `obj` blocks.",
    ],
    faqs: [
      {
        question: "Why does Python pypdf throw 'EOF marker not found'?",
        answer:
          "Libraries like `pypdf` and Adobe Acrobat read from the end of the file first to find `%%EOF` and `startxref`. Even a single truncated kilobyte hides every intact page earlier in the file until `%%EOF` is restored.",
      },
      {
        question: "Can restoring %%EOF recover the last page if it was cut off mid-write?",
        answer:
          "All earlier complete pages normally return cleanly. If the final page's compressed stream was cut off mid-transfer, only the bytes actually written to disk can be rendered.",
      },
      {
        question: "Will my PDF images and fonts stay intact?",
        answer:
          "Yes. RepairAnyFile only rebuilds container headers, `xref` offsets, and the `%%EOF` trailer—it never re-compresses embedded images or flattens text.",
      },
      PRIVACY_FAQ("PDF document"),
    ],
    relatedGuides: [
      "pdf-xref-missing-damaged",
      "pdf-cross-reference-table-rebuild",
    ],
  },
  {
    slug: "pdf-cross-reference-table-rebuild",
    formatSlug: "pdf",
    headline: "Rebuild a Damaged PDF Cross-Reference Table (xref) Online Free",
    metaTitle: "Fix & Rebuild PDF Cross-Reference Table (xref) - RepairAnyFile",
    metaDescription:
      "Rebuild missing or corrupted PDF cross-reference (xref) tables locally in your browser. Fixes shifted byte offsets—0 bytes uploaded.",
    symptom:
      "Acrobat, Poppler, `qpdf`, or `pdftotext` reports 'Couldn't read xref table', 'Invalid cross-reference table', or 'Incorrect object offset'—sometimes rendering blank pages or missing images after opening.",
    intro:
      "A PDF cross-reference (`xref`) table is a byte-offset directory telling readers the exact location of every page, font, vector path, and embedded image (`obj`) inside the file. Because every entry in `xref` is an absolute byte position counted from offset `0`, inserting even one extra byte at the top of the file—or corrupting a single digit inside the table—breaks the entire index. Commercial PDF tools charge subscriptions just to rebuild this directory. RepairAnyFile scans every indirect `N G obj` block in Rust and WebAssembly, recalculates exact byte offsets, writes a clean `xref` table and `trailer`, and restores your PDF completely locally.",
    howWeFixIt:
      "When a PDF's existing `xref` table is missing, truncated, or shifted by leading garbage, `repair-sheet` strips any junk bytes before `%PDF-`, walks the file byte-by-byte to record the exact offset of every indirect object (`N G obj`), builds a spec-compliant 20-byte-per-entry `xref` table sorted by object number, links the `/Root` catalog dictionary inside a reconstructed `trailer`, and closes the file with `startxref` and `%%EOF`.",
    causes: [
      "Leading whitespace, HTTP headers, or junk bytes prepended before `%PDF-` shifted every byte offset inside the `xref` table.",
      "An interrupted save, printer spool crash, or disk error truncated the `xref` section located at the tail of the PDF.",
      "A script concatenated or edited PDF bytes as text (changing `\\n` to `\\r\\n` line endings), shifting every object offset downstream.",
      "PDF merging or redaction tools left dangling object pointers referencing missing or overwritten image streams.",
    ],
    steps: [
      {
        title: "Keep a safe backup copy first",
        detail:
          "Never overwrite your original PDF. RepairAnyFile inspects and rebuilds the `xref` index in browser memory and exports a clean new download.",
      },
      {
        title: "Drop the PDF with a broken xref table",
        detail:
          "Upload nothing—just select the local `.pdf` file above. WebAssembly detects shifted offsets, leading garbage, or missing `xref` sections automatically.",
      },
      {
        title: "Scan indirect objects and rebuild exact offsets",
        detail:
          "The Rust engine locates every intact `obj` header from offset 0, computes exact byte addresses, writes a fresh `xref` table + `trailer`, and appends `startxref` + `%%EOF`.",
      },
      {
        title: "Confirm pages and images render properly",
        detail:
          "Open the downloaded PDF in Acrobat, Preview, or Chrome and check pages with embedded images. If a specific image stream itself was zeroed out before repair, the rest of the document remains readable.",
      },
    ],
    cannotRecover: [
      "PDFs that store all objects inside compressed PDF 1.5+ object streams (`/Type /ObjStm`) whose deflate payload is corrupted.",
      "Embedded images that were already overwritten or missing bytes inside their `stream` dictionary prior to repair.",
      "Encrypted PDFs whose `/Encrypt` metadata cannot be reconstructed without the document password.",
    ],
    faqs: [
      {
        question: "Why did images disappear after a PDF xref error?",
        answer:
          "Embedded images live as separate indirect objects referenced by byte offset. When `xref` offsets shift (for example after CRLF conversion or leading junk), readers miss the image objects—rebuilding exact offsets reconnects them.",
      },
      {
        question: "How is this different from just adding %%EOF?",
        answer:
          "Appending `%%EOF` only tells readers where the file ends. Rebuilding `xref` re-indexes every individual page, font, and image object inside the PDF so tools like `pdftotext`, `qpdf`, and Acrobat stop throwing offset errors.",
      },
      {
        question: "Is my confidential PDF sent to a server during xref rebuilding?",
        answer:
          "No. Everything executes locally inside a browser Web Worker using Rust and WebAssembly—0 bytes are ever uploaded.",
      },
      PRIVACY_FAQ("PDF file"),
    ],
    relatedGuides: [
      "pdf-xref-missing-damaged",
      "pdf-end-of-file-marker-missing",
    ],
  },
  {
    slug: "docx-cant-unpack-eocd-signature",
    formatSlug: "docx",
    alsoAppliesTo: ["zip", "xlsx", "pptx"],
    headline: "Fix \"Couldn't Unpack DOCX Container: Did Not Find End of Central Directory\"",
    metaTitle: "Fix DOCX 'Did Not Find EOCD Signature' Error - RepairAnyFile",
    metaDescription:
      "Fix 'couldn't unpack docx container: did not find end of central directory signature' locally by rebuilding the ZIP directory—zero uploads.",
    symptom:
      "Automation tools, Python (`python-docx`), Pandoc, Node.js, or binary parsers crash with: `couldn't unpack docx container: did not find end of central directory signature` (or `data.binary.get.runget at position 4`).",
    intro:
      "When a script, document converter, or Word parser throws `couldn't unpack docx container: did not find end of central directory signature`, it is telling you that the `.docx` file cannot be opened as a ZIP archive because its trailing End of Central Directory (EOCD, signature `PK\\x05\\x06`) is missing, truncated, or corrupt. This hits developers processing uploaded Word files, Pandoc pipelines, and users recovering interrupted downloads. Because each inner XML file inside the `.docx` sits intact behind its own local header (`PK\\x03\\x04`), rebuilding the Central Directory and EOCD restores unpackability immediately—100% locally in your browser.",
    howWeFixIt:
      "RepairAnyFile's `repair-sheet` ZIP/OOXML engine scans from byte 0 for every valid `PK\\x03\\x04` local file header (handling bit-3 data descriptors `PK\\x07\\x08` produced by streaming writers), records each entry's CRC32, compressed size, and local offset, generates a fresh Central Directory (`PK\\x01\\x02`), and appends a spec-compliant 22-byte EOCD record (`PK\\x05\\x06`) so `python-docx`, Pandoc, Word, and `unzip` can unpack the container cleanly.",
    causes: [
      "An HTTP upload, S3 fetch, or email attachment download stopped before writing the final EOCD bytes of the `.docx` package.",
      "A document is actually a legacy binary `.doc` (OLE2 `D0 CF 11 E0`) or HTML/RTF file renamed to `.docx`—which has no ZIP directory at all.",
      "A streaming library emitted bit-3 data descriptors without flushing the trailing Central Directory when the process exited early.",
      "An unescaped text-mode transfer corrupted the binary tail of the `.docx` archive.",
    ],
    steps: [
      {
        title: "Verify the file is really a DOCX/ZIP first",
        detail:
          "Drop the file into `/tools/file-identifier` if unsure. If its magic bytes are `D0 CF 11 E0` (legacy `.doc`) or `3C 68 74 6D` (HTML), renaming it to `.doc` or `.html` fixes it immediately without repair.",
      },
      {
        title: "Drop the broken DOCX into RepairAnyFile",
        detail:
          "For true `.docx` files missing their EOCD signature, drop the file above. Everything executes locally in WebAssembly with zero network uploads.",
      },
      {
        title: "Carve local entries and rebuild EOCD",
        detail:
          "The Rust ZIP carver locates every `PK\\x03\\x04` entry, resolves bit-3 data descriptors, and writes a fresh Central Directory + `PK\\x05\\x06` EOCD trailer.",
      },
      {
        title: "Unpack or reopen in Word / Python / Pandoc",
        detail:
          "Download the rebuilt `.docx` and test it in Microsoft Word, `python-docx`, or Pandoc—or extract individual XML/media files using `/tools/zip-salvage`.",
      },
    ],
    cannotRecover: [
      "Legacy binary `.doc` (OLE2) files or plain HTML/RTF documents that were mistakenly given a `.docx` extension.",
      "ZIP64 archives exceeding browser memory limits (512 MB desktop / 150 MB mobile) or split multi-part archives.",
      "Password-protected `.docx` files or streams cut off mid-deflate before `word/document.xml` completed.",
    ],
    faqs: [
      {
        question: "Why does `data.binary.get.runget` or `python-docx` mention EOCD?",
        answer:
          "All ZIP/DOCX parsers locate the 22-byte End of Central Directory (`PK\\x05\\x06`) first. If the file was truncated or isn't actually a ZIP package, they fail immediately before reading any document text.",
      },
      {
        question: "What if the file isn't a corrupted DOCX, just renamed?",
        answer:
          "Use `/tools/file-identifier` to inspect the leading magic bytes locally. Many 'broken DOCX' downloads turn out to be legacy `.doc`, RTF, PDF, or HTML error pages saved with the wrong extension.",
      },
      {
        question: "Does this also work for XLSX and PPTX containers?",
        answer:
          "Yes—`.xlsx`, `.docx`, `.pptx`, and `.epub` are all ZIP packages repaired by the exact same local header carver and EOCD builder.",
      },
      PRIVACY_FAQ("DOCX container"),
    ],
    relatedGuides: [
      "zip-end-of-central-directory-not-found",
      "word-found-unreadable-content-docx",
    ],
  },
  {
    slug: "windows-photos-cant-open-bmp-tiff",
    formatSlug: "bmp",
    alsoAppliesTo: ["tiff"],
    headline: "Fix Windows Photos Can't Open BMP or TIFF ('Damaged, Corrupted, or Too Large')",
    metaTitle: "Fix Windows Photos Can't Open BMP / TIFF Free - RepairAnyFile",
    metaDescription:
      "Fix Windows Photos 'damaged, corrupted, or too large' errors on BMP and TIFF images by repairing headers and IFD pointers locally—zero uploads.",
    symptom:
      "Windows Photos or Windows Photo Viewer reports: 'This file appears to be damaged, corrupted, or is too large' or 'It looks like we don't support this file format' when opening a `.bmp`, `.tif`, or `.tiff` image.",
    intro:
      "Windows Photos and legacy Photo Viewer are notorious for rejecting BMP and TIFF files that have minor header flaws, unusual color depths, or `.tif` vs `.tiff` handler quirks. Uncompressed BMP bitmaps store their exact file size (`bfSize`) and pixel-array offset inside a strict 14-byte header starting with `BM` (`42 4D`). TIFF archival scans chain metadata directories (`IFD0` → `next_ifd`) using byte order markers (`II`/`MM`) and magic version `42` (`2A 00`). If a single header byte is zeroed or a `next_ifd` pointer runs past EOF, Windows immediately flags the whole image as damaged. RepairAnyFile repairs both BMP and TIFF binary headers locally in WebAssembly so you can view and recover your images safely.",
    howWeFixIt:
      "For BMP files, `repair-image` restores the `BM` (`42 4D`) magic signature, recalculates the 32-bit little-endian `bfSize` field to match actual file length, and verifies the DIB header offset (`bfOffBits`). For TIFF files, it validates Intel/Motorola byte order (`II`/`MM`), restores magic version `42` (`0x002A`), and safely terminates out-of-bounds `IFD0` and chained `next_ifd` directory pointers while preserving every raw pixel strip untouched.",
    causes: [
      "A truncated save or SD card error left the BMP `BM` signature corrupted or `bfSize` set to `0` / mismatched length.",
      "File recovery software carved a `.tif`/`.tiff` with an invalid magic version (`!= 42`) or an overflowing `next_ifd` pointer past EOF.",
      "A high-bit-depth (16-bit/32-bit) or CMYK TIFF exceeds what Windows Photos supports natively—even when the image bytes are healthy.",
      "A corrupted Windows Photos cache or `.tif` vs `.tiff` file-extension quirk triggered a false 'damaged or too large' warning.",
    ],
    steps: [
      {
        title: "Test whether the file is really damaged or just unsupported",
        detail:
          "Drop the `.bmp` or `.tif`/`.tiff` file above first. If RepairAnyFile reports it as **Healthy**, try renaming `.tif` ↔ `.tiff` or opening it in IrfanView / XnView—Windows Photos may simply lack support for that color profile.",
      },
      {
        title: "Repair corrupted BMP or TIFF headers locally",
        detail:
          "If headers are damaged, WebAssembly restores BMP `BM`/`bfSize` fields or TIFF magic `42` and terminates overflowing `IFD` pointers completely offline in your browser.",
      },
      {
        title: "Download and open (or salvage as PNG)",
        detail:
          "Download the repaired image and verify it in Windows Photos, IrfanView, or Photoshop. For BMP images rendered inline, you can also click 'Salvage as PNG' to lock in a clean universally viewable copy.",
      },
      {
        title: "Reset Windows Photos if all files fail",
        detail:
          "If even healthy BMP/TIFF images fail on your PC, open Windows Settings → Apps → Installed Apps → Microsoft Photos → Advanced options → Repair (then Reset if needed).",
      },
    ],
    cannotRecover: [
      "0-byte files or uncompressed BMP/TIFF images whose actual pixel arrays were overwritten with zeros on disk.",
      "Proprietary vendor-compressed TIFF variants whose pixel codecs are unsupported by standard desktop viewers.",
      "Multi-gigabyte BigTIFF (`version 43`) files exceeding browser memory limits.",
    ],
    faqs: [
      {
        question: "Why does Windows Photos say a healthy TIFF is 'too large' or 'corrupted'?",
        answer:
          "Built-in Windows viewers struggle with 16-bit/32-bit channels, CMYK color modes, and occasional `.tif` vs `.tiff` handler glitches. Testing in IrfanView or running our container check quickly separates codec limits from real header corruption.",
      },
      {
        question: "Does repairing a BMP or TIFF reduce image quality?",
        answer:
          "No. RepairAnyFile only patches container headers (`BM`/`bfSize` or TIFF magic `42`/`next_ifd`). Your raw pixel data is never re-compressed.",
      },
      {
        question: "Are my scanned archival TIFFs uploaded anywhere?",
        answer:
          "No. All BMP and TIFF inspection and header repair executes 100% locally in your browser via Rust and WebAssembly.",
      },
      PRIVACY_FAQ("BMP or TIFF image"),
    ],
    relatedGuides: [
      "bmp-ico-invalid-header",
      "tiff-bad-magic-number-ifd-error",
    ],
  },
  {
    slug: "photoshop-tiff-bmp-could-not-open",
    formatSlug: "tiff",
    alsoAppliesTo: ["bmp"],
    headline: "Fix Photoshop 'Not the Right Kind of Document' Error on TIFF & BMP",
    metaTitle: "Fix Photoshop TIFF / BMP Cannot Open Error Free - RepairAnyFile",
    metaDescription:
      "Fix Adobe Photoshop 'not the right kind of document' errors on TIFF and BMP files by repairing magic headers, bfSize, and IFD pointers locally.",
    symptom:
      "Adobe Photoshop displays: 'Could not complete your request because it is not the right kind of document' or 'Could not open because the file-format module cannot parse the file' when opening a `.tif`, `.tiff`, or `.bmp` image.",
    intro:
      "Unlike general photo viewers, Adobe Photoshop checks exact binary signatures inside `.tiff` and `.bmp` files before handing them off to its format plugin—often ignoring the filename extension entirely. If a `.tiff` has a flipped byte-order marker (`II`/`MM`), a broken magic version `42` (`2A 00`), or a corrupted `IFD0` chain—or if a `.bmp` has damaged `BM` (`42 4D`) bytes or a wrong `bfSize`—Photoshop throws 'not the right kind of document'. RepairAnyFile repairs those exact headers locally in Rust and WebAssembly without modifying a single pixel or uploading your artwork.",
    howWeFixIt:
      "First, `repair-core` inspects leading magic bytes (with extension fallback if the signature itself was overwritten) so misidentified `.tif`/`.bmp` files route to the right engine. Inside `repair-image`, TIFF repairs restore byte order + magic `42` and terminate overflowing `IFD` directory pointers, while BMP repairs restore the `BM` signature and recalculate `bfSize` from the real byte count. You can also inspect the exact leading hex bytes with `/tools/file-identifier` to see whether the file is actually a renamed JPEG, PNG, or WebP.",
    causes: [
      "The file is actually a JPEG, PNG, or WebP photo saved with a `.tif` or `.bmp` extension—Photoshop rejects it because the magic bytes don't match.",
      "A camera export, scanner crash, or recovery tool corrupted TIFF magic version `42` or left an out-of-bounds `next_ifd` pointer past EOF.",
      "A BMP header's `BM` signature or 32-bit `bfSize` field was zeroed or corrupted during an interrupted transfer.",
      "A corrupted Photoshop preference cache or third-party format plugin conflicted with an otherwise healthy file.",
    ],
    steps: [
      {
        title: "Check the real file signature first",
        detail:
          "Drop the file into `/tools/file-identifier` to verify its leading hex bytes. If it actually starts with `FF D8 FF` (JPEG) or `89 50 4E 47` (PNG), simply renaming the extension fixes Photoshop immediately.",
      },
      {
        title: "Repair corrupted TIFF or BMP headers",
        detail:
          "Drop the genuine `.tif`/`.tiff` or `.bmp` above. WebAssembly repairs magic `42` / `IFD0` pointers (TIFF) or `BM` / `bfSize` (BMP) completely offline in your browser.",
      },
      {
        title: "Download and open manually in Photoshop",
        detail:
          "Save the repaired copy and use File → Open inside Photoshop (rather than double-clicking). If Photoshop still warns about a plugin, hold `Shift` while launching Photoshop to skip third-party plugins temporarily.",
      },
      {
        title: "Cross-check with GIMP or Photopea",
        detail:
          "If Photoshop remains picky about legacy TIFF compression tags, opening the repaired file in GIMP, IrfanView, or Photopea and re-saving as a fresh TIFF often clears strict parser warnings.",
      },
    ],
    cannotRecover: [
      "Files whose actual compressed LZW/ZIP/pixel image strips were overwritten with zeros or truncated mid-scan.",
      "Proprietary RAW camera files (`.cr3`, `.nef`, `.arw`) that were mistakenly renamed to `.tiff`.",
      "BigTIFF (`version 43`) files exceeding safe browser memory limits.",
    ],
    faqs: [
      {
        question: "Why does Photoshop say 'not the right kind of document' on a real TIFF?",
        answer:
          "Either the TIFF header magic (`II*\\0` / `MM\\0*`) or `IFD0` directory pointer is corrupted, or another format (like a WebP or JPEG from a website) was accidentally saved with a `.tif` extension.",
      },
      {
        question: "How can I check if my TIFF/BMP is actually a renamed WebP or JPEG?",
        answer:
          "Run it through `/tools/file-identifier`—it reads the real magic bytes locally in milliseconds and shows the true format without uploading anything.",
      },
      {
        question: "Will this touch my layers or color profile inside a TIFF?",
        answer:
          "No. RepairAnyFile only fixes broken header magic, `bfSize`, and out-of-bounds `IFD` pointers; all intact image strips and embedded profiles remain untouched.",
      },
      PRIVACY_FAQ("TIFF or BMP image"),
    ],
    relatedGuides: [
      "tiff-bad-magic-number-ifd-error",
      "bmp-ico-invalid-header",
      "photoshop-psd-not-compatible",
    ],
  },
  {
    slug: "python-badzipfile-file-is-not-a-zip-file",
    formatSlug: "zip",
    alsoAppliesTo: ["docx", "xlsx", "epub"],
    headline: "Fix Python zipfile.BadZipFile: File is not a zip file",
    metaTitle: "Fix zipfile.BadZipFile: File Is Not a Zip File - RepairAnyFile",
    metaDescription:
      "Fix Python zipfile.BadZipFile: File is not a zip file errors on ZIP, DOCX, XLSX, and EPUB archives by rebuilding missing EOCD headers locally.",
    symptom:
      "Python's `zipfile.ZipFile()`, `openpyxl`, `python-docx`, `pandas.read_excel()`, or `ebooklib` raises `zipfile.BadZipFile: File is not a zip file` when opening a `.zip`, `.docx`, `.xlsx`, or `.epub` archive.",
    intro:
      "In Python, `zipfile.ZipFile` does not actually read from the beginning of the file first—it seeks to the end and scans backward for the 4-byte End of Central Directory (`PK\\x05\\x06`, hex `50 4B 05 06`) signature. Whenever a download stops early, a cloud sync cuts off trailing bytes, or a tool writes a slightly corrupted EOCD offset, Python immediately throws `zipfile.BadZipFile: File is not a zip file` even though most local file entries (`50 4B 03 04`) inside the archive are still intact. RepairAnyFile scans the entire binary stream locally in Rust and WebAssembly to rebuild the Central Directory and EOCD so Python, `unzip`, and Office can read every surviving entry again.",
    howWeFixIt:
      "The `repair-sheet` engine walks the raw byte stream looking for valid Local File Header signatures (`50 4B 03 04`), validates each entry's compressed/uncompressed length and CRC32 against actual payload bytes, skips truncated tail records safely, and appends a freshly computed Central Directory (`50 4B 01 02`) plus a spec-compliant EOCD (`50 4B 05 06`). Because ZIP, DOCX, XLSX, and EPUB all share the same container format, the rebuilt file opens cleanly in `zipfile.ZipFile` as long as the internal compressed payloads survived.",
    causes: [
      "An interrupted HTTP download, S3 upload, or CI artifact transfer clipped the final bytes containing the End of Central Directory (`EOCD`) record.",
      "The file is actually an HTML error page (e.g., HTTP 404/403 login wall), plain CSV, or legacy `.xls`/`.doc` (OLE2 compound file) saved with a `.zip`, `.xlsx`, or `.docx` extension.",
      "A script opened a file with `ZipFile(path, 'w')` and crashed or exited before the context manager called `.close()` to flush the central directory.",
      "An email gateway or antivirus scanner modified or truncated trailing padding bytes after the last ZIP entry.",
    ],
    steps: [
      {
        title: "Verify the file is really a ZIP container",
        detail:
          "Drop the file into `/tools/file-identifier` (or check its first 4 bytes in a terminal). Genuine ZIP, DOCX, XLSX, and EPUB files start with `50 4B 03 04` (`PK`). If it starts with `3C 21 44 4F` (`<!DO`) it is an HTML error page; if it starts with `D0 CF 11 E0` it is a legacy `.xls`/`.doc` file.",
      },
      {
        title: "Rebuild the Central Directory and EOCD locally",
        detail:
          "If the header starts with `PK`, drop the file into the repair dropzone above. WebAssembly scans all intact `50 4B 03 04` local entries and writes a brand-new Central Directory and `50 4B 05 06` EOCD trailer without uploading your data.",
      },
      {
        title: "Re-test in Python",
        detail:
          "Download the repaired file and run `python -c \"import zipfile; print(zipfile.ZipFile('fixed.zip').namelist())\"`. You can also verify individual CRCs with `.testzip()` (it returns `None` when every entry passes).",
      },
      {
        title: "Salvage surviving entries if a single entry is truncated",
        detail:
          "For multi-file archives where one inner file was cut off mid-stream, open the rebuilt file in `/tools/zip-salvage` to extract every intact file individually instead of letting `extractall()` abort on the damaged member.",
      },
    ],
    cannotRecover: [
      "HTML error pages, empty 0-byte files, or legacy `.xls`/`.doc` binary documents that were never ZIP archives in the first place.",
      "Password-encrypted ZIP entries when the password is unknown or the compressed stream itself was overwritten with zeros.",
      "ZIP64 archives larger than browser memory limits (or truncated before the very first Local File Header).",
    ],
    faqs: [
      {
        question: "Why does pandas.read_excel or openpyxl throw BadZipFile on an .xlsx file?",
        answer:
          "Because `.xlsx` is a ZIP archive under the hood. Both libraries call Python's `zipfile.ZipFile()`, which fails immediately if the trailing EOCD record is missing or if the server actually returned an HTML/CSV/legacy `.xls` file.",
      },
      {
        question: "How do I avoid BadZipFile when writing ZIPs in Python?",
        answer:
          "Always use a context manager (`with zipfile.ZipFile(path, 'w') as zf:`) and write to a temporary file before atomically renaming it (`os.replace`) so crashes never leave a half-written archive without an EOCD.",
      },
      {
        question: "Will repairing the EOCD preserve internal filenames and folder paths?",
        answer:
          "Yes. Every intact Local File Header stores its own relative path, flags, and compression method, so rebuilding the Central Directory restores the original directory structure verbatim.",
      },
      PRIVACY_FAQ("ZIP, DOCX, XLSX, or EPUB file"),
    ],
    relatedGuides: [
      "zip-end-of-central-directory-not-found",
      "zip-unexpected-end-of-archive",
      "docx-cant-unpack-eocd-signature",
    ],
  },
  {
    slug: "ffmpeg-moov-atom-not-found",
    formatSlug: "mp4",
    alsoAppliesTo: ["mov", "m4a"],
    headline: "Fix FFmpeg 'moov atom not found' Error on MP4, MOV & M4A",
    metaTitle: "Fix FFmpeg 'moov atom not found' Error Free - RepairAnyFile",
    metaDescription:
      "Fix FFmpeg 'moov atom not found' errors on MP4, MOV, and M4A recordings using a local reference file to rebuild the missing index—0 bytes uploaded.",
    symptom:
      "Running `ffmpeg -i video.mp4` or `ffprobe` fails immediately with `[mov,mp4,m4a,3gp,3g2,mj2 @ 0x...] moov atom not found` and `Invalid data found when processing input`.",
    intro:
      "FFmpeg and `ffprobe` cannot demux an MP4, MOV, or M4A file without its `moov` atom—the index box that maps every H.264/HEVC video frame and AAC audio packet inside the raw `mdat` media payload. Cameras, screen recorders, and live-stream capture tools normally write `moov` only when recording stops cleanly. If power fails, the SD card fills up, or an FFmpeg process is killed with `SIGKILL` before finalizing, the `mdat` bytes remain on disk, but the `moov` index is missing or empty—triggering `moov atom not found` on every FFmpeg command.",
    howWeFixIt:
      "RepairAnyFile's `repair-video` ISOBMFF engine handles both simple header-offset damage and completely missing `moov` atoms. First it validates box lengths (`ftyp`, `mdat`, `moov`, `wide`, `free`), fixes truncated or zeroed 32-bit `mdat` sizes, and strips corrupt trailing garbage. When the `moov` box is completely absent, you can optionally supply a short **healthy reference clip** recorded by the exact same device and settings—the engine borrows the codec configuration (`avcC`/`hvcC`/`esds`), timescales, and sample table template and re-indexes the surviving `mdat` stream in WebAssembly.",
    causes: [
      "A camera, drone, dashcam, or phone battery died or lost power before writing the final `moov` atom at the end of the file.",
      "An `ffmpeg` recording or remux job was force-killed (`SIGKILL` / `kill -9`) instead of stopping cleanly with `q` or `SIGINT`, leaving an unfinalized `mdat` box.",
      "An interrupted download or transfer stopped before reaching the tail of a non-faststart MP4/MOV/M4A file.",
      "The file is actually an incomplete chunk or encrypted/DRM-wrapped stream rather than a standard ISOBMFF container.",
    ],
    steps: [
      {
        title: "Confirm whether moov is missing or just damaged",
        detail:
          "Drop the broken MP4, MOV, or M4A file into the repair dropzone above. If only the box sizes or `ftyp` header are corrupted, RepairAnyFile fixes them automatically in one click.",
      },
      {
        title: "Provide a healthy reference clip if prompted",
        detail:
          "When `moov` is completely missing, attach a short playable clip (even 2–3 seconds works) recorded on the same camera, phone, or OBS profile with identical resolution, frame rate, and codec settings.",
      },
      {
        title: "Preview and verify in the browser",
        detail:
          "Once WebAssembly writes the reconstructed `moov` atom, preview playback directly on the page before downloading the repaired file.",
      },
      {
        title: "Re-mux with FFmpeg faststart for streaming",
        detail:
          "After downloading, optionally run `ffmpeg -i fixed.mp4 -c copy -movflags +faststart streamable.mp4` to move the `moov` atom to the front of the file without re-encoding.",
      },
    ],
    cannotRecover: [
      "Files whose `mdat` media payload contains all zeros (`00 00 00 ...`) or random overwritten sectors from a formatted card.",
      "Rebuilding a missing `moov` atom accurately without a matching healthy reference clip from the same encoder profile.",
      "Files larger than your browser tab's available WebAssembly memory (for multi-gigabyte footage, use desktop tools like `untrunc`).",
    ],
    faqs: [
      {
        question: "Can FFmpeg itself fix 'moov atom not found'?",
        answer:
          "No. FFmpeg requires an existing `moov` box to parse track codecs and frame offsets, so flags like `-err_detect ignore_err` or `-c copy` fail with the exact same error before reading a single frame.",
      },
      {
        question: "What makes a good reference video for moov reconstruction?",
        answer:
          "A short playable clip recorded by the exact same camera, phone, or OBS encoder settings—matching codec (H.264/HEVC), resolution, frame rate, and audio sample rate.",
      },
      {
        question: "Why does faststart prevent this error during uploads?",
        answer:
          "With `-movflags +faststart`, the `moov` atom sits near the start of the file instead of the end, so even partially downloaded clips remain readable in browsers and players.",
      },
      PRIVACY_FAQ("MP4, MOV, or M4A recording"),
    ],
    relatedGuides: [
      "mp4-moov-atom-not-found",
      "quicktime-cannot-open-mov",
      "m4a-audio-wont-play",
    ],
  },
  {
    slug: "jpeg-not-a-jpeg-file-starts-with",
    formatSlug: "jpeg",
    headline: "Fix 'Not a JPEG file: starts with 0x...' (libjpeg / Pillow / OpenCV)",
    metaTitle: "Fix 'Not a JPEG File: Starts With 0x...' Error - RepairAnyFile",
    metaDescription:
      "Fix libjpeg, Pillow, and OpenCV 'Not a JPEG file: starts with 0x...' errors by repairing missing SOI headers or identifying the real file format locally.",
    symptom:
      "Image pipelines using `libjpeg`, `libjpeg-turbo`, Python Pillow (`PIL.UnidentifiedImageError`), ImageMagick, or OpenCV fail with `Not a JPEG file: starts with 0x...` (common codes include `0x00 0x00`, `0x89 0x50`, `0x52 0x49`, or `0x3c 0x21`).",
    intro:
      "Every compliant JPEG file must start with the 2-byte Start of Image (`SOI`) marker `FF D8`, followed immediately by a valid marker segment starting with `FF` (such as `FF E0` for JFIF, `FF E1` for EXIF, or `FF DB` for quantization tables). When `libjpeg` reads any other two leading bytes, it aborts immediately and prints those exact hex bytes in the error message. Sometimes the JPEG data is simply missing or prepended with junk bytes; other times the file isn't a JPEG at all—just a PNG, WebP, HEIC, or HTML error page wearing a `.jpg` extension.",
    howWeFixIt:
      "RepairAnyFile inspects the exact leading bytes first. If valid JPEG markers (`FF E0`, `FF E1`, `FF DB`, `FF C0`, `FF DA`) exist after leading garbage or corrupted header bytes, the `repair-image` JPEG engine strips the stray prefix, restores the `FF D8` Start of Image marker, balances missing `FF D9` End of Image trailers, and confirms the result renders inside the browser. If the bytes actually belong to PNG (`89 50`), WebP (`52 49`), GIF (`47 49`), BMP (`42 4D`), or HEIC (`ftyp`), it identifies the true format immediately so you don't waste time trying to decode it as JPEG.",
    causes: [
      "A `.jpg` file is actually a PNG (`0x89 0x50`), WebP (`0x52 0x49`), GIF (`0x47 0x49`), or HEIC photo downloaded with the wrong file extension.",
      "An API or scraper saved an HTTP error page (`0x3c 0x21` = `<!`, or `0x7b 0x22` = `{\"`) directly to disk as `image.jpg`.",
      "Leading null bytes (`0x00 0x00`) or garbage bytes were prepended during a broken upload, buffer concatenation, or SD-card recovery.",
      "A truncated or corrupted first sector overwrote the `FF D8` SOI marker while leaving the rest of the JPEG markers and entropy-coded scan intact.",
    ],
    steps: [
      {
        title: "Decode the two hex bytes from the error message",
        detail:
          "`0x89 0x50` = PNG, `0x52 0x49` = WebP (RIFF), `0x47 0x49` = GIF, `0x42 0x4d` = BMP, `0x3c 0x21` = HTML (`<!`), `0x7b 0x22` = JSON (`{\"`), `0x00 0x00` = zeroed/corrupted header or HEIC/MP4 `ftyp` box.",
      },
      {
        title: "Verify the full signature in File Identifier",
        detail:
          "Drop the file into `/tools/file-identifier` to see its first bytes and true detected format offline. If it is actually a PNG or WebP, renaming the extension or converting it fixes `libjpeg` immediately.",
      },
      {
        title: "Repair damaged or missing SOI headers",
        detail:
          "For genuine JPEGs starting with `0x00 0x00` or stray prefix bytes, drop the file above. WebAssembly strips leading junk, restores `FF D8`, appends a missing `FF D9` EOI trailer if needed, and displays a live visual preview.",
      },
      {
        title: "Validate in Pillow / OpenCV after downloading",
        detail:
          "Download the repaired image and re-run `PIL.Image.open('fixed.jpg').verify()` or `cv2.imread('fixed.jpg')` in your pipeline.",
      },
    ],
    cannotRecover: [
      "HTML/JSON error responses (`0x3c 0x21` / `0x7b 0x22`) that never contained image data.",
      "Files whose entire quantization (`DQT`) and Huffman (`DHT`) tables were wiped alongside the header and never appear anywhere in the file.",
      "All-zero files recovered from deleted/TRIMmed SSD sectors.",
    ],
    faqs: [
      {
        question: "What does 'starts with 0x89 0x50' mean?",
        answer:
          "It means the file is actually a PNG image (magic bytes `89 50 4E 47`) saved with a `.jpg` extension. Renaming it to `.png` or opening it via Pillow/ImageMagick fixes the error.",
      },
      {
        question: "What does 'starts with 0x52 0x49' mean?",
        answer:
          "Those are the ASCII letters `RI` from `RIFF`, which almost always means a WebP image downloaded from the web with a `.jpg` filename.",
      },
      {
        question: "Can RepairAnyFile fix 'starts with 0x00 0x00'?",
        answer:
          "Yes, if valid JPEG markers (`FF E0`, `FF DB`, `FF C0`, `FF DA`) still survive later in the file. If the entire file is zeros, no image data remains to recover.",
      },
      PRIVACY_FAQ("JPEG image"),
    ],
    relatedGuides: [
      "jpeg-invalid-marker",
      "photoshop-invalid-jpeg-marker",
      "windows-photos-unsupported-file-format",
    ],
  },
  {
    slug: "wav-file-riff-header-corrupted-audacity",
    formatSlug: "wav",
    headline: "Fix Audacity & Python wave.Error: 'file does not start with RIFF id'",
    metaTitle: "Fix WAV 'Does Not Start With RIFF ID' Error Free - RepairAnyFile",
    metaDescription:
      "Fix Python wave.Error and Audacity 'file does not start with RIFF id' errors on WAV recordings by restoring RIFF/WAVE headers locally.",
    symptom:
      "Python's `wave.open()` raises `wave.Error: file does not start with RIFF id`, or Audacity displays an import error when trying to open a `.wav` recording.",
    intro:
      "Standard uncompressed WAV files follow Microsoft's RIFF container format: the first 4 bytes must spell `RIFF` (`52 49 46 46`), followed by a 32-bit little-endian file size, followed by `WAVE` (`57 41 56 45`). Python's built-in `wave` module and many DAWs reject the file immediately if those first bytes are zeroed, flipped, shifted, or belong to another audio format like MP3, M4A, or FLAC. RepairAnyFile restores broken `RIFF`/`WAVE` headers and recalculates `riff_size` and `data` chunk lengths completely offline in your browser—while leaving healthy WAVs with trailing metadata (`LIST`, `bext`, `id3 `) byte-for-byte unchanged.",
    howWeFixIt:
      "The `repair-audio` engine uses shared RIFF helpers from `repair-core` to inspect the leading signature, validate the `fmt ` chunk, locate the audio `data` chunk, and fix wrong `RIFF` or `data` chunk sizes when recording ended abruptly. If trailing broadcast metadata chunks (`LIST`, `bext`, `id3 `) already match the valid `data` length, RepairAnyFile preserves them untouched so healthy files come back byte-identical. You can listen immediately via the inline `<audio>` preview before downloading.",
    causes: [
      "A voice recorder, field mixer, or browser audio capture crashed before writing the final `RIFF` header and `data` chunk size.",
      "The file is actually an MP3, M4A/AAC, OGG, FLAC, or WebM audio stream renamed to `.wav` (Python's `wave` module only reads uncompressed PCM RIFF/WAVE).",
      "A transfer tool prepended stray bytes or zeroed out the first 4–12 bytes of the WAV file.",
      "The file is a raw headerless PCM audio dump (e.g., exported without RIFF headers) that needs container framing.",
    ],
    steps: [
      {
        title: "Check the actual audio format signature",
        detail:
          "Drop the file into `/tools/file-identifier` to see its true leading bytes. If it starts with `ID3` or `FF FB` (MP3), `fLaC` (FLAC), or `ftyp` (M4A), rename the extension or convert it to WAV with FFmpeg (`ffmpeg -i input -c:a pcm_s16le fixed.wav`).",
      },
      {
        title: "Repair corrupted RIFF / WAVE headers locally",
        detail:
          "If it really is a damaged `.wav` file (broken `RIFF`, `WAVE`, or wrong chunk size), drop it above. WebAssembly repairs the RIFF header and chunk lengths in milliseconds with zero uploads.",
      },
      {
        title: "Preview playback before downloading",
        detail:
          "Use the built-in browser audio player to confirm speech, music, and volume levels sound clean without static or speed shifts.",
      },
      {
        title: "Re-test in Python or Audacity",
        detail:
          "Download the repaired `.wav` and open it with `wave.open('fixed.wav', 'rb')` or File → Open in Audacity.",
      },
    ],
    cannotRecover: [
      "Non-WAV formats (MP3, AAC, M4A, OGG, Opus, WebM) that were simply given a `.wav` extension—they need transcoding, not header repair.",
      "WAV files whose raw PCM audio `data` chunk was overwritten with zeros or random noise.",
      "RF64 / W64 files exceeding 4 GB (32-bit RIFF size limit).",
    ],
    faqs: [
      {
        question: "Why does Python wave.open say 'file does not start with RIFF id'?",
        answer:
          "Because Python's standard `wave` module checks that bytes `0..4` equal `b'RIFF'` immediately. Any corrupted header, leading garbage, or non-WAV codec triggers this exact exception.",
      },
      {
        question: "Will RepairAnyFile alter a healthy WAV that has LIST or ID3 metadata?",
        answer:
          "No. When the `data` chunk length is valid and aligned to `block_align` followed by intact metadata chunks, the WAV engine leaves the file byte-for-byte identical.",
      },
      {
        question: "What if Audacity says the file is valid raw data instead of WAV?",
        answer:
          "If the `fmt ` header is completely gone, Audacity's File → Import → Raw Data lets you manually specify sample rate (e.g., 44100/48000 Hz), channels, and signed 16-bit PCM to salvage the audio.",
      },
      PRIVACY_FAQ("WAV audio recording"),
    ],
    relatedGuides: [
      "wav-file-no-sound-header-corrupted",
      "mp3-skipping-corrupted-frames",
      "m4a-audio-wont-play",
    ],
  },
  {
    slug: "json-unexpected-token-trailing-comma",
    formatSlug: "json",
    headline: "Fix JSON 'SyntaxError: Unexpected token' & Trailing Comma Errors",
    metaTitle: "Fix JSON Unexpected Token & Trailing Comma Free - RepairAnyFile",
    metaDescription:
      "Fix JSON 'SyntaxError: Unexpected token', trailing commas, single quotes, and unclosed brackets 100% locally in your browser—no data uploaded.",
    symptom:
      "JavaScript `JSON.parse()` throws `SyntaxError: Unexpected token`, `Expected property name or '}'`, or Python `json.loads()` raises `json.decoder.JSONDecodeError: Expecting property name enclosed in double quotes`.",
    intro:
      "Strict RFC 8259 JSON allows almost no tolerance for hand-edited or log-stream syntax quirks. A single trailing comma before `}` or `]`, an unquoted key, a JavaScript comment (`//`), a stray non-breaking space, or a truncated closing brace breaks `JSON.parse()`, `jq`, and Python's `json.loads()` immediately. Developers often paste sensitive API payloads, config files, or database exports into random online formatters without realizing they are uploading secrets to a third-party server. RepairAnyFile fixes broken JSON syntax 100% locally in Rust and WebAssembly—zero bytes leave your device.",
    howWeFixIt:
      "The `repair-sheet` JSON engine strips UTF-8 BOMs and illegal control characters, removes trailing commas before `}` and `]`, balances unclosed quotes, braces, and brackets left behind by truncated exports, and verifies the resulting output parses cleanly under strict JSON rules. You can also inspect and validate the fixed structure side-by-side without risking API keys, tokens, or user data.",
    causes: [
      "A hand-edited config or fixture file contains a trailing comma after the last property in an object or array (`{\"a\": 1,}`).",
      "An API response, CLI log, or database dump was truncated mid-write, leaving unclosed quotes, `{`, or `[` delimiters.",
      "JavaScript-style single quotes, unquoted object keys, or `//` / `/* */` comments leaked into a strict `.json` file.",
      "A UTF-8 Byte Order Mark (`EF BB BF`) or invisible control byte broke a strict parser at column 1.",
    ],
    steps: [
      {
        title: "Repair the JSON file locally",
        detail:
          "Drop the broken `.json` file into the repair dropzone above. WebAssembly strips BOMs/trailing commas, repairs truncated brackets/quotes, and verifies valid JSON syntax strictly inside your browser tab.",
      },
      {
        title: "Inspect structural diffs if needed",
        detail:
          "Use `/tools/data-validator` to check exact line/column parse status or `/tools/hex-diff` to compare the original bytes against the repaired file before putting it back into production.",
      },
      {
        title: "Download and re-run your parser",
        detail:
          "Verify the repaired copy passes `JSON.parse()`, `python -m json.tool fixed.json`, or `jq . fixed.json` with exit code `0`.",
      },
      {
        title: "Prevent future syntax regressions in CI",
        detail:
          "Add a lightweight `jq empty config.json` or `node -e \"JSON.parse(require('fs').readFileSync('config.json','utf8'))\"` check to your commit hook or CI pipeline so trailing commas and unclosed braces are caught before deployment.",
      },
    ],
    cannotRecover: [
      "Truncated JSON files whose missing payload values were never written to disk (closing brackets restore syntax, not lost fields).",
      "Files that are actually HTML error pages, binary Protobuf/MessagePack blobs, or encrypted payloads renamed to `.json`.",
      "Deeply ambiguous prose or log fragments mixed with multiple unseparated JSON objects (for NDJSON / JSON Lines, validate each line separately with `jq`).",
    ],
    faqs: [
      {
        question: "Why is pasting broken JSON into random online formatters risky?",
        answer:
          "Config files and API exports often contain API keys, JWTs, emails, or internal IDs. RepairAnyFile runs entirely client-side via WebAssembly, so even sensitive `.json` files never touch a server.",
      },
      {
        question: "Does standard JSON allow trailing commas or comments?",
        answer:
          "No. RFC 8259 forbids both trailing commas and `//` or `/* */` comments. Use JSONC or JSON5 only when your parser explicitly supports them.",
      },
      {
        question: "What causes 'Unexpected token' right at position 0?",
        answer:
          "Most often a UTF-8 BOM (`\\uFEFF`) at the start of the file, or an HTML error response (`<` / `<!DOCTYPE html>`) returned instead of JSON.",
      },
      PRIVACY_FAQ("JSON file"),
    ],
    relatedGuides: [
      "json-unexpected-end-of-json-input",
      "csv-garbled-encoding-unclosed-quotes",
      "xml-svg-parsing-error-mismatched-tag",
    ],
  },
];

/** Guides that should be linked from a given /repair/[format] page. */
export function fixGuidesForFormat(formatSlug: string): FixIssueSeoEntry[] {
  const primary = FIX_ISSUE_PAGES.filter((guide) => guide.formatSlug === formatSlug);
  const secondary = FIX_ISSUE_PAGES.filter(
    (guide) => guide.formatSlug !== formatSlug && guide.alsoAppliesTo?.includes(formatSlug),
  );
  return [...primary, ...secondary];
}

/** Related guides for a guide page: explicit list first, then same-format guides. */
export function relatedFixGuides(entry: FixIssueSeoEntry, limit = 4): FixIssueSeoEntry[] {
  const bySlug = new Map(FIX_ISSUE_PAGES.map((guide) => [guide.slug, guide]));
  const ordered = [
    ...entry.relatedGuides,
    ...FIX_ISSUE_PAGES.filter(
      (guide) =>
        guide.formatSlug === entry.formatSlug ||
        guide.alsoAppliesTo?.includes(entry.formatSlug),
    ).map((guide) => guide.slug),
  ];
  const seen = new Set<string>([entry.slug]);
  const result: FixIssueSeoEntry[] = [];
  for (const slug of ordered) {
    if (seen.has(slug)) continue;
    seen.add(slug);
    const guide = bySlug.get(slug);
    if (guide) result.push(guide);
    if (result.length >= limit) break;
  }
  return result;
}
