import type {
  ClientRepairResult,
  RepairWorkerRequest,
  RepairWorkerResponse,
} from "@/types/repair";
import { probeMediaDecodability } from "@/lib/mediaProbe";
import { resolveVerificationStatus } from "@/lib/repairStatus";

export type { ClientRepairResult };

let workerInstance: Worker | null = null;

function getWorker(): Worker {
  if (!workerInstance) {
    workerInstance = new Worker(
      new URL("../workers/repair.worker.ts", import.meta.url),
      { type: "module" },
    );
  }
  return workerInstance;
}

const MAX_LOCAL_FILE_BYTES = 512 * 1024 * 1024; // 512 MB guard for 32-bit WASM memory

export async function repairFileLocally(file: File): Promise<ClientRepairResult> {
  if (file.size > MAX_LOCAL_FILE_BYTES) {
    throw new Error("File exceeds the 512 MB browser WebAssembly memory limit.");
  }
  const worker = getWorker();
  const id = crypto.randomUUID();
  const buffer = await file.arrayBuffer();

  const workerOutput = await new Promise<{
    report: ClientRepairResult["report"];
    repairedBlob: Blob;
    durationMs: number;
    engineVersion: string;
  }>((resolve, reject) => {
    const handleMessage = (event: MessageEvent<RepairWorkerResponse>) => {
      if (event.data.id !== id) return;
      worker.removeEventListener("message", handleMessage);
      worker.removeEventListener("error", handleError);

      if (!event.data.ok) {
        reject(new Error(event.data.error));
        return;
      }

      const mimeType = file.type || "application/octet-stream";
      resolve({
        report: event.data.report,
        repairedBlob: new Blob([event.data.repairedBuffer], { type: mimeType }),
        durationMs: event.data.durationMs,
        engineVersion: event.data.engineVersion,
      });
    };

    const handleError = (event: ErrorEvent) => {
      worker.removeEventListener("message", handleMessage);
      worker.removeEventListener("error", handleError);
      if (workerInstance === worker) {
        worker.terminate();
        workerInstance = null;
      }
      reject(new Error(event.message || "Worker execution failed"));
    };

    worker.addEventListener("message", handleMessage);
    worker.addEventListener("error", handleError);

    const request: RepairWorkerRequest = {
      id,
      filename: file.name,
      buffer,
    };
    worker.postMessage(request, [buffer]);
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
