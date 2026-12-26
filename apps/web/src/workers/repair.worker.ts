import type {
  FileFormat,
  RepairReport,
  RepairWorkerRequest,
  RepairWorkerResponse,
} from "../types/repair";

interface WasmRepairResult {
  readonly reportJson: string;
  bytesView(): Uint8Array;
  free(): void;
}

interface WasmStreamPatch {
  readonly reportJson: string;
  readonly headConsumed: number;
  headView(): Uint8Array;
  tailAppendView(): Uint8Array;
  free(): void;
}

interface RepairWasmModule {
  default(moduleOrPath?: string | URL): Promise<unknown>;
  repair_file(bytes: Uint8Array, filenameHint?: string): WasmRepairResult;
  detect_format_prefix(prefix: Uint8Array, filenameHint?: string): FileFormat;
  plan_stream_patch(
    head: Uint8Array,
    tail: Uint8Array,
    totalSize: number,
    filenameHint?: string,
  ): WasmStreamPatch;
  repair_video_with_reference(
    brokenBytes: Uint8Array,
    referenceBytes: Uint8Array,
    filenameHint?: string,
  ): WasmRepairResult;
  inspect_file_structure(bytes: Uint8Array, filenameHint?: string): string;
  extract_metadata(bytes: Uint8Array, filenameHint?: string): string;
  strip_metadata(bytes: Uint8Array, filenameHint?: string): WasmRepairResult;
  list_zip_entries(bytes: Uint8Array): string;
  diff_repair_bytes(bytes: Uint8Array, filenameHint?: string): string;
  engine_version(): string;
}

const STREAM_THRESHOLD_BYTES = 25 * 1024 * 1024; // 25 MB
const HEAD_SLICE_BYTES = 64 * 1024; // 64 KB
const TAIL_SLICE_BYTES = 64 * 1024; // 64 KB (captures PDF xref + %%EOF)
const STREAMABLE_FORMATS = new Set<FileFormat>([
  "wav",
  "webp",
  "bmp",
  "gif",
  "pdf",
  "mp4",
  "mov",
  "m4a",
]);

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
    })().catch((err) => {
      wasmModulePromise = null;
      throw err;
    });
  }
  return wasmModulePromise;
}

function copyView(view: Uint8Array): Uint8Array<ArrayBuffer> {
  const copy = new Uint8Array(new ArrayBuffer(view.length));
  copy.set(view);
  return copy;
}

async function repairInMemory(
  wasm: RepairWasmModule,
  file: File,
  mimeType: string,
): Promise<{ report: RepairReport; repairedBlob: Blob }> {
  const buffer = await file.arrayBuffer();
  const inputBytes = new Uint8Array(buffer);
  const result = wasm.repair_file(inputBytes, file.name);
  try {
    const report = JSON.parse(result.reportJson) as RepairReport;
    const outputCopy = copyView(result.bytesView());
    return {
      report,
      repairedBlob: new Blob([outputCopy], { type: mimeType }),
    };
  } finally {
    result.free();
  }
}

async function repairViaStreamPatch(
  wasm: RepairWasmModule,
  file: File,
  mimeType: string,
): Promise<{ report: RepairReport; repairedBlob: Blob }> {
  const headEnd = Math.min(file.size, HEAD_SLICE_BYTES);
  const tailStart = Math.max(0, file.size - TAIL_SLICE_BYTES);
  const [headBuf, tailBuf] = await Promise.all([
    file.slice(0, headEnd).arrayBuffer(),
    file.slice(tailStart).arrayBuffer(),
  ]);

  const patch = wasm.plan_stream_patch(
    new Uint8Array(headBuf),
    new Uint8Array(tailBuf),
    file.size,
    file.name,
  );
  try {
    const report = JSON.parse(patch.reportJson) as RepairReport;
    const headCopy = copyView(patch.headView());
    const tailCopy = copyView(patch.tailAppendView());

    const parts: BlobPart[] = [headCopy];
    if (patch.headConsumed < file.size) {
      parts.push(file.slice(patch.headConsumed));
    }
    if (tailCopy.length > 0) {
      parts.push(tailCopy);
    }

    return {
      report,
      repairedBlob: new Blob(parts, { type: mimeType }),
    };
  } finally {
    patch.free();
  }
}

