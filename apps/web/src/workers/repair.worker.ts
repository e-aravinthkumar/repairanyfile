import type {
  RepairReport,
  RepairWorkerRequest,
  RepairWorkerResponse,
} from "../types/repair";

interface WasmRepairResult {
  readonly reportJson: string;
  takeBytes(): Uint8Array;
  free(): void;
}

interface RepairWasmModule {
  default(moduleOrPath?: string | URL): Promise<unknown>;
  repair_file(bytes: Uint8Array, filenameHint?: string): WasmRepairResult;
  engine_version(): string;
}

let wasmModulePromise: Promise<RepairWasmModule> | null = null;

async function getWasmModule(): Promise<RepairWasmModule> {
  if (!wasmModulePromise) {
    wasmModulePromise = (async () => {
      const wasmUrl = new URL("/wasm/repair_wasm.js", self.location.origin);
      const wasmMod = (await import(
        /* webpackIgnore: true */ wasmUrl.href
      )) as RepairWasmModule;
      const binaryUrl = new URL(
        "/wasm/repair_wasm_bg.wasm",
        self.location.origin,
      );
      await wasmMod.default(binaryUrl);
      return wasmMod;
    })();
  }
  return wasmModulePromise;
}

self.addEventListener(
  "message",
  async (event: MessageEvent<RepairWorkerRequest>) => {
    const { id, filename, buffer } = event.data;
    const startedAt = performance.now();

    try {
      const wasm = await getWasmModule();
      const inputBytes = new Uint8Array(buffer);
      const result = wasm.repair_file(inputBytes, filename);

      try {
        const report = JSON.parse(result.reportJson) as RepairReport;
        const outputBytes = result.takeBytes();
        const repairedCopy = new Uint8Array(outputBytes.length);
        repairedCopy.set(outputBytes);
        const repairedBuffer = repairedCopy.buffer;
        const durationMs = Math.round(performance.now() - startedAt);

        const response: RepairWorkerResponse = {
          id,
          ok: true,
          report,
          repairedBuffer,
          durationMs,
          engineVersion: wasm.engine_version(),
        };
        self.postMessage(response, { transfer: [repairedBuffer] });
      } finally {
        result.free();
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unknown WASM repair error";
      const response: RepairWorkerResponse = {
        id,
        ok: false,
        error: message,
      };
      self.postMessage(response);
    }
  },
);
