/**
 * Lightweight sample metadata (labels + kinds). Kept separate from
 * sampleFiles.ts so the dropzone can render sample buttons without pulling
 * the byte-level sample generators into the initial page bundle.
 */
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
  | "zip"
  | "sqlite";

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
  sqlite: "Broken SQLite",
};

export function isSampleKind(value: string): value is SampleKind {
  return Object.prototype.hasOwnProperty.call(SAMPLE_LABELS, value);
}
