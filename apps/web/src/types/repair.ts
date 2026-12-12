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
  | "xlsx"
  | "docx"
  | "pptx"
  | "pdf"
  | "csv"
  | "json"
  | "xml"
  | "svg"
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

export interface RepairWorkerRequest {
  id: string;
  mode?: "repair" | "inspect";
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
      ok: false;
      error: string;
    };
