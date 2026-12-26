import type { FormatStep } from "./formats";

export interface RecoveryScenarioEntry {
  slug: string;
  headline: string;
  metaTitle: string;
  metaDescription: string;
  situation: string;
  /** One punchy sentence for the home page Recovery Guide card. */
  cardSummary: string;
  intro: string;
  howWeFixIt: string;
  primaryFormatSlug: string;
  recommendedFormats: string[];
  recommendedTool: {
    label: string;
    href: string;
    description: string;
  };
  causes: string[];
  steps: FormatStep[];
  cannotRecover: string[];
  faqs: { question: string; answer: string }[];
}

export const RECOVERY_SCENARIOS: RecoveryScenarioEntry[] = [
  {
    slug: "gopro-dji-corrupted-video",
    headline: "Recover Corrupted GoPro & DJI Drone MP4/MOV Videos",
    metaTitle: "Recover Corrupted GoPro & DJI MP4s - RepairAnyFile",
    metaDescription:
      "Fix unplayable GoPro and DJI drone MP4/MOV clips after battery loss or crash locally in your browser. Repairs mdat lengths and rebuilds missing moov atoms.",
    cardSummary: "Battery died mid-flight? Rebuild the missing index so the clip plays again.",
    situation:
      "Your GoPro, DJI Mini/Mavic, or action camera lost battery mid-flight or crashed before stopping the recording, leaving a huge `.mp4` or `.mov` file that won't play.",
    intro:
      "Action cameras and drones stream H.264/HEVC video and AAC audio continuously into the `mdat` box on the microSD card, then write the `moov` playback index only when you press Stop. If power cuts out mid-flight, the raw video footage is still sitting on the card inside `mdat`, but players fail with `0xc00d36c4` or 'moov atom not found' because the container index was never finalized. Because the compressed video frames themselves are usually intact, container-level reconstruction can turn an unplayable multi-hundred-megabyte file back into a standard MP4 or MOV that opens in VLC, QuickTime, and editing software.",
    howWeFixIt:
      "RepairAnyFile inspects the `ftyp`, `mdat`, and `moov` boxes in WebAssembly, patches zeroed or overlong `mdat` atom sizes so players know where media data ends, and lets you attach a short working clip from the same GoPro/DJI camera to reconstruct a playable `moov` index locally with zero server uploads.",
    primaryFormatSlug: "mp4",
    recommendedFormats: ["mp4", "mov", "jpeg"],
    recommendedTool: {
      label: "Inspect Video Atoms",
      href: "/inspect",
      description: "Check whether ftyp, mdat, and moov boxes are present before repairing.",
    },
    causes: [
      "Drone or action camera battery died mid-recording before the `moov` atom could be written.",
      "Crash impact ejected the microSD card or cut power before the filesystem flushed.",
      "microSD card filled to 100% capacity while recording high-bitrate 4K footage.",
      "Card was removed from the reader before finalizing.",
    ],
    steps: [
      {
        title: "Stop writing to the microSD card",
        detail:
          "Copy the broken `.mp4` or `.mov` to your computer first and avoid recording new clips onto the same card until recovery is complete.",
      },
      {
        title: "Drop the broken clip & check atoms",
        detail:
          "Drop the unplayable file above (up to 512 MB on desktop, 150 MB on mobile). RepairAnyFile automatically repairs zeroed `mdat` sizes.",
      },
      {
        title: "Attach a healthy reference clip if moov is missing",
        detail:
          "Record a 5-second working clip using the exact same camera, resolution, and frame rate, then click Select Reference Video so the engine can rebuild the `moov` index.",
      },
      {
        title: "Download & test in VLC or QuickTime",
        detail:
          "Save the repaired clip and play it locally. HEVC/4K clips may require VLC or QuickTime if your browser lacks hardware codec support.",
      },
    ],
    cannotRecover: [
      "Footage overwritten by newer recordings on the microSD card—always stop recording to the card immediately until you copy off the broken clip.",
      "Clips larger than the in-browser memory limit (512 MB desktop / 150 MB mobile); for multi-gigabyte 4K files, use a desktop recovery tool such as `untrunc`.",
      "Files where the `mdat` sector itself contains only `0x00` zeros because the camera never flushed any encoded frames to the flash controller.",
    ],
    faqs: [
      {
        question: "Why is my GoPro/DJI file 400 MB if it says 0:00 duration?",
        answer:
          "The 400 MB is your actual video and audio stream inside `mdat`. Only the trailing `moov` index and `mdat` size header were lost when power cut out. Once the container header and `moov` sample tables are rebuilt, players can seek and decode every intact frame.",
      },
      {
        question: "What kind of reference video works best for DJI/GoPro recovery?",
        answer:
          "A short 5–10 second healthy clip recorded on the exact same camera model, resolution, FPS, and codec settings (for example 4K 60fps H.264). Matching settings ensure the reconstructed `stsd` decoder config and timescale align cleanly with the broken `mdat` stream.",
      },
      {
        question: "Are my drone or action camera videos uploaded to a server?",
        answer:
          "No. Both the broken video and the reference video are processed 100% locally in WebAssembly inside your browser tab, so private or commercial footage never leaves your device.",
      },
    ],
  },
  {
    slug: "obs-crashed-recording",
    headline: "Fix Unplayable OBS Studio MP4/MOV Recordings After a Crash",
    metaTitle: "Fix Crashed OBS MP4 Recordings - RepairAnyFile",
    metaDescription:
      "Recover OBS Studio MP4 or MOV recordings that won't open after a PC crash or power loss. Repairs mdat lengths and rebuilds missing moov atoms in-browser.",
    cardSummary: "OBS crashed before you hit Stop? Get the recording playing again.",
    situation:
      "OBS Studio crashed, Windows froze, or power went out while recording directly to `.mp4` or `.mov`, leaving an unplayable video file.",
    intro:
      "When OBS records directly to MP4 instead of MKV, it writes H.264/AAC frames continuously into `mdat` and waits until you click Stop Recording to write the `moov` atom. A crash, GPU driver reset, or force-quit leaves an unfinalized `mdat` box and no `moov` index, triggering errors like `0xc00d36c4` or 'moov atom not found'. Even though Windows Media Player and Premiere refuse to open the file, the encoded screen frames and microphone/desktop audio tracks are still sitting inside `mdat` waiting to be indexed.",
    howWeFixIt:
      "RepairAnyFile checks the container structure in WebAssembly, clamps `mdat` size to the actual file length, and rebuilds missing `moov` metadata when you provide a short healthy OBS clip recorded with the same output settings—all without uploading your private screen recording. You can also verify whether `ftyp` and `mdat` are intact beforehand in `/inspect`.",
    primaryFormatSlug: "mp4",
    recommendedFormats: ["mp4", "mov", "wav"],
    recommendedTool: {
      label: "Inspect MP4 Box Structure",
      href: "/inspect",
      description: "Verify if ftyp, mdat, and moov atoms exist in your OBS recording.",
    },
    causes: [
      "OBS Studio crashed or was killed via Task Manager before finalizing the MP4.",
      "Windows BSOD, GPU driver reset, or power outage interrupted the recording.",
      "Recording drive ran out of free disk space mid-session, preventing OBS from writing the `moov` index.",
      "External USB capture drive disconnected or entered sleep mode while OBS was still writing frames.",
    ],
    steps: [
      {
        title: "Keep a backup of the raw OBS output",
        detail:
          "Duplicate the crashed `.mp4` or `.mov` file into a separate folder before attempting any edits or remuxing so you always have the untouched original recording.",
      },
      {
        title: "Inspect atoms first if unsure",
        detail:
          "You can drop the file into `/inspect` to see whether `ftyp` and `mdat` are intact and confirm whether `moov` is missing before running repair.",
      },
      {
        title: "Drop the file into RepairAnyFile",
        detail:
          "Drop the file above (up to 512 MB on desktop, 150 MB on mobile). The WebAssembly engine scans `ftyp`, `mdat`, and `moov` boxes and repairs zeroed `mdat` bounds automatically.",
      },
      {
        title: "Attach a 5-second test recording from OBS",
        detail:
          "If the `moov` index is missing, open OBS without changing your output profile, record a short 5-second healthy clip with the same encoder, resolution, FPS, and audio sample rate, and attach it as the reference video.",
      },
      {
        title: "Switch OBS to MKV for future recordings",
        detail:
          "After downloading and verifying your recovered clip in VLC, set OBS Recording Format to MKV (with automatic remux to MP4 enabled) so future crashes never lose the container index again.",
      },
    ],
    cannotRecover: [
      "Multi-gigabyte OBS recordings exceeding the 512 MB browser memory cap (use desktop `untrunc` for >512 MB files).",
      "Recordings where the disk never flushed any `mdat` frames or sectors were zero-filled after the crash.",
      "Streams encoded with corrupted hardware encoder packets inside an otherwise valid container; container repair cannot reconstruct missing video keyframes.",
    ],
    faqs: [
      {
        question: "Can I use any OBS MP4 as the reference video?",
        answer:
          "Use a clip recorded with the exact same OBS video encoder, resolution, FPS, and audio sample rate for reliable `moov` reconstruction. Recording a quick 5-second test clip right after the crash usually produces an ideal match.",
      },
      {
        question: "Why does OBS warn against recording directly to MP4?",
        answer:
          "MP4 requires finalizing the `moov` index at the end of the recording, whereas MKV writes resilient clusters continuously so an unexpected crash only loses the last second of video.",
      },
      {
        question: "Does RepairAnyFile upload my screen recording?",
        answer:
          "Never. All video parsing and reconstruction happen inside your browser's WebAssembly sandbox with zero network transfers.",
      },
    ],
  },
  {
    slug: "sd-card-corrupted-photos",
    headline: "Repair Corrupted Photos Recovered From an SD Card or USB Drive",
    metaTitle: "Repair Corrupted SD Card Photos - RepairAnyFile",
    metaDescription:
      "Fix half-gray, unreadable, or invalid-marker JPEG, PNG, and WebP photos recovered from formatted or corrupted SD cards 100% locally in your browser.",
    cardSummary: "Fix photos that won’t open after rescue from a failing SD card or USB drive.",
    situation:
      "You recovered photos from a failing SD card or USB stick, but half of them won't open in Windows Photos/Photoshop or show 'invalid JPEG marker'.",
    intro:
      "File carving tools like PhotoRec, Recuva, or Disk Drill often recover JPEG and PNG files with damaged leading signatures, missing `DHT` Huffman tables, malformed EXIF `APP1` segments, or missing `EOI`/`IEND` trailers. Because flash controllers write wear-leveled blocks out of order when a card fails or is pulled early, the underlying image data is often still present while standard viewers reject the file on sight with 'invalid JPEG marker' or 'unsupported format'.",
    howWeFixIt:
      "RepairAnyFile strips junk bytes before `SOI`, quarantines broken EXIF `APP1` headers, injects baseline `DHT` tables, fixes PNG chunk CRC32 checksums, and lets you batch-repair dozens of SD card photos into a single ZIP download—all locally in WebAssembly without uploading personal photos. Any truncated JPEG or PNG that decodes partially can also be exported as a clean PNG.",
    primaryFormatSlug: "jpeg",
    recommendedFormats: ["jpeg", "png", "tiff", "webp"],
    recommendedTool: {
      label: "Identify Renamed .bin/.chk Photos",
      href: "/tools/file-identifier",
      description: "Detect JPEG, PNG, or TIFF magic bytes inside recovered .chk or .bin files.",
    },
    causes: [
      "SD card was pulled from the camera or PC without safely ejecting, interrupting FAT/exFAT directory updates.",
      "Recovery software carved JPEG/PNG fragments with trailing sector garbage or missing `EOI`/`IEND` markers.",
      "Corrupted EXIF `APP1` segment written by failing flash memory causing Photoshop and Windows Photos to abort.",
      "Photos recovered without extensions or with wrong `.chk`/`.bin` names that prevent apps from recognizing them.",
      "Camera battery died mid-burst while the buffer was still flushing JPEG scan segments onto the card.",
    ],
    steps: [
      {
        title: "Stop writing to the SD card immediately",
        detail:
          "Back up all recovered files onto your computer's internal drive first. Never save repaired files back onto the failing SD card or USB stick while recovery is still underway.",
      },
      {
        title: "Identify unknown .bin or .chk photos if needed",
        detail:
          "If your recovery tool produced generic `.bin` or `.chk` filenames, drop them into `/tools/file-identifier` to detect JPEG, PNG, or TIFF magic bytes locally.",
      },
      {
        title: "Batch-drop your recovered photos",
        detail:
          "Select multiple `.jpg`, `.png`, or `.tiff` files at once. All marker scanning, EXIF quarantine, and CRC32 fixes happen locally in your browser with zero uploads.",
      },
      {
        title: "Inspect repaired previews & salvage partial frames",
        detail:
          "Check each repaired photo right in the UI. If a JPEG or PNG was truncated mid-frame on the failing flash card, click Export Salvaged PNG to save the intact upper portion cleanly.",
      },
      {
        title: "Download all repaired photos as a ZIP",
        detail:
          "Click Download All as ZIP to save all recovered images in one click without renaming or overwriting your original carved files.",
      },
    ],
    cannotRecover: [
      "Photos whose `DQT` quantization tables or compressed scan blocks were overwritten by newer files written to the SD card.",
      "Proprietary camera RAW files (.cr3, .nef, .arw) that use vendor-specific sensor formats outside standard JPEG/PNG/TIFF.",
      "Zero-byte or `0x00`-filled carved fragments where flash memory never retained the image payload, or heavily fragmented cards where clusters are out of order.",
    ],
    faqs: [
      {
        question: "Can I repair 20+ SD card photos at once?",
        answer:
          "Yes. Drop a batch of photos into RepairAnyFile and download all repaired files together in a single ZIP archive. Each file is processed sequentially in your browser worker without sending anything to a server.",
      },
      {
        question: "What if PhotoRec saved my images with .bin or wrong extensions?",
        answer:
          "Use our Magic Bytes Identifier tool (`/tools/file-identifier`) to detect the real format from leading hex signatures and rename or repair them automatically.",
      },
      {
        question: "Are my personal family photos uploaded anywhere?",
        answer:
          "No. Zero bytes leave your computer—everything runs inside local WebAssembly memory and stays strictly on your device.",
      },
    ],
  },
  {
    slug: "interrupted-browser-download",
    headline: "Fix Corrupted ZIP, PDF, and Media Files From Interrupted Downloads",
    metaTitle: "Fix Interrupted Download Files - RepairAnyFile",
    metaDescription:
      "Salvage truncated ZIP archives, PDFs, Office files, and images from interrupted Chrome, Edge, or Safari downloads 100% locally in your browser.",
    cardSummary: "Salvage ZIPs, PDFs, and media cut off by a dropped download.",
    situation:
      "Your Wi-Fi dropped at 95% while downloading a `.zip`, `.pdf`, `.xlsx`, or `.mp4`, leaving an incomplete file or `.crdownload`/`.part` artifact that refuses to open in Windows Explorer, Archive Utility, or Adobe Reader.",
    intro:
      "Most file formats place their table of contents or end marker at the very end of the file: ZIP puts its Central Directory and EOCD at the tail, PDF puts its `xref` table and `%%EOF` at the end, and PNG/JPEG/GIF require trailing `IEND`/`EOI`/`0x3B` markers. When a browser download stops early, 95% of your data is already on disk—only the trailing index is missing. Standard extractors and readers jump straight to the end of the file first, which is why they fail immediately instead of reading the intact data at the beginning. Rebuilding those trailing pointers locally often recovers nearly the entire download without re-fetching.",
    howWeFixIt:
      "RepairAnyFile scans from byte 0 to reconstruct missing ZIP Central Directories, rebuilds PDF `xref` tables from surviving `obj` definitions, appends missing image trailers, and lets you extract individual intact files from incomplete ZIPs directly in your browser. If the browser saved a `.crdownload` or `.part` file without a proper extension, our Magic Bytes Identifier detects the true format in milliseconds.",
    primaryFormatSlug: "zip",
    recommendedFormats: ["zip", "pdf", "xlsx", "docx", "png", "jpeg"],
    recommendedTool: {
      label: "Extract Healthy Files From Incomplete ZIP",
      href: "/tools/zip-salvage",
      description: "Browse and extract intact entries inside a 95%-downloaded ZIP or .crdownload.",
    },
    causes: [
      "Wi-Fi disconnect or VPN drop terminated the HTTP download before the final kilobytes arrived.",
      "Browser closed or laptop slept mid-download leaving a `.crdownload` or `.part` file on disk.",
      "Server closed the connection early without sending trailing EOCD (`PK\\x05\\x06`) or `%%EOF` bytes.",
      "Antivirus scanner quarantined or locked the temporary download file before the browser finished finalizing it.",
    ],
    steps: [
      {
        title: "Locate and back up the incomplete download file",
        detail:
          "Find the `.zip`, `.pdf`, `.xlsx`, or `.crdownload`/`.part` file in your Downloads folder and make a quick copy so you can test recovery safely without touching the original.",
      },
      {
        title: "Identify & repair the container locally",
        detail:
          "If Chrome left a `.crdownload` extension, drop it into `/tools/file-identifier` first to confirm its real magic bytes, or rename it to `.zip`/`.pdf` and drop it into RepairAnyFile above.",
      },
      {
        title: "Reconstruct the missing trailing index",
        detail:
          "The WebAssembly engine carves surviving ZIP local headers or PDF `N 0 obj` definitions from byte 0 and appends a fresh Central Directory / `xref` table + `%%EOF`.",
      },
      {
        title: "Verify integrity or extract individual files",
        detail:
          "For incomplete ZIPs, you can also open `/tools/zip-salvage` to browse every intact entry, check CRC status, and download specific healthy files directly.",
      },
    ],
    cannotRecover: [
      "The final percentage of compressed data that was never downloaded from the remote server before the connection dropped; only entries already written to disk can be salvaged.",
      "Encrypted ZIP archives or DRM/password-protected PDFs where decryption keys or trailing metadata were never received from the server.",
      "Downloads aborted at 0–1% where only an HTML error page or an incomplete header was saved instead of the target binary file.",
    ],
    faqs: [
      {
        question: "Can I open a 90%-downloaded .crdownload ZIP file?",
        answer:
          "Often yes. Every file entry already downloaded before the drop has a local `PK\\x03\\x04` header that RepairAnyFile or `/tools/zip-salvage` can carve and extract individually, even when the final entry is incomplete.",
      },
      {
        question: "Why won't Adobe Reader open a PDF that stopped at 99%?",
        answer:
          "Because PDF readers jump straight to `%%EOF` and `startxref` at the end of the file. Rebuilding `xref` from surviving `N 0 obj` records restores access to all downloaded pages.",
      },
      {
        question: "Does this upload my downloaded file?",
        answer:
          "No. Everything runs locally in your browser using WebAssembly—your downloaded archives and documents never leave your machine.",
      },
    ],
  },
  {
    slug: "whatsapp-telegram-corrupted-media",
    headline: "Fix Corrupted Photos, Videos & PDFs From WhatsApp or Telegram",
    metaTitle: "Fix Corrupted WhatsApp & Telegram Media - RepairAnyFile",
    metaDescription:
      "Fix JPEG, WebP, MP4, and PDF files received via WhatsApp or Telegram that show unsupported format, invalid marker, or won't open—100% locally.",
    cardSummary: "Fix chat photos, videos, and PDFs that arrived broken.",
    situation:
      "A photo, sticker, PDF, or video downloaded from WhatsApp, Telegram, or email shows 'unsupported format', won't open in Photoshop or Windows Photos, or fails to preview even though the file size looks normal.",
    intro:
      "Messaging apps frequently strip or rewrite container headers, save WebP images with a `.jpg` filename, or leave incomplete downloads when cellular data switches mid-transfer. Desktop editors like Photoshop, Illustrator, and Windows Photos then reject the file due to extension/header mismatches, odd RIFF chunk padding, or broken `APP1` segments—even when the image or document inside is completely intact. Inspecting the real magic bytes and patching container headers locally fixes these files in seconds.",
    howWeFixIt:
      "RepairAnyFile detects the true binary format regardless of filename extension, repairs WebP `RIFF` alignment, fixes JPEG markers and PNG CRCs, and repairs truncated PDFs or MP4 `mdat` sizes locally in WebAssembly so your private chat media never leaves your phone or computer. If a chat app mislabeled a WebP image as `.jpg`, you can also fix the extension cleanly with `/tools/file-identifier`.",
    primaryFormatSlug: "jpeg",
    recommendedFormats: ["jpeg", "webp", "png", "pdf", "mp4"],
    recommendedTool: {
      label: "Check Real File Format (Magic Bytes)",
      href: "/tools/file-identifier",
      description: "See if a WhatsApp .jpg is actually a WebP or PNG and fix its extension.",
    },
    causes: [
      "Messaging app saved a WebP or PNG image with a `.jpg` extension, causing desktop editors to fail on the signature mismatch.",
      "Cellular network switch truncated a PDF, ZIP, or MP4 mid-download before the trailing index arrived.",
      "Re-encoded EXIF/APP1 metadata written by mobile compression caused Photoshop's invalid JPEG marker error.",
      "Odd-length WebP subchunks missing the required `0x00` RIFF alignment pad byte.",
    ],
    steps: [
      {
        title: "Save the media file from chat to your device",
        detail:
          "Export or save the corrupted `.jpg`, `.webp`, `.pdf`, or `.mp4` from WhatsApp or Telegram onto local storage so your browser can read it directly.",
      },
      {
        title: "Check real format if desktop apps reject it",
        detail:
          "If Photoshop or Windows Photos says unsupported format, drop it into `/tools/file-identifier` or directly into the box above—our magic-byte detector identifies the true format even when the extension is wrong.",
      },
      {
        title: "Repair container, chunk padding & markers",
        detail:
          "Broken JPEG `APP1` EXIF segments, WebP `RIFF` odd-byte padding, PNG chunk CRCs, and truncated PDF `xref` tables are patched in local WebAssembly memory.",
      },
      {
        title: "Preview, strip EXIF if desired, and download",
        detail:
          "Verify the repaired photo, PDF, or video directly in the browser preview panel, optionally strip EXIF GPS tags with `/tools/exif-privacy`, and save the working copy to your device.",
      },
    ],
    cannotRecover: [
      "Media where WhatsApp or Telegram failed to download the payload beyond the first few kilobytes of header data, leaving almost no image or video frames on disk.",
      "End-to-end encrypted `.enc` or app-cache files that have not yet been decrypted by the messaging client on your phone.",
      "Videos larger than 150 MB on mobile browsers (open on a desktop browser for up to 512 MB support, or use `untrunc` on desktop).",
      "Sticker packs or proprietary animated formats outside our 28 supported recovery engines.",
    ],
    faqs: [
      {
        question: "Why does Photoshop reject a JPEG I downloaded from WhatsApp?",
        answer:
          "Often it is either a WebP file named `.jpg` or contains a malformed `APP1` segment. RepairAnyFile detects the true magic bytes and repairs both container and marker issues automatically.",
      },
      {
        question: "Are my private chat photos or documents uploaded?",
        answer:
          "Never. All inspection and repair run 100% locally on your device using WebAssembly, with zero bytes sent over the network.",
      },
      {
        question: "Can I strip location/EXIF metadata before re-sharing a photo?",
        answer:
          "Yes—use our local EXIF & Photo Metadata Stripper (`/tools/exif-privacy`) to inspect and remove GPS, camera, and software tags losslessly before posting or forwarding.",
      },
    ],
  },
  {
    slug: "chkdsk-chk-file-recovery",
    headline: "Identify & Repair CHKDSK .chk Files (FOUND.000) in Browser",
    metaTitle: "Recover CHKDSK .chk & FOUND.000 Files - RepairAnyFile",
    metaDescription:
      "Identify unknown FILE0000.CHK files from Windows CHKDSK FOUND.000 folders using magic bytes, restore real extensions, and repair truncated headers locally.",
    cardSummary: "Find out what those FOUND.000 `.chk` files really are and restore them.",
    situation:
      "Windows CHKDSK created a `FOUND.000` folder full of `FILE0000.CHK` files after a drive error, power outage, or unsafe USB removal, and you don't know which files are photos, PDFs, or spreadsheets.",
    intro:
      "When Windows CHKDSK repairs a corrupted NTFS/FAT32 filesystem, it moves orphaned file clusters into `FOUND.000/FILExxxx.CHK`. Even though the original filenames and extensions are gone, the binary file signatures (magic bytes) inside the `.chk` files still identify whether each file is a JPEG, PNG, PDF, ZIP/Office doc, WAV, MP4, or SQLite database. Because CHKDSK pads recovered cluster chains to the nearest filesystem sector boundary, trimming trailing junk and restoring missing EOF markers often makes those `.chk` files open immediately in your normal desktop apps.",
    howWeFixIt:
      "Use our Magic Bytes Identifier to detect the true format of any `.chk` file, download it with the proper extension, and run RepairAnyFile's structural repair to fix any missing trailers or truncated headers locally in WebAssembly. Because CHKDSK often leaves sector padding after `EOI`, `IEND`, or `%%EOF`, trimming trailing bytes and rebuilding container indices restores compatibility with desktop apps.",
    primaryFormatSlug: "jpeg",
    recommendedFormats: ["jpeg", "png", "pdf", "zip", "docx", "xlsx", "wav"],
    recommendedTool: {
      label: "Open Magic Bytes .chk Identifier",
      href: "/tools/file-identifier",
      description: "Detect the real format of FILE0000.CHK and download with the right extension.",
    },
    causes: [
      "Windows ran CHKDSK after an unexpected shutdown, BSOD, or unsafe USB drive removal.",
      "FAT32/exFAT directory entries were lost, leaving orphaned cluster chains saved as `FILE0000.CHK` fragments.",
      "Recovered `.chk` fragments have trailing cluster padding or missing EOF markers (`EOI`, `IEND`, `%%EOF`, or EOCD).",
      "External drive filesystem metadata corrupted during a large file move or backup.",
    ],
    steps: [
      {
        title: "Copy the FOUND.000 folder to a safe drive",
        detail:
          "Before renaming or modifying any `FILE0000.CHK` files, copy the `FOUND.000` folder onto another healthy drive so you keep the raw recovered clusters safe.",
      },
      {
        title: "Identify the .chk file's true format",
        detail:
          "Drop `FILE0000.CHK` into `/tools/file-identifier` (or directly into the dropzone above) to inspect its leading magic bytes and see whether it is a JPEG, PNG, PDF, ZIP, Office doc, WAV, or SQLite file.",
      },
      {
        title: "Inspect internal structure if partial",
        detail:
          "For large or questionable fragments, open `/inspect` to view container markers and confirm how much of the file survived.",
      },
      {
        title: "Run structural repair locally",
        detail:
          "Click Repair This File to trim trailing filesystem sector padding and restore missing trailers like `EOI`, `IEND`, `%%EOF`, or ZIP EOCD.",
      },
      {
        title: "Download with the recovered extension",
        detail:
          "Save the repaired file with its real `.jpg`, `.pdf`, `.xlsx`, or `.wav` extension and open it in your normal desktop application without risking any cloud upload.",
      },
    ],
    cannotRecover: [
      "Fragmented `.chk` files that only contain middle clusters without a leading format header, because magic bytes only appear at cluster 0 of the original file.",
      "BitLocker-encrypted, EFS-encrypted, or password-protected files without their decryption keys.",
      "Formats outside our 28 supported recovery engines (such as `.exe`, `.dll`, or proprietary CAD files), though `/tools/file-identifier` can still show their leading hex bytes.",
    ],
    faqs: [
      {
        question: "Can CHKDSK .chk files really be turned back into JPEGs, PDFs, and Word docs?",
        answer:
          "Yes, whenever the `.chk` file starts at cluster 0 of the original file, its magic bytes and internal structure remain intact and can be identified and repaired in seconds.",
      },
      {
        question: "Is it safe to inspect work or personal .chk files here?",
        answer:
          "Yes. Files are read locally in WebAssembly memory with zero uploads, so sensitive recovered documents never leave your machine.",
      },
      {
        question: "What if a .chk file shows 'unknown' format?",
        answer:
          "That usually means the `.chk` fragment is a middle cluster of a larger file without a leading header, or a proprietary format outside our 28 supported engines.",
      },
    ],
  },
  {
    slug: "power-outage-corrupted-document",
    headline: "Recover Word, Excel, PowerPoint, PDF & SQLite After Power Loss",
    metaTitle: "Recover Files After a Power Outage - RepairAnyFile",
    metaDescription:
      "Repair corrupted DOCX, XLSX, PPTX, PDF, and SQLite files after a sudden power outage or PC crash locally in your browser.",
    cardSummary: "Rescue Office files, PDFs, and databases hit by a power cut mid-save.",
    situation:
      "A power outage, laptop battery drain, or OS crash hit while saving a Word document, Excel workbook, PowerPoint deck, PDF export, or SQLite database, leaving a file that refuses to open.",
    intro:
      "Sudden power loss leaves documents mid-flush: Office OpenXML files (`.docx`, `.xlsx`, `.pptx`) lose their trailing ZIP Central Directory, PDFs lose their `xref` table and `%%EOF`, and SQLite databases end with partial pages and stale page-count headers. Because desktop Office apps and PDF viewers refuse to mount files when trailing directory structures are missing, it often looks like the entire document is gone—when in reality the XML text, spreadsheets, and PDF pages are still intact inside the file waiting for container repair.",
    howWeFixIt:
      "RepairAnyFile carves surviving `PK\\x03\\x04` entries in Office files, rebuilds PDF `xref` tables from surviving `obj` definitions, and aligns SQLite page boundaries + header counts—all locally in WebAssembly so confidential work documents never touch a remote server. For severely damaged `.docx`, `.xlsx`, or `.pptx` archives, `/tools/zip-salvage` also lets you extract surviving XML and media files individually.",
    primaryFormatSlug: "docx",
    recommendedFormats: ["docx", "xlsx", "pptx", "pdf", "sqlite", "csv"],
    recommendedTool: {
      label: "Salvage Individual Office XML/Media",
      href: "/tools/zip-salvage",
      description: "Extract document.xml, sheets, or embedded images from damaged DOCX/XLSX/PPTX.",
    },
    causes: [
      "Sudden blackout or dead laptop battery while Office or a PDF writer was flushing to disk.",
      "OS crash or blue screen during an active SQLite or document write transaction.",
      "Write-cache disabled or interrupted on an external USB drive or network share.",
      "Cloud sync client locked the file mid-save, leaving a truncated ZIP Central Directory or missing PDF `xref`.",
    ],
    steps: [
      {
        title: "Back up the damaged file first",
        detail:
          "Keep an untouched copy of the crashed document or database before opening it in Word, Excel, or SQLite—opening a damaged file in some editors can overwrite surviving fragments.",
      },
      {
        title: "Repair locally in RepairAnyFile",
        detail:
          "Drop the `.docx`, `.xlsx`, `.pptx`, `.pdf`, or `.sqlite` file above. Zero confidential data is uploaded—everything executes in your browser's WebAssembly sandbox.",
      },
      {
        title: "Inspect byte-level changes if needed",
        detail:
          "Developers or auditors can also run the file through `/tools/hex-diff` to verify the exact header, `xref`, or Central Directory bytes patched.",
      },
      {
        title: "Salvage individual XML/media entries if severely damaged",
        detail:
          "If an Office archive has severely damaged XML, open `/tools/zip-salvage` to extract raw `word/document.xml`, `xl/worksheets/`, or embedded images directly.",
      },
      {
        title: "Verify and save the recovered document",
        detail:
          "Open the repaired document in Word, Excel, PowerPoint, or your PDF reader and save a fresh copy onto a healthy drive.",
      },
    ],
    cannotRecover: [
      "Unsaved edits that existed only in RAM and were never flushed to disk before the power outage or sudden OS crash.",
      "Files encrypted with BitLocker, RMS, or Office passwords where ciphertext headers were wiped or truncated before save completed.",
      "SQLite tables whose internal B-tree pages were overwritten with zeros during the crash (use `sqlite3 .recover` after header repair to dump surviving rows).",
      "Legacy Office 97–2003 binary files (`.doc`, `.xls`, `.ppt`) that do not use the OpenXML ZIP container format.",
    ],
    faqs: [
      {
        question: "Can I recover confidential legal or financial documents safely?",
        answer:
          "Yes. RepairAnyFile runs 100% locally in your browser's WebAssembly sandbox—zero bytes are sent to any server, making it safe for sensitive contracts, tax sheets, and databases.",
      },
      {
        question: "What if Word still asks to repair after rebuilding the DOCX ZIP?",
        answer:
          "Accept Word's prompt—once the ZIP Central Directory is restored, Word can usually parse and clean up any truncated XML inside `document.xml` and open your text.",
      },
      {
        question: "Can SQLite databases be repaired after a crash?",
        answer:
          "Yes, when header magic, page counts, freelist pointers, or trailing partial pages are damaged during an unexpected shutdown.",
      },
    ],
  },
  {
    slug: "iphone-android-corrupted-video",
    headline: "Fix Corrupted iPhone MOV & Android MP4 Videos That Won't Play",
    metaTitle: "Fix Corrupted iPhone MOV & Android MP4 Video - RepairAnyFile",
    metaDescription:
      "Repair iPhone MOV and Android MP4 videos that won't play after camera crash, storage full, or AirDrop/transfer failure locally in your browser.",
    cardSummary: "Phone video stopped mid-record and won’t play? Rebuild it locally.",
    situation:
      "An iPhone `.mov` or Android `.mp4` video fails to play in Photos, QuickTime, or Gallery after your phone froze, ran out of storage, or failed mid-transfer—showing a black screen or 0:00 duration.",
    intro:
      "Both iOS and Android cameras record video into `mdat` first and write the `moov` metadata atom last. When storage hits 0 MB, the phone overheats, or the camera app crashes, the `moov` atom is missing or `mdat` size stays `0`, making the clip unplayable. Even though the Photos or Gallery app shows a blank thumbnail or refuses to play, the raw H.264/HEVC video and AAC audio frames are usually still present inside `mdat` and can be re-indexed locally using a short healthy reference video from the same phone.",
    howWeFixIt:
      "RepairAnyFile inspects `ftyp`/`mdat`/`moov` in WebAssembly, fixes `mdat` box lengths, and rebuilds missing `moov` metadata when paired with a short working clip from the same phone—all locally in your browser without uploading personal videos. Before repairing, you can also check whether `ftyp` and `mdat` are intact inside `/inspect`.",
    primaryFormatSlug: "mov",
    recommendedFormats: ["mov", "mp4", "jpeg", "webp"],
    recommendedTool: {
      label: "Inspect Video Atoms",
      href: "/inspect",
      description: "Check whether your phone video is missing moov or only has a broken mdat size.",
    },
    causes: [
      "Phone storage filled to 0 MB while recording 4K/1080p video, preventing `moov` creation.",
      "Camera app crashed, froze, or the phone overheated and shut down mid-recording.",
      "AirDrop, USB MTP, or cloud sync interrupted mid-transfer before the trailing `moov` atom arrived.",
      "Zeroed or oversized `mdat` box length causing Photos, QuickTime, and Gallery to abort playback.",
    ],
    steps: [
      {
        title: "Copy the broken video safely off the phone",
        detail:
          "Save a copy of the unplayable `.mov` or `.mp4` onto your computer or Downloads folder before trying any edits, and avoid recording new clips if your phone storage is nearly full.",
      },
      {
        title: "Transfer or select the broken video in your browser",
        detail:
          "Select the `.mov` or `.mp4` file above (up to 150 MB on mobile browsers, or up to 512 MB on a desktop laptop/PC).",
      },
      {
        title: "Run container atom repair",
        detail:
          "The WebAssembly engine scans `ftyp`, `mdat`, and `moov` boxes and patches zeroed or oversized `mdat` lengths immediately.",
      },
      {
        title: "Attach a 5-second reference clip if moov is missing",
        detail:
          "If the report confirms `moov` is missing, record a short 5-second working clip using the same phone, lens, and resolution/FPS, then click Select Reference Video to rebuild `moov`.",
      },
      {
        title: "Download and test playback",
        detail:
          "Save the repaired video locally. Note: iPhone HEVC/ProRes clips may need QuickTime or VLC on desktop if your browser lacks hardware codec support.",
      },
    ],
    cannotRecover: [
      "Videos larger than 150 MB on mobile browsers (open on a desktop browser for up to 512 MB, or use desktop `untrunc` for multi-gigabyte >512 MB clips).",
      "Files whose `mdat` media frames were overwritten or zeroed out during the crash or subsequent phone storage writes.",
      "Clips recorded with a broken hardware encoder that wrote invalid H.264/HEVC NAL units inside an otherwise valid container.",
    ],
    faqs: [
      {
        question: "Why is there a 150 MB limit on phones vs. 512 MB on desktop?",
        answer:
          "Mobile browsers restrict WebAssembly heap memory more tightly than desktop browsers. Opening RepairAnyFile on a laptop raises the in-memory cap to 512 MB so larger phone clips can be reconstructed safely.",
      },
      {
        question: "Do I need a reference clip from the exact same phone?",
        answer:
          "Yes—record a short 5-second clip with the same phone, camera lens, and resolution/FPS setting so the reconstructed `moov` decoder parameters match.",
      },
      {
        question: "Are my personal phone videos kept private?",
        answer:
          "100% private. Zero bytes leave your device—all atom scanning and `moov` reconstruction happen inside local browser memory.",
      },
    ],
  },
];
