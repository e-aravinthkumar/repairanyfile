/**
 * Generates real, intentionally corrupted in-memory File objects so users
 * can test RepairAnyFile locally in one click without hunting for broken files.
 */

function makeSampleJpeg(): File {
  const dqt = [0xff, 0xdb, 0x00, 0x43, 0x00, ...new Array(64).fill(16)];
  const sof0 = [
    0xff, 0xc0, 0x00, 0x0b, 0x08, 0x00, 0x01, 0x00, 0x01, 0x01, 0x01, 0x11, 0x00,
  ];
  const sos = [
    0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00, 0xf8, 0x00,
  ];
  return new File([new Uint8Array([...dqt, ...sof0, ...sos])], "sample_broken.jpg", {
    type: "image/jpeg",
  });
}

function makeSamplePng(): File {
  const bytes = new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    0x00, 0x00, 0x00, 0x02, 0x00, 0x00, 0x00, 0x02,
    0x08, 0x06, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x16, 0x49, 0x44, 0x41, 0x54,
    0x78, 0x9c, 0x63, 0x64, 0xd8, 0xc8, 0xc0, 0x00, 0x01, 0x0c, 0x90, 0x01,
    0x64, 0x60, 0x10, 0xc0, 0x00, 0x00, 0x3b, 0x86, 0x04, 0x02,
    0x00, 0x00, 0x00, 0x00,
  ]);
  return new File([bytes], "sample_broken.png", { type: "image/png" });
}

function makeSampleWebp(): File {
  // Minimal 1x1 lossless WebP (VP8L) with zeroed RIFF size
  const bytes = new Uint8Array([
    0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, // RIFF + zeroed size
    0x57, 0x45, 0x42, 0x50, // WEBP
    0x56, 0x50, 0x38, 0x4c, 0x0d, 0x00, 0x00, 0x00, // VP8L chunk (13 bytes)
    0x2f, 0x00, 0x00, 0x00, 0x00, 0x07, 0x10, 0x00, 0x00, 0x88, 0x88, 0x08, 0x00, 0x00,
  ]);
  return new File([bytes], "sample_broken.webp", { type: "image/webp" });
}

function makeSampleGif(): File {
  // 1x1 GIF89a with corrupted header and missing 0x3B trailer
  const bytes = new Uint8Array([
    0x58, 0x58, 0x58, 0x58, 0x58, 0x58, // corrupted GIF89a
    0x01, 0x00, 0x01, 0x00, 0x80, 0x00, 0x00,
    0xff, 0xff, 0xff, 0x00, 0x00, 0x00,
    0x2c, 0x00, 0x00, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00,
    0x02, 0x02, 0x44, 0x01, 0x00, // image data without 0x3B trailer
  ]);
  return new File([bytes], "sample_broken.gif", { type: "image/gif" });
}

function makeSampleBmp(): File {
  // 1x1 24-bit BMP with corrupted BM signature and zeroed bfSize
  const bytes = new Uint8Array(58);
  const view = new DataView(bytes.buffer);
  bytes[0] = 0x58; // corrupted 'B'
  bytes[1] = 0x58; // corrupted 'M'
  view.setUint32(2, 0, true); // zeroed bfSize
  view.setUint32(10, 54, true); // bfOffBits
  view.setUint32(14, 40, true); // BITMAPINFOHEADER
  view.setInt32(18, 1, true); // width
  view.setInt32(22, 1, true); // height
  view.setUint16(26, 1, true); // planes
  view.setUint16(28, 24, true); // bpp
  bytes[54] = 0x20;
  bytes[55] = 0xaa;
  bytes[56] = 0x40;
  return new File([bytes], "sample_broken.bmp", { type: "image/bmp" });
}

function makeSampleWav(): File {
  const sampleRate = 8000;
  const durationSec = 0.5;
  const numSamples = Math.floor(sampleRate * durationSec);
  const dataSize = numSamples * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  view.setUint32(0, 0x52494646, false);
  view.setUint32(4, 0, true);
  view.setUint32(8, 0x57415645, false);
  view.setUint32(12, 0x666d7420, false);
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  view.setUint32(36, 0x64617461, false);
  view.setUint32(40, 0, true);

  for (let i = 0; i < numSamples; i++) {
    const sample = Math.sin((2 * Math.PI * 440 * i) / sampleRate) * 0.3;
    view.setInt16(44 + i * 2, Math.floor(sample * 32767), true);
  }

  return new File([buffer], "sample_broken.wav", { type: "audio/wav" });
}

function makeSampleMp3(): File {
  // Leading garbage + 2 valid 417-byte MPEG-1 Layer III 128kbps 44100Hz frames
  const garbage = [0x00, 0x12, 0x34, 0x56];
  const frame = new Uint8Array(417);
  frame[0] = 0xff;
  frame[1] = 0xfb;
  frame[2] = 0x90;
  frame[3] = 0x00;
  const bytes = new Uint8Array(garbage.length + frame.length * 2);
  bytes.set(garbage, 0);
  bytes.set(frame, garbage.length);
  bytes.set(frame, garbage.length + frame.length);
  return new File([bytes], "sample_broken.mp3", { type: "audio/mpeg" });
}

