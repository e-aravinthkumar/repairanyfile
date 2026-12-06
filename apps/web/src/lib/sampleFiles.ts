/**
 * Generates real, intentionally corrupted in-memory File objects so users
 * can test RepairAnyFile locally in one click without hunting for broken files.
 */

function makeSamplePng(): File {
  // Minimal valid 2x2 RGBA PNG bytes up to IDAT, with corrupted IHDR CRC and missing IEND.
  const bytes = new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, // PNG signature
    0x00, 0x00, 0x00, 0x0d, // IHDR length (13)
    0x49, 0x48, 0x44, 0x52, // "IHDR"
    0x00, 0x00, 0x00, 0x02, // width: 2
    0x00, 0x00, 0x00, 0x02, // height: 2
    0x08, 0x06, 0x00, 0x00, 0x00, // 8-bit RGBA
    0x00, 0x00, 0x00, 0x00, // CORRUPTED CRC32 (normally 0x72 0xb6 0x0d 0x24)
    0x00, 0x00, 0x00, 0x16, // IDAT length (22)
    0x49, 0x44, 0x41, 0x54, // "IDAT"
    0x78, 0x9c, 0x63, 0x64, 0xd8, 0xc8, 0xc0, 0x00, 0x01, 0x0c, 0x90, 0x01,
    0x64, 0x60, 0x10, 0xc0, 0x00, 0x00, 0x3b, 0x86, 0x04, 0x02,
    0x00, 0x00, 0x00, 0x00, // CORRUPTED IDAT CRC32
    // Missing IEND chunk
  ]);
  return new File([bytes], "sample_broken.png", { type: "image/png" });
}

function makeSampleWav(): File {
  const sampleRate = 8000;
  const durationSec = 0.5;
  const numSamples = Math.floor(sampleRate * durationSec);
  const dataSize = numSamples * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  // RIFF header with intentionally zeroed RIFF size (offset 4)
  view.setUint32(0, 0x52494646, false); // "RIFF"
  view.setUint32(4, 0, true); // CORRUPTED RIFF size (0 instead of 36 + dataSize)
  view.setUint32(8, 0x57415645, false); // "WAVE"

  // fmt subchunk
  view.setUint32(12, 0x666d7420, false); // "fmt "
  view.setUint32(16, 16, true); // PCM
  view.setUint16(20, 1, true); // AudioFormat = 1
  view.setUint16(22, 1, true); // NumChannels = 1
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);

  // data subchunk with intentionally zeroed data size (offset 40)
  view.setUint32(36, 0x64617461, false); // "data"
  view.setUint32(40, 0, true); // CORRUPTED data size (0)

  for (let i = 0; i < numSamples; i++) {
    const sample = Math.sin((2 * Math.PI * 440 * i) / sampleRate) * 0.3;
    view.setInt16(44 + i * 2, Math.floor(sample * 32767), true);
  }

  return new File([buffer], "sample_broken.wav", { type: "audio/wav" });
}

function makeSampleCsv(): File {
  const brokenCsv =
    'Item,Status,Amount\n"Invoice #101,Pending\0,250\n"Invoice #102",Paid,490\n';
  return new File([brokenCsv], "sample_broken.csv", { type: "text/csv" });
}

export type SampleKind = "png" | "wav" | "csv";

export function createSampleCorruptedFile(kind: SampleKind): File {
  switch (kind) {
    case "png":
      return makeSamplePng();
    case "wav":
      return makeSampleWav();
    case "csv":
      return makeSampleCsv();
  }
}
