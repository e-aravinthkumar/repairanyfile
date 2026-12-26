import type {
  ClientRepairResult,
  FileInspectionResult,
  MetadataExtractionResult,
  RepairDiffResult,
  RepairWorkerRequest,
  RepairWorkerResponse,
  StripMetadataResult,
  WorkerMode,
  ZipListResult,
} from "@/types/repair";
import { probeMediaDecodability } from "@/lib/mediaProbe";
import { resolveVerificationStatus } from "@/lib/repairStatus";

export type { ClientRepairResult };

let workerInstance: Worker | null = null;
const pendingRejectors = new Map<string, (err: Error) => void>();

function resetWorker(worker: Worker, error: Error) {
  if (workerInstance === worker) {
    worker.terminate();
    workerInstance = null;
  }
  const rejectors = Array.from(pendingRejectors.values());
  pendingRejectors.clear();
  for (const reject of rejectors) {
    reject(error);
  }
}

function getWorker(): Worker {
  if (!workerInstance) {
    const worker = new Worker(
      new URL("../workers/repair.worker.ts", import.meta.url),
      { type: "module" },
    );
    worker.addEventListener("error", (event: ErrorEvent) => {
      resetWorker(
        worker,
        new Error(event.message || "Worker execution failed"),
      );
    });
    worker.addEventListener("messageerror", () => {
      resetWorker(
        worker,
        new Error("Worker message deserialization failed"),
      );
    });
    workerInstance = worker;
  }
  return workerInstance;
}

const DESKTOP_IN_MEMORY_CAP = 512 * 1024 * 1024; // 512 MB
const MOBILE_IN_MEMORY_CAP = 150 * 1024 * 1024; // 150 MB

export function getSafeInMemoryCapBytes(): number {
  if (typeof navigator === "undefined") {
    return DESKTOP_IN_MEMORY_CAP;
  }
  const deviceMem = (navigator as Navigator & { deviceMemory?: number })
    .deviceMemory;
  const isMobileUa = /Android|iPhone|iPad|iPod|Mobile/i.test(
    navigator.userAgent,
  );
  if (isMobileUa || (deviceMem !== undefined && deviceMem <= 4)) {
    return MOBILE_IN_MEMORY_CAP;
  }
  return DESKTOP_IN_MEMORY_CAP;
}

export async function repairFileLocally(
  file: File,
  referenceFile?: File,
): Promise<ClientRepairResult> {
  const worker = getWorker();
  const id = crypto.randomUUID();
  const maxInMemoryBytes = getSafeInMemoryCapBytes();

  const workerOutput = await new Promise<{
    report: ClientRepairResult["report"];
    repairedBlob: Blob;
    durationMs: number;
    engineVersion: string;
  }>((resolve, reject) => {
    const cleanup = () => {
      worker.removeEventListener("message", handleMessage);
      pendingRejectors.delete(id);
    };

    const fail = (err: Error) => {
      cleanup();
      reject(err);
    };

    const handleMessage = (event: MessageEvent<RepairWorkerResponse>) => {
      if (event.data.id !== id) return;
      if (!event.data.ok) {
        fail(new Error(event.data.error));
        return;
      }
      if (event.data.mode && event.data.mode !== "repair") {
        fail(new Error(`Unexpected worker response mode: ${event.data.mode}`));
        return;
      }

      cleanup();
      resolve({
        report: event.data.report,
        repairedBlob: event.data.repairedBlob,
        durationMs: event.data.durationMs,
        engineVersion: event.data.engineVersion,
      });
    };

    pendingRejectors.set(id, fail);
    worker.addEventListener("message", handleMessage);

    const request: RepairWorkerRequest = {
      id,
      file,
      referenceFile,
      maxInMemoryBytes,
    };
    try {
      worker.postMessage(request);
    } catch (err) {
      fail(err instanceof Error ? err : new Error("Failed to post message to worker"));
    }
  });

  const [beforeProbe, afterProbe] = await Promise.all([
    probeMediaDecodability(workerOutput.report.detectedFormat, file),
    probeMediaDecodability(
      workerOutput.report.detectedFormat,
      workerOutput.repairedBlob,
    ),
  ]);

  workerOutput.report.verificationStatus = resolveVerificationStatus(
    workerOutput.report.verificationStatus,
    afterProbe,
  );

  return {
    ...workerOutput,
    beforeProbe,
    afterProbe,
  };
}

async function runWorkerMode<T>(
  mode: WorkerMode,
  file: File,
  extract: (msg: Extract<RepairWorkerResponse, { ok: true }>) => T | undefined,
): Promise<T> {
  const worker = getWorker();
  const id = crypto.randomUUID();
  const maxInMemoryBytes = getSafeInMemoryCapBytes();

  return new Promise<T>((resolve, reject) => {
    const cleanup = () => {
      worker.removeEventListener("message", handleMessage);
      pendingRejectors.delete(id);
    };

    const fail = (err: Error) => {
      cleanup();
      reject(err);
    };

    const handleMessage = (event: MessageEvent<RepairWorkerResponse>) => {
      if (event.data.id !== id) return;
      if (!event.data.ok) {
        fail(new Error(event.data.error));
        return;
      }
      const value = extract(event.data);
      if (value === undefined) {
        fail(new Error(`Unexpected worker response for mode: ${mode}`));
        return;
      }
      cleanup();
      resolve(value);
    };

    pendingRejectors.set(id, fail);
    worker.addEventListener("message", handleMessage);

    const request: RepairWorkerRequest = {
      id,
      mode,
      file,
      maxInMemoryBytes,
    };
    try {
      worker.postMessage(request);
    } catch (err) {
      fail(err instanceof Error ? err : new Error("Failed to post message to worker"));
    }
  });
}

export async function inspectFileLocally(
  file: File,
): Promise<FileInspectionResult> {
  return runWorkerMode("inspect", file, (msg) =>
    msg.mode === "inspect" ? msg.inspection : undefined,
  );
}

export async function extractMetadataLocally(
  file: File,
): Promise<MetadataExtractionResult> {
  return runWorkerMode("extract-metadata", file, (msg) =>
    msg.mode === "extract-metadata" ? msg.metadata : undefined,
  );
}

export async function stripMetadataLocally(
  file: File,
): Promise<StripMetadataResult> {
  return runWorkerMode("strip-metadata", file, (msg) =>
    msg.mode === "strip-metadata" ? msg.stripped : undefined,
  );
}

export async function listZipEntriesLocally(
  file: File,
): Promise<ZipListResult> {
  return runWorkerMode("list-zip", file, (msg) =>
    msg.mode === "list-zip" ? msg.zipList : undefined,
  );
}

export async function diffRepairLocally(
  file: File,
): Promise<RepairDiffResult> {
  return runWorkerMode("diff-repair", file, (msg) =>
    msg.mode === "diff-repair" ? msg.diff : undefined,
  );
}
