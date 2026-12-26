export type FileFormat =
  | "jpeg"
  | "png"
  | "webp"
  | "gif"
  | "bmp"
  | "tiff"
  | "ico"
  | "wav"
  | "mp3"
  | "mp4"
  | "mov"
  | "avi"
  | "m4a"
  | "xlsx"
  | "docx"
  | "pptx"
  | "epub"
  | "pdf"
  | "csv"
  | "json"
  | "xml"
  | "svg"
  | "heic"
  | "psd"
  | "dng"
  | "ai"
  | "zip"
  | "sqlite"
  | "unknown";

export type RepairStatus =
  | "healthy"
  | "repaired"
  | "partially_repaired"
  | "unrecoverable";

export type VerificationStatus =
  | "verified_decodable"
  | "container_only"
  | "unreadable";

export interface RepairReport {
  detectedFormat: FileFormat;
  status: RepairStatus;
  verificationStatus: VerificationStatus;
  plainSummary: string;
  originalSize: number;
  repairedSize: number;
  issuesFound: string[];
  actionsTaken: string[];
  notes?: string[];
  recoveredPercentage: number | null;
}

export interface MediaProbeResult {
  decodable: boolean;
  width?: number;
  height?: number;
  durationSec?: number;
  error?: string;
}

export interface ClientRepairResult {
  report: RepairReport;
  repairedBlob: Blob;
  durationMs: number;
  engineVersion: string;
  beforeProbe?: MediaProbeResult;
  afterProbe?: MediaProbeResult;
}

export interface QueueItem {
  id: string;
  file: File;
  status: "pending" | "processing" | "done" | "error";
  result?: ClientRepairResult;
  error?: string;
}

export interface InspectEntry {
  offset: number;
  kind: string;
  length: number;
  detail: string;
}

export interface FileInspectionResult {
  detectedFormat: FileFormat;
  sizeBytes: number;
  magicHex: string;
  entryCount: number;
  entries: InspectEntry[];
  durationMs: number;
  engineVersion: string;
}

export interface MetadataItem {
  group: string;
  tag: string;
  value: string;
}

export interface MetadataExtractionResult {
  detectedFormat: FileFormat;
  sizeBytes: number;
  hasMetadata: boolean;
  hasGps: boolean;
  strippableSegments: number;
  items: MetadataItem[];
  scanTruncated?: boolean;
  durationMs: number;
  engineVersion: string;
}

export interface StripMetadataResult {
  format: FileFormat;
  removedSegments: number;
  originalSize: number;
  strippedSize: number;
  strippedBlob: Blob;
  durationMs: number;
  engineVersion: string;
}

export interface ZipEntryInfo {
  index: number;
  name: string;
  method: number;
  encrypted: boolean;
  crc32Hex: string;
  compressedSize: number;
  uncompressedSize: number;
  headerOffset: number;
  dataOffset: number;
  dataLength: number;
  extractable: boolean;
  crcValid: boolean | null;
}

export interface ZipListResult {
  hasCentralDirectory: boolean;
  entryCount: number;
  entries: ZipEntryInfo[];
  durationMs: number;
  engineVersion: string;
}

export interface RepairDiffHunk {
  offset: number;
  kind: "modified" | "inserted" | "removed";
  beforeHex: string;
  afterHex: string;
  asciiBefore: string;
  asciiAfter: string;
  totalTailBytes?: number;
  totalTrimmedBytes?: number;
}

export interface RepairDiffResult {
  detectedFormat: FileFormat;
  status: RepairStatus;
  plainSummary: string;
  originalSize: number;
  repairedSize: number;
  hunks: RepairDiffHunk[];
  durationMs: number;
  engineVersion: string;
}

export type WorkerMode =
  | "repair"
  | "inspect"
  | "extract-metadata"
  | "strip-metadata"
  | "list-zip"
  | "diff-repair";

export interface RepairWorkerRequest {
  id: string;
  mode?: WorkerMode;
  file: File;
  referenceFile?: File;
  maxInMemoryBytes: number;
}

export type RepairWorkerResponse =
  | {
      id: string;
      ok: true;
      mode?: "repair";
      report: RepairReport;
      repairedBlob: Blob;
      durationMs: number;
      engineVersion: string;
    }
  | {
      id: string;
      ok: true;
      mode: "inspect";
      inspection: FileInspectionResult;
    }
  | {
      id: string;
      ok: true;
      mode: "extract-metadata";
      metadata: MetadataExtractionResult;
    }
  | {
      id: string;
      ok: true;
      mode: "strip-metadata";
      stripped: StripMetadataResult;
    }
  | {
      id: string;
      ok: true;
      mode: "list-zip";
      zipList: ZipListResult;
    }
  | {
      id: string;
      ok: true;
      mode: "diff-repair";
      diff: RepairDiffResult;
    }
  | {
      id: string;
      ok: false;
      error: string;
    };