self.addEventListener(
  "message",
  async (event: MessageEvent<RepairWorkerRequest>) => {
    const { id, mode = "repair", file, referenceFile, maxInMemoryBytes } = event.data;
    const startedAt = performance.now();
    const mimeType = file.type || "application/octet-stream";

    try {
      if (file.size === 0) {
        throw new Error("file is empty");
      }

      const wasm = await getWasmModule();

      if (mode === "inspect") {
        // Read up to 16 MB for read-only structure inspection
        const slice = file.slice(0, Math.min(file.size, 16 * 1024 * 1024));
        const buf = await slice.arrayBuffer();
        const rawJson = wasm.inspect_file_structure(new Uint8Array(buf), file.name);
        const parsed = JSON.parse(rawJson);
        const durationMs = Math.round(performance.now() - startedAt);
        self.postMessage({
          id,
          ok: true,
          mode: "inspect",
          inspection: {
            ...parsed,
            sizeBytes: file.size,
            durationMs,
            engineVersion: wasm.engine_version(),
          },
        } satisfies RepairWorkerResponse);
        return;
      }

      if (mode === "extract-metadata") {
        const METADATA_SCAN_LIMIT = 32 * 1024 * 1024;
        const slice = file.slice(0, Math.min(file.size, METADATA_SCAN_LIMIT));
        const buf = await slice.arrayBuffer();
        const parsed = JSON.parse(wasm.extract_metadata(new Uint8Array(buf), file.name));
        self.postMessage({
          id,
          ok: true,
          mode: "extract-metadata",
          metadata: {
            ...parsed,
            sizeBytes: file.size,
            scanTruncated: file.size > METADATA_SCAN_LIMIT,
            durationMs: Math.round(performance.now() - startedAt),
            engineVersion: wasm.engine_version(),
          },
        } satisfies RepairWorkerResponse);
        return;
      }

      if (mode === "strip-metadata") {
        if (file.size > maxInMemoryBytes) {
          const limitMb = Math.round(maxInMemoryBytes / (1024 * 1024));
          throw new Error(`File exceeds ${limitMb} MB safe in-browser memory limit.`);
        }
        const buf = await file.arrayBuffer();
        const result = wasm.strip_metadata(new Uint8Array(buf), file.name);
        try {
          const parsed = JSON.parse(result.reportJson);
          const outputCopy = copyView(result.bytesView());
          const strippedMime =
            parsed.format === "jpeg"
              ? "image/jpeg"
              : parsed.format === "png"
                ? "image/png"
                : parsed.format === "webp"
                  ? "image/webp"
                  : mimeType;
          self.postMessage({
            id,
            ok: true,
            mode: "strip-metadata",
            stripped: {
              ...parsed,
              strippedBlob: new Blob([outputCopy], { type: strippedMime }),
              durationMs: Math.round(performance.now() - startedAt),
              engineVersion: wasm.engine_version(),
            },
          } satisfies RepairWorkerResponse);
        } finally {
          result.free();
        }
        return;
      }

      if (mode === "list-zip") {
        if (file.size > maxInMemoryBytes) {
          const limitMb = Math.round(maxInMemoryBytes / (1024 * 1024));
          throw new Error(`Archive exceeds ${limitMb} MB safe in-browser memory limit.`);
        }
        const buf = await file.arrayBuffer();
        const parsed = JSON.parse(wasm.list_zip_entries(new Uint8Array(buf)));
        self.postMessage({
          id,
          ok: true,
          mode: "list-zip",
          zipList: {
            ...parsed,
            durationMs: Math.round(performance.now() - startedAt),
            engineVersion: wasm.engine_version(),
          },
        } satisfies RepairWorkerResponse);
        return;
      }

      if (mode === "diff-repair") {
        if (file.size > maxInMemoryBytes) {
          const limitMb = Math.round(maxInMemoryBytes / (1024 * 1024));
          throw new Error(`File exceeds ${limitMb} MB safe in-browser memory limit.`);
        }
        const buf = await file.arrayBuffer();
        const parsed = JSON.parse(wasm.diff_repair_bytes(new Uint8Array(buf), file.name));
        self.postMessage({
          id,
          ok: true,
          mode: "diff-repair",
          diff: {
            ...parsed,
            durationMs: Math.round(performance.now() - startedAt),
            engineVersion: wasm.engine_version(),
          },
        } satisfies RepairWorkerResponse);
        return;
      }

      let outcome: { report: RepairReport; repairedBlob: Blob };

      if (referenceFile) {
        if (file.size + referenceFile.size > maxInMemoryBytes) {
          const limitMb = Math.round(maxInMemoryBytes / (1024 * 1024));
          throw new Error(
            `Combined broken + reference video exceeds ${limitMb} MB safe in-browser memory on this device.`,
          );
        }
        const [brokenBuf, refBuf] = await Promise.all([
          file.arrayBuffer(),
          referenceFile.arrayBuffer(),
        ]);
        const result = wasm.repair_video_with_reference(
          new Uint8Array(brokenBuf),
          new Uint8Array(refBuf),
          file.name,
        );
        try {
          const report = JSON.parse(result.reportJson) as RepairReport;
          const outputCopy = copyView(result.bytesView());
          outcome = {
            report,
            repairedBlob: new Blob([outputCopy], { type: mimeType }),
          };
        } finally {
          result.free();
        }
      } else if (file.size > STREAM_THRESHOLD_BYTES) {
        const prefixBuf = await file
          .slice(0, Math.min(file.size, HEAD_SLICE_BYTES))
          .arrayBuffer();
        const detected = wasm.detect_format_prefix(
          new Uint8Array(prefixBuf),
          file.name,
        );

        if (STREAMABLE_FORMATS.has(detected)) {
          outcome = await repairViaStreamPatch(wasm, file, mimeType);
        } else if (file.size > maxInMemoryBytes) {
          const limitMb = Math.round(maxInMemoryBytes / (1024 * 1024));
          throw new Error(
            `${detected.toUpperCase()} files larger than ${limitMb} MB exceed safe in-browser memory on this device.`,
          );
        } else {
          outcome = await repairInMemory(wasm, file, mimeType);
        }
      } else {
        outcome = await repairInMemory(wasm, file, mimeType);
      }

      const durationMs = Math.round(performance.now() - startedAt);
      const response: RepairWorkerResponse = {
        id,
        ok: true,
        report: outcome.report,
        repairedBlob: outcome.repairedBlob,
        durationMs,
        engineVersion: wasm.engine_version(),
      };
      self.postMessage(response);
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
