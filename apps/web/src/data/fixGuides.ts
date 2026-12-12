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
      "Fix WebP, JPEG, and PNG images that trigger 'It looks like we don't support this file format' in Windows Photos by repairing RIFF, SOI, and chunk headers locally.",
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
      "Unsupported proprietary RAW camera formats (.cr3, .nef, .arw) outside our 21 supported formats.",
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
    metaTitle: "Fix 'Unexpected End of Archive' ZIP Error (No Upload) - RepairAnyFile",
    metaDescription:
      "Fix 7-Zip and WinRAR 'Unexpected end of archive' errors locally in your browser by carving PK\\x03\\x04 entries and rebuilding the Central Directory.",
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
