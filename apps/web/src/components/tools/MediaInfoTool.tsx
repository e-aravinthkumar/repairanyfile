"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ToolDropzone } from "@/components/tools/ToolDropzone";

interface MediaSummary {
  filename: string;
  size: number;
  container: string;
  repairHref?: string;
  highlights: { label: string; value: string }[];
  atoms: { offset: number; kind: string; size: string; note?: string }[];
}

function ascii(bytes: Uint8Array, start: number, len: number): string {
  return new TextDecoder("latin1").decode(bytes.slice(start, start + len));
}

function readU32BE(b: Uint8Array, off: number): number {
  return new DataView(b.buffer, b.byteOffset, b.byteLength).getUint32(off, false);
}

function readU32LE(b: Uint8Array, off: number): number {
  return new DataView(b.buffer, b.byteOffset, b.byteLength).getUint32(off, true);
}

function readU16LE(b: Uint8Array, off: number): number {
  return new DataView(b.buffer, b.byteOffset, b.byteLength).getUint16(off, true);
}

async function probeMedia(file: File): Promise<MediaSummary> {
  const SLICE = 128 * 1024;
  const head = new Uint8Array(await file.slice(0, Math.min(file.size, SLICE)).arrayBuffer());
  const tailStart = Math.max(0, file.size - Math.min(file.size, SLICE));
  const tail = tailStart === 0 ? head : new Uint8Array(await file.slice(tailStart).arrayBuffer());

  // RIFF (WAV / AVI / WebP)
  if (head.length >= 12 && (ascii(head, 0, 4) === "RIFF" || ascii(head, 0, 4) === "RF64" || ascii(head, 0, 4) === "BW64")) {
    const outer = ascii(head, 0, 4);
    const form = ascii(head, 8, 4).trim();
    const highlights: { label: string; value: string }[] = [
      { label: "Container", value: `${outer} / ${form}` },
      { label: "File Size", value: `${(file.size / (1024 * 1024)).toFixed(2)} MB` },
    ];
    const outerSize = readU32LE(head, 4);
    const atoms: MediaSummary["atoms"] = [
      {
        offset: 0,
        kind: outer,
        size: outerSize === 0xffffffff && (outer === "RF64" || outer === "BW64")
          ? "64-bit (see ds64)"
          : `${outerSize}`,
        note: `Form: ${form}`,
      },
    ];
    let pos = 12;
    while (pos + 8 <= head.length && atoms.length < 40) {
      const id = ascii(head, pos, 4);
      const sz = readU32LE(head, pos + 4);
      atoms.push({ offset: pos, kind: id, size: `${sz} bytes` });
      if (form === "WAVE" && (id === "fmt" || id === "fmt ")) {
        if (pos + 24 <= head.length) {
          const channels = readU16LE(head, pos + 10);
          const sampleRate = readU32LE(head, pos + 12);
          const bitsPerSample = readU16LE(head, pos + 22);
          highlights.push({ label: "Audio", value: `${sampleRate} Hz, ${channels}ch, ${bitsPerSample}-bit` });
        }
      }
      if (id === "data" && sz === 0) {
        highlights.push({ label: "data Chunk", value: "Zeroed (needs repair)" });
      }
      const padded = sz + (sz & 1);
      if (pos + 8 + padded <= pos || pos + 8 + padded > head.length) break;
      pos += 8 + padded;
    }
    const repairHref =
      form === "WAVE" ? "/repair/wav" : form === "AVI" ? "/repair/avi" : form === "WEBP" ? "/repair/webp" : undefined;
    return { filename: file.name, size: file.size, container: `${outer} (${form})`, repairHref, highlights, atoms };
  }

  // ISOBMFF (MP4 / MOV / M4A / HEIC)
  if (head.length >= 12 && ascii(head, 4, 4) === "ftyp") {
    const major = ascii(head, 8, 4).trim();
    const atoms: MediaSummary["atoms"] = [];
    let pos = 0;
    let hasMoovHead = false;
    let mdatOffset: number | null = null;
    while (pos + 8 <= head.length && atoms.length < 40) {
      const sz = readU32BE(head, pos);
      const id = ascii(head, pos + 4, 4);
      const note =
        sz === 0 ? "Zeroed / extends to EOF" : sz === 1 ? "64-bit largesize box" : undefined;
      atoms.push({ offset: pos, kind: id, size: sz === 0 ? "0" : `${sz} bytes`, note });
      if (id === "moov") hasMoovHead = true;
      if (id === "mdat") mdatOffset = pos;
      if (sz < 8 || pos + sz > head.length) break;
      pos += sz;
    }
    let hasMoovTail = false;
    for (let i = 0; i + 8 <= tail.length; i++) {
      if (tail[i + 4] === 0x6d && tail[i + 5] === 0x6f && tail[i + 6] === 0x6f && tail[i + 7] === 0x76) {
        const boxSz = readU32BE(tail, i);
        if (boxSz >= 8 && i + boxSz <= tail.length) {
          hasMoovTail = true;
          break;
        }
      }
    }
    const moovStatus = hasMoovHead
      ? "Leading (faststart OK)"
      : hasMoovTail
        ? "Trailing (not faststart)"
        : "Not found in head/tail 128 KB";
    const repairHref =
      major === "M4A" || major === "M4B"
        ? "/repair/m4a"
        : major === "qt"
          ? "/repair/mov"
          : ["heic", "heix", "hevc", "mif1"].includes(major.toLowerCase())
            ? "/repair/heic"
            : "/repair/mp4";
    return {
      filename: file.name,
      size: file.size,
      container: `ISOBMFF (ftyp: ${major})`,
      repairHref,
      highlights: [
        { label: "Major Brand", value: major },
        { label: "moov Atom", value: moovStatus },
        { label: "mdat Offset", value: mdatOffset !== null ? `0x${mdatOffset.toString(16)}` : "Not in first 128 KB" },
        { label: "File Size", value: `${(file.size / (1024 * 1024)).toFixed(2)} MB` },
      ],
      atoms,
    };
  }

  // MP3 (ID3v2 tag or two consecutive valid MPEG Audio frame headers)
  let mp3Pos = 0;
  let hasId3 = false;
  if (head.length >= 10 && ascii(head, 0, 3) === "ID3") {
    hasId3 = true;
    const tagSize =
      ((head[6] & 0x7f) << 21) |
      ((head[7] & 0x7f) << 14) |
      ((head[8] & 0x7f) << 7) |
      (head[9] & 0x7f);
    mp3Pos = Math.min(head.length, 10 + tagSize);
  }
  const isValidMpegHeader = (b: Uint8Array, off: number): boolean => {
    if (off + 4 > b.length) return false;
    if (b[off] !== 0xff || (b[off + 1] & 0xe0) !== 0xe0) return false;
    const version = (b[off + 1] >> 3) & 0x03;
    const layer = (b[off + 1] >> 1) & 0x03;
    const bitrateIdx = (b[off + 2] >> 4) & 0x0f;
    const srIdx = (b[off + 2] >> 2) & 0x03;
    return version !== 1 && layer !== 0 && bitrateIdx !== 0 && bitrateIdx !== 15 && srIdx !== 3;
  };
  let hasSync = false;
  const isJpegPrefix = head.length >= 3 && head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  if (!isJpegPrefix) {
    for (let i = mp3Pos; i + 4 <= head.length; i++) {
      if (!isValidMpegHeader(head, i)) continue;
      if (hasId3) {
        hasSync = true;
        break;
      }
      // Without ID3, verify a consecutive MPEG1 L3 frame at the calculated frame boundary.
      const version = (head[i + 1] >> 3) & 0x03;
      const layer = (head[i + 1] >> 1) & 0x03;
      const brIdx = (head[i + 2] >> 4) & 0x0f;
      const srIdx = (head[i + 2] >> 2) & 0x03;
      const pad = (head[i + 2] >> 1) & 0x01;
      const brTable = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0];
      const srTable = [44100, 48000, 32000, 0];
      if (version === 3 && layer === 1 && srTable[srIdx] > 0) {
        const frameLen = Math.floor((144000 * brTable[brIdx]) / srTable[srIdx]) + pad;
        if (frameLen > 4 && i + frameLen + 4 <= head.length && isValidMpegHeader(head, i + frameLen)) {
          hasSync = true;
          break;
        }
      }
    }
  }
  if (hasId3 || hasSync) {
    const headLatin = new TextDecoder("latin1").decode(head);
    const hasXing = headLatin.includes("Xing") || headLatin.includes("Info");
    return {
      filename: file.name,
      size: file.size,
      container: "MP3 (MPEG Audio)",
      repairHref: "/repair/mp3",
      highlights: [
        { label: "ID3v2 Tag", value: hasId3 ? "Present" : "None" },
        { label: "MPEG Sync", value: hasSync ? "Found in prefix" : "Not in first 128 KB" },
        { label: "Xing/Info VBR", value: hasXing ? "Detected" : "Not detected" },
        { label: "File Size", value: `${(file.size / (1024 * 1024)).toFixed(2)} MB` },
      ],
      atoms: [],
    };
  }

  return {
    filename: file.name,
    size: file.size,
    container: "Unrecognized media container",
    highlights: [
      { label: "File Size", value: `${(file.size / 1024).toFixed(1)} KB` },
      { label: "Leading Hex", value: Array.from(head.slice(0, 12)).map((b) => b.toString(16).padStart(2, "0").toUpperCase()).join(" ") },
    ],
    atoms: [],
  };
}

