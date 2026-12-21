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
    metaTitle: "Inside a ZIP: Central Directory - RepairAnyFile",
    metaDescription:
      "How ZIP archives store files, why missing Central Directory / EOCD records break Excel/Word/ZIP files, and how local header carving recovers them.",
    summary:
      "Every ZIP, XLSX, DOCX, and PPTX file stores a Local File Header before each entry and a Central Directory at the end. When a download cuts off, the payload is still there—only the trailing index is missing.",
    formatSlug: "zip",
    sections: [
      {
        heading: "1. Two Places Metadata Lives in a ZIP",
        body: "A valid ZIP writes a 30-byte Local File Header (starting with `PK\\x03\\x04`) immediately before each compressed file, followed by the filename, optional extra fields, and the DEFLATE or stored payload. At the very end of the archive, the writer appends a Central Directory repeating every entry's name and byte offset, closed by a 22-byte End of Central Directory (`EOCD`, `PK\\x05\\x06`) record. Most extractors jump straight to the EOCD first and refuse to open the archive if it is missing—even when 99% of the file entries inside are completely intact.",
      },
      {
        heading: "2. How Local Header Carving Works",
        body: "RepairAnyFile scans the archive sequentially for `PK\\x03\\x04` signatures, reads the filename length, extra field length, compression method, and bit-3 Data Descriptor flag (`PK\\x07\\x08`). When the header's compressed size field is zeroed (common in streamed downloads and Office exports), the scanner locates the next valid descriptor or entry boundary, validates CRC32 checksums where available, and synthesizes a fresh Central Directory plus EOCD record at the end of the archive so standard tools can open it normally.",
      },
      {
        heading: "3. Why OOXML Files (DOCX, XLSX, PPTX) Share This Failure",
        body: "Modern Microsoft Office documents and EPUB ebooks are ZIP containers holding XML files and embedded media. If a cloud sync or USB eject cuts off the last few kilobytes, Word, Excel, or PowerPoint reports that the file is unreadable or has an invalid extension. Rebuilding the Central Directory restores access to every intact worksheet, slide, or `word/document.xml` entry inside the package—and the local ZIP salvage tool lets you extract individual entries even when one internal XML file was truncated.",
      },
      {
        heading: "4. What Can and Cannot Be Recovered",
        body: "If the compressed payload for an entry is present and its bytes were not overwritten or zeroed out, rebuilding the Central Directory recovers it losslessly. However, if a download stopped halfway through the last entry, the bytes after the cutoff were never written to disk and cannot be reconstructed. Password-encrypted entries can have their container index rebuilt, though the original password is still required to decrypt the contents.",
      },
    ],
  },
  {
    slug: "why-truncated-mp4s-wont-play",
    title: "Why Truncated MP4s Won't Play: moov Atoms, mdat Boxes, and Crashed Recordings",
    metaTitle: "Why Truncated MP4s Fail: moov & mdat - RepairAnyFile",
    metaDescription:
      "Understand MP4 ftyp, mdat, and moov atoms, why OBS or camera crashes leave unplayable clips, and what container repair can fix locally.",
    summary:
      "MP4 and MOV files store video/audio frames in an `mdat` box and the playback timeline in a `moov` atom. When a recording crashes before writing the `moov` atom or updating `mdat` size, players fail with 0xc00d36c4.",
    formatSlug: "mp4",
    sections: [
      {
        heading: "1. Container Atoms: ftyp, mdat, and moov",
        body: "Every MP4, MOV, and M4A file is a sequence of length-prefixed boxes (also called atoms). The `ftyp` atom at byte 0 identifies the container brand and compatible codecs. The `mdat` box holds the raw compressed H.264, HEVC, or AAC frames. The `moov` atom holds the index: track definitions (`trak`), codec configuration (`avcC`/`hvcC`/`esds`), sample durations, frame sizes, and exact byte offsets (`stco`/`co64`) pointing into `mdat`.",
      },
      {
        heading: "2. Why Crashed Recordings Break Playback",
        body: "Cameras, drones, and screen recorders like OBS write video frames sequentially into `mdat` as you record, leaving `mdat`'s size field as a placeholder (`0` or `1` for 64-bit extended size) until recording stops cleanly. Only when you hit Stop does the recorder finalize `mdat`'s size and flush the `moov` atom to the end of the file. A dead battery, full SD card, or app crash leaves gigabytes of real video frames on disk with no index to decode them.",
      },
      {
        heading: "3. Fixing Atom Sizes vs. Reference-Based moov Rebuild",
        body: "If the `moov` atom is already present and only an `mdat` or container size header is wrong or truncated, RepairAnyFile recalculates the box sizes directly so players open the clip immediately. When `moov` is completely missing, RepairAnyFile accepts a short healthy reference video recorded on the same camera or OBS profile, extracts its codec headers and track parameters, and scans the broken `mdat` payload locally in WebAssembly to reconstruct a playable `moov` index.",
      },
      {
        heading: "4. Practical Limits to Know",
        body: "Container repair never invents missing video frames. If the broken clip was overwritten with zeros or lacks a matching reference file for a missing `moov` atom, RepairAnyFile reports the condition clearly instead of exporting a corrupted placeholder. Always keep a copy of the original recording before experimenting with repairs.",
      },
    ],
  },
  {
    slug: "how-broken-pdfs-get-fixed",
    title: "How Broken PDFs Get Fixed: Scanning Objects and Rebuilding the xref Table",
    metaTitle: "How PDFs Get Fixed: Rebuilding xref - RepairAnyFile",
    metaDescription:
      "Learn how PDF object streams, byte-offset xref tables, and %%EOF trailers work—and how corrupted PDFs are repaired in-browser.",
    summary:
      "PDF readers jump straight to the `%%EOF` marker and `xref` byte-offset table at the end of a file. Leading garbage bytes or truncated trailers break every offset—until the `xref` table is rebuilt.",
    formatSlug: "pdf",
    sections: [
      {
        heading: "1. Why Leading Garbage Breaks Every Page",
        body: "A PDF's cross-reference (`xref`) table stores exact 10-digit byte offsets measured from byte 0 (`%PDF-`). If an email gateway, download manager, or recovery tool prepends even a few junk bytes—or drops a trailing newline—every single entry in the `xref` table points to the wrong offset. Readers like Acrobat, Chrome, and Preview immediately abort with 'damaged and could not be repaired' even though every page object is intact.",
      },
      {
        heading: "2. Scanning `N 0 obj` Records and Rebuilding the Trailer",
        body: "RepairAnyFile first strips any leading garbage bytes before the `%PDF-` header signature. It then walks the file to locate every indirect object definition (`N G obj`), records each object's true byte offset from the normalized start of the file, identifies the `/Root` catalog and `/Info` dictionary references, writes a fresh `xref` table and `trailer` block with accurate `startxref`, and appends the closing `%%EOF` marker.",
      },
      {
        heading: "3. Fast Streaming Fixes for Large PDFs",
        body: "For PDFs larger than 25 MB that are only missing a trailing `%%EOF` marker or have minor header damage, the Web Worker uses an edge-patch streaming path (`File.slice()`) that inspects only the first and last 64 KB. That avoids loading hundreds of megabytes of embedded images into WebAssembly memory while still producing a clean, valid download.",
      },
      {
        heading: "4. When a PDF Cannot Be Fully Recovered",
        body: "Rebuilding `xref` recovers structure and text/image streams that are still present on disk. It cannot decrypt an encrypted PDF without the password, and it cannot recreate pages whose compressed streams were truncated mid-download or overwritten with zeros. In partially truncated files, intact earlier pages often remain readable after trailer reconstruction.",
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
        heading: "1. PNG Chunks, Zlib Headers, and CRC32 Checksums",
        body: "Every PNG file starts with the 8-byte signature `89 50 4E 47 0D 0A 1A 0A` followed by length-prefixed chunks (`IHDR`, `IDAT`, `IEND`). Each chunk ends with a 4-byte CRC32 checksum computed over its type and data. When a transfer flips a single byte, mismatches a checksum, or drops `IEND`, viewers reject the entire image. RepairAnyFile restores the PNG signature, validates `IHDR` dimensions, repairs damaged `IDAT` zlib headers (`0x78 0x9C`), recomputes chunk CRC32 values, trims post-`IEND` garbage, and appends a missing `IEND` chunk.",
      },
      {
        heading: "2. JPEG Marker Segments (SOI, DQT, DHT, SOS, EOI)",
        body: "Baseline JPEGs are structured as a sequence of `0xFFxx` marker segments before the entropy-coded pixel scan (`SOS`, `0xFFDA`). Viewers fail if the leading Start of Image (`SOI`, `0xFFD8`) is missing, an EXIF `APP1` segment has a corrupted length field, or the End of Image (`EOI`, `0xFFD9`) is cut off. RepairAnyFile strips leading junk before `0xFFD8`, quarantines or removes malformed `APP1` metadata blocks, injects standard Huffman (`DHT`) tables when missing from stripped camera streams, and appends `EOI`.",
      },
      {
        heading: "3. Partial Canvas Salvage for Damaged Scans",
        body: "Because JPEG compresses pixels sequentially in Minimum Coded Units (MCUs) from top to bottom, a mid-file bit error often corrupts only the lower portion of a photo. Once the marker header is valid, RepairAnyFile decodes the surviving top portion locally in your browser so you can preview what survived and export a clean PNG snapshot without touching any server.",
      },
      {
        heading: "4. Preventing Quality Loss",
        body: "All container-level fixes—header restoration, CRC32 recalculation, and malformed EXIF removal—leave the original compressed image data untouched. Re-encoding to PNG via Canvas is only offered as an optional fallback when the original bitstream cannot be decoded cleanly as-is.",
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
        body: "Operating systems use filename extensions like `.jpg` or `.pdf` as hints for which app to launch, but they say nothing about what is actually inside the file. When CHKDSK recovers orphaned disk clusters into `FILE0000.CHK`, or a browser saves an incomplete download as `.tmp` or `.part`, the extension is lost. Inspecting the first 16 bytes immediately reveals the true format: `FF D8 FF` for JPEG, `89 50 4E 47` for PNG, `%PDF-` for PDF, `PK\\x03\\x04` for ZIP/DOCX/XLSX/EPUB, and `SQLite format 3\\0` for SQLite.",
      },
      {
        heading: "2. Distinguishing Container Families",
        body: "Several distinct formats share the same outer container signature. Both MP4 videos, QuickTime MOV clips, M4A audio, and HEIC photos use the ISO Base Media `ftyp` box at byte 4, so RepairAnyFile checks both the major and compatible brand codes inside `ftyp` to avoid routing a HEIC photo to a video repair engine. Similarly, ZIP archives are inspected for `mimetype` (EPUB) or OOXML entries (`DOCX`, `XLSX`, `PPTX`), and RIFF containers check the form type (`WAVE`, `WEBP`, or `AVI `).",
      },
      {
        heading: "3. Handling Corrupted or Zeroed Leading Bytes",
        body: "When the very first bytes of a file are overwritten or shifted by junk data, simple prefix matching fails. RepairAnyFile falls back to scanning secondary internal markers—such as `IHDR` for PNG, `APP0`/`DQT` for JPEG, `ftyp` for MP4/MOV, or `PK\\x03\\x04` for ZIP—and combines those signals with any filename hint to choose the safest repair path.",
      },
      {
        heading: "4. Inspect Before Renaming",
        body: "Use the local File Identifier tool to inspect unknown `.chk`, `.bin`, or extensionless files in your browser. Knowing the true container format before attempting recovery prevents accidental double-damage and ensures you pick the right viewer after repair.",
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
        body: "Bytes 0–15 store the ASCII magic string `SQLite format 3\\0`. Bytes 16–17 store the big-endian page size in bytes (a power of two between 512 and 65536, where `1` represents 65536). Bytes 28–31 store the total database size in pages, bytes 32–35 point to the first freelist trunk page, and bytes 36–39 record the total freelist page count. If a crash or truncated copy leaves those numbers out of sync with the actual file length, SQLite refuses to open the database.",
      },
      {
        heading: "2. Page Alignment & Safe Trimming",
        body: "Because SQLite files are strictly organized into fixed-size pages, trailing partial bytes from an interrupted write break page-count checks. RepairAnyFile validates and restores the magic signature, snaps the file size down to the nearest complete page boundary, updates the 32-bit page count in bytes 28–31, and clears invalid freelist trunk pointers that point past the end of the file.",
      },
      {
        heading: "3. Check Your WAL and Journal Files First",
        body: "When SQLite runs in Write-Ahead Logging (WAL) mode, recent transactions live in the companion `-wal` file alongside the main `.db` file. Before repairing a main database file, always back up the `.db`, `-wal`, and `-shm` files together so you do not discard uncommitted rows that are still intact in the journal.",
      },
      {
        heading: "4. What Container Repair Cannot Fix",
        body: "Header geometry repair restores access to databases that fail due to signature damage, bad page counts, or trailing partial pages. If internal B-tree table pages themselves were overwritten with zeros or corrupted in the middle of the file, SQLite's own `PRAGMA integrity_check` or `.recover` CLI command should be used on a backup copy to dump surviving rows.",
      },
    ],
  },
  {
    slug: "exif-metadata-and-jpeg-markers",
    title: "EXIF APP1 Metadata, Privacy Risks, and Lossless Marker Stripping",
    metaTitle: "EXIF APP1 Metadata & Lossless Stripping - RepairAnyFile",
    metaDescription:
      "See how JPEG APP1 EXIF, PNG eXIf/tEXt, and WebP EXIF chunks store GPS and camera data—and why stripping them preserves 100% pixel quality.",
    summary:
      "Cameras embed GPS coordinates, timestamps, and device serials inside `APP1` (`0xFFE1`) segments. Stripping those segments removes private metadata without re-compressing a single pixel.",
    formatSlug: "jpeg",
    sections: [
      {
        heading: "1. Where Photos Hide Private Data",
        body: "Smartphones and cameras embed rich metadata inside every captured photo. JPEGs store TIFF-formatted IFD directories inside `APP1` (`0xFFE1`, prefixed with `Exif\\0\\0`) as well as XMP packets and IPTC captions. PNGs store metadata in `tEXt`, `iTXt`, `zTXt`, and `eXIf` chunks, while WebP images keep `EXIF` and `XMP ` inside RIFF subchunks. These blocks routinely include exact GPS coordinates, capture timestamps, camera model, lens details, and device serial numbers.",
      },
      {
        heading: "2. Lossless Removal vs. Re-Encoding",
        body: "Many privacy tools and image editors remove metadata by decoding the photo to pixels and saving a brand-new JPEG. For lossy formats like JPEG, that second compression pass degrades sharpness and introduces generation loss—and often inflates file size. Container-level stripping drops only the metadata segments while copying the compressed `SOS` image scan verbatim, preserving 100% of the original pixel quality.",
      },
      {
        heading: "3. Orientation & Color Profiles",
        body: "Not all metadata is sensitive. Stripping EXIF tags can remove the Orientation tag (causing portrait photos to appear rotated in older viewers) if not handled carefully. Color profiles (`ICC_PROFILE` in `APP2` for JPEG, `iCCP` for PNG) affect color accuracy rather than privacy, so good privacy cleaners leave color data intact while removing identifying tags.",
      },
      {
        heading: "4. Verify Locally Before Sharing",
        body: "With RepairAnyFile's EXIF Privacy Cleaner, metadata inspection and removal run completely inside a local Web Worker. Your original photos never leave your device, and you can inspect the cleaned download immediately to confirm GPS coordinates and camera serials are gone before uploading or sharing.",
      },
    ],
  },
  {
    slug: "wav-riff-chunks-and-audio-headers",
    title: "WAV RIFF Chunks, Data Alignment, and Why Recordings Show 0:00 Duration",
    metaTitle: "WAV RIFF Chunks & 0:00 Duration Fix - RepairAnyFile",
    metaDescription:
      "Learn how WAV RIFF and data chunk sizes control audio duration, why power-loss leaves 0x00000000 headers, and how streaming patching fixes multi-GB WAVs.",
    summary:
      "Voice recorders write `RIFF` and `data` chunk sizes as `0` until recording stops. Patching those two 32-bit integers via `File.slice()` restores full playback on even multi-gigabyte recordings.",
    formatSlug: "wav",
    sections: [
      {
        heading: "1. Two Size Fields That Break WAV Playback",
        body: "A standard WAV file begins with a 12-byte RIFF header (`RIFF`, 32-bit little-endian size, `WAVE`) followed by subchunks such as `fmt ` (sample rate, channel count, bit depth) and `data` (raw PCM audio samples). Offset 4 must equal `file_size - 8`, and the 4 bytes right after `data` must equal the PCM payload byte count. When a voice recorder, field mic, or DAW crashes mid-session, both size fields stay `0x00000000` and players report 0:00 duration or refuse to play.",
      },
      {
        heading: "2. Block Alignment & Trailing Partial Frames",
        body: "Uncompressed PCM audio stores samples in fixed-size frames equal to `nBlockAlign = channels × (bitsPerSample / 8)`. For example, 16-bit stereo PCM uses 4 bytes per frame. If a power loss cuts the file off in the middle of a frame, some audio editors produce loud static or fail to import the file. Trimming the trailing 1–3 orphaned bytes restores clean frame alignment without affecting the rest of the recording.",
      },
      {
        heading: "3. Constant-Memory Streaming Patching for Large WAVs",
        body: "Because only the leading header bytes need to change, RepairAnyFile uses `File.slice()` to patch WAV files larger than 25 MB in constant memory. The browser reads just the first 64 KB into WebAssembly, rewrites the `RIFF` and `data` size fields, and stitches the patched header back onto the untouched audio payload as a downloadable `Blob`—even for 2 GB+ studio sessions.",
      },
      {
        heading: "4. The 4 GB RIFF Limit",
        body: "Classic 32-bit RIFF headers can represent file sizes up to 4 GiB (`0xFFFFFFFF`). RepairAnyFile explicitly checks for files above this limit rather than writing a truncated 32-bit size field. For recordings over 4 GB, use a tool supporting RF64 or Wave64 containers.",
      },
    ],
  },
];
