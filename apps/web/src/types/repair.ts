export type FileFormat =
  | "jpeg"
  | "png"
  | "webp"
  | "wav"
  | "mp3"
  | "xlsx"
  | "csv"
  | "zip"
  | "unknown";

export type RepairStatus =
  | "healthy"
  | "repaired"
  | "partially_repaired"
  | "unrecoverable";

export interface RepairReport {
  detectedFormat: FileFormat;
  status: RepairStatus;
  originalSize: number;
  repairedSize: number;
  issuesFound: string[];
  actionsTaken: string[];
  recoveredPercentage: number;
}

export interface RepairWorkerRequest {
  id: string;
  filename: string;
  buffer: ArrayBuffer;
}

export type RepairWorkerResponse =
  | {
      id: string;
      ok: true;
      report: RepairReport;
      repairedBuffer: ArrayBuffer;
      durationMs: number;
      engineVersion: string;
    }
  | {
      id: string;
      ok: false;
      error: string;
    };