export function MediaInfoTool() {
  const [info, setInfo] = useState<MediaSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  const handleFile = async (file: File) => {
    const reqId = ++requestIdRef.current;
    setLoading(true);
    setError(null);
    setInfo(null);
    try {
      if (file.size === 0) throw new Error("Selected file is empty.");
      const probed = await probeMedia(file);
      if (reqId !== requestIdRef.current) return;
      setInfo(probed);
    } catch (err) {
      if (reqId !== requestIdRef.current) return;
      setError(err instanceof Error ? err.message : "Could not read media container.");
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  };

  return (
    <div className="space-y-4">
      <ToolDropzone
        accept="video/*,audio/*,image/webp,image/heic,.mp4,.mov,.m4a,.avi,.wav,.mp3,.webp,.heic"
        buttonLabel="Choose Media File"
        hintText="Reads only the first and last 128 KB via File.slice() — works even on multi-GB recordings with zero uploads."
        loading={loading}
        error={error}
        onFileSelected={(f) => void handleFile(f)}
      />

      {info && (
        <div className="space-y-5 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-[#111113]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">{info.filename}</h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">{info.container}</p>
            </div>
            {info.repairHref && (
              <Link
                href={info.repairHref}
                className="inline-flex min-h-[38px] items-center rounded-xl bg-emerald-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                Open Repair Tool
              </Link>
            )}
          </div>

          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {info.highlights.map((h) => (
              <div key={h.label} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/40">
                <div className="text-slate-500 dark:text-slate-400">{h.label}</div>
                <div className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-white">{h.value}</div>
              </div>
            ))}
          </div>

          {info.atoms.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <tr>
                    <th className="py-2 pr-3 font-semibold">Offset</th>
                    <th className="py-2 pr-3 font-semibold">Box / Chunk</th>
                    <th className="py-2 pr-3 font-semibold">Declared Size</th>
                    <th className="py-2 font-semibold">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono dark:divide-slate-800/70">
                  {info.atoms.map((a, idx) => (
                    <tr key={`${a.kind}-${a.offset}-${idx}`}>
                      <td className="py-2 pr-3 text-slate-500 dark:text-slate-400">0x{a.offset.toString(16)}</td>
                      <td className="py-2 pr-3 font-semibold text-slate-900 dark:text-slate-100">{a.kind}</td>
                      <td className="py-2 pr-3 text-slate-700 dark:text-slate-300">{a.size}</td>
                      <td className="py-2 font-sans text-slate-600 dark:text-slate-400">{a.note ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
