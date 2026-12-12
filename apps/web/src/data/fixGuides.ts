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
    metaTitle: "Fix \"Invalid JPEG Marker\" Error - RepairAnyFile",
    metaDescription:
      "Resolve 'Invalid JPEG marker' or 'Not a JPEG file' errors in seconds without uploading your photos. Learn the causes, the fix, and what can't be recovered.",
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
    metaTitle: "Fix ZIP \"End-of-Central-Directory Signature Not Found\" - RepairAnyFile",
    metaDescription:
      "Recover files from truncated ZIP archives failing with 'End-of-central-directory signature not found' locally. Causes, fix steps, and limits.",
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
      "Inspect MP4 atoms, repair truncated mdat media sizes, and diagnose missing moov atoms locally in your browser — with an honest look at what can be fixed.",
    symptom:
      "Video players fail with 'moov atom not found' or 'Invalid data found' on an interrupted phone or screen recording.",
    intro:
      "MP4 and MOV files are made of 'atoms' (boxes). The mdat atom holds the raw audio and video samples; the moov atom is the index that tells a player the codecs, the frame size, and where every frame sits in mdat. Most cameras and recorders write moov last, when recording stops. If the recording is interrupted, moov is never written — and without it, players have no idea how to read the data, hence 'moov atom not found'.",
    howWeFixIt:
      "RepairAnyFile walks the top-level `ftyp`, `moov`, and `mdat` atoms, rewrites a zeroed or overlong `mdat` size to match the end of the file, and tells you clearly when the `moov` index is missing. It does not rebuild a missing `moov` atom.",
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