function makeSampleZipEntry(
  innerPath: string,
  payloadText: string,
  outFilename: string,
  mime: string,
): File {
  const enc = new TextEncoder();
  const nameBytes = enc.encode(innerPath);
  const payload = enc.encode(payloadText);
  const buf = new ArrayBuffer(30 + nameBytes.length + payload.length);
  const view = new DataView(buf);
  view.setUint32(0, 0x04034b50, true); // PK\x03\x04
  view.setUint16(4, 20, true);
  view.setUint32(18, payload.length, true);
  view.setUint32(22, payload.length, true);
  view.setUint16(26, nameBytes.length, true);
  new Uint8Array(buf, 30).set(nameBytes);
  new Uint8Array(buf, 30 + nameBytes.length).set(payload);
  // Intentionally omit Central Directory & EOCD
  return new File([buf], outFilename, { type: mime });
}

function makeSampleCsv(): File {
  const brokenCsv =
    'Item,Status,Amount\n"Invoice #101,Pending\0,250\n"Invoice #102",Paid,490\n';
  return new File([brokenCsv], "sample_broken.csv", { type: "text/csv" });
}

function makeSamplePdf(): File {
  const brokenPdf =
    "JUNK_BYTES%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Count 0 >>\nendobj\n";
  return new File([brokenPdf], "sample_broken.pdf", {
    type: "application/pdf",
  });
}

function makeSampleJson(): File {
  const brokenJson = '{"project":"RepairAnyFile","items":[1,2,],';
  return new File([brokenJson], "sample_broken.json", {
    type: "application/json",
  });
}

function makeSampleXml(): File {
  const brokenXml =
    '<?xml version="1.0" encoding="UTF-8"?>\n<catalog><item id="1">Sample\0';
  return new File([brokenXml], "sample_broken.xml", {
    type: "application/xml",
  });
}

function makeSampleSvg(): File {
  const brokenSvg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="#10b981"/>\0';
  return new File([brokenSvg], "sample_broken.svg", {
    type: "image/svg+xml",
  });
}

function makeSampleVideo(ext: "mp4" | "mov"): File {
  const buf = new ArrayBuffer(36);
  const view = new DataView(buf);
  const bytes = new Uint8Array(buf);
  // ftyp (16 bytes)
  view.setUint32(0, 16, false);
  bytes.set([0x66, 0x74, 0x79, 0x70], 4); // ftyp
  bytes.set(ext === "mov" ? [0x71, 0x74, 0x20, 0x20] : [0x69, 0x73, 0x6f, 0x6d], 8);
  // moov (8 bytes)
  view.setUint32(16, 8, false);
  bytes.set([0x6d, 0x6f, 0x6f, 0x76], 20);
  // mdat with zeroed size (12 bytes)
  view.setUint32(24, 0, false);
  bytes.set([0x6d, 0x64, 0x61, 0x74], 28);
  bytes.set([1, 2, 3, 4], 32);
  return new File([buf], `sample_broken.${ext}`, {
    type: ext === "mov" ? "video/quicktime" : "video/mp4",
  });
}

export type SampleKind =
  | "jpeg"
  | "png"
  | "webp"
  | "gif"
  | "bmp"
  | "wav"
  | "mp3"
  | "mp4"
  | "mov"
  | "xlsx"
  | "docx"
  | "pptx"
  | "pdf"
  | "csv"
  | "json"
  | "xml"
  | "svg"
  | "zip";

export const SAMPLE_LABELS: Record<SampleKind, string> = {
  jpeg: "Broken JPEG",
  png: "Broken PNG",
  webp: "Broken WebP",
  gif: "Broken GIF",
  bmp: "Broken BMP",
  wav: "Broken WAV",
  mp3: "Broken MP3",
  mp4: "Broken MP4",
  mov: "Broken MOV",
  xlsx: "Broken XLSX",
  docx: "Broken DOCX",
  pptx: "Broken PPTX",
  pdf: "Broken PDF",
  csv: "Broken CSV",
  json: "Broken JSON",
  xml: "Broken XML",
  svg: "Broken SVG",
  zip: "Broken ZIP",
};

export function createSampleCorruptedFile(kind: SampleKind): File {
  switch (kind) {
    case "jpeg":
      return makeSampleJpeg();
    case "png":
      return makeSamplePng();
    case "webp":
      return makeSampleWebp();
    case "gif":
      return makeSampleGif();
    case "bmp":
      return makeSampleBmp();
    case "wav":
      return makeSampleWav();
    case "mp3":
      return makeSampleMp3();
    case "mp4":
      return makeSampleVideo("mp4");
    case "mov":
      return makeSampleVideo("mov");
    case "xlsx":
      return makeSampleZipEntry(
        "xl/workbook.xml",
        "<workbook/>",
        "sample_broken.xlsx",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      );
    case "docx":
      return makeSampleZipEntry(
        "word/document.xml",
        "<w:document/>",
        "sample_broken.docx",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      );
    case "pptx":
      return makeSampleZipEntry(
        "ppt/presentation.xml",
        "<p:presentation/>",
        "sample_broken.pptx",
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      );
    case "pdf":
      return makeSamplePdf();
    case "csv":
      return makeSampleCsv();
    case "json":
      return makeSampleJson();
    case "xml":
      return makeSampleXml();
    case "svg":
      return makeSampleSvg();
    case "zip":
      return makeSampleZipEntry(
        "readme.txt",
        "Recovered archive entry",
        "sample_broken.zip",
        "application/zip",
      );
  }
}
