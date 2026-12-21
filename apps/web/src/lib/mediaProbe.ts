import type { FileFormat, MediaProbeResult } from "@/types/repair";

const IMAGE_FORMATS = new Set<FileFormat>([
  "jpeg",
  "png",
  "webp",
  "gif",
  "bmp",
  "ico",
]);

const AUDIO_FORMATS = new Set<FileFormat>(["wav", "mp3", "m4a"]);
const VIDEO_FORMATS = new Set<FileFormat>(["mp4", "mov"]);

function loadImageElement(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Image decode failed"));
    };
    img.src = url;
  });
}

/**
 * Probes whether the browser can natively decode an image or audio Blob.
 * Returns `undefined` for non-media formats (PDF, XLSX, DOCX, PPTX, CSV, ZIP).
 */
export async function probeMediaDecodability(
  format: FileFormat,
  blob: Blob,
): Promise<MediaProbeResult | undefined> {
  if (IMAGE_FORMATS.has(format)) {
    try {
      const bitmap = await createImageBitmap(blob);
      const width = bitmap.width;
      const height = bitmap.height;
      bitmap.close();
      return { decodable: true, width, height };
    } catch {
      try {
        const img = await loadImageElement(blob);
        return {
          decodable: true,
          width: img.naturalWidth,
          height: img.naturalHeight,
        };
      } catch (err) {
        return {
          decodable: false,
          error: err instanceof Error ? err.message : "Image decode failed",
        };
      }
    }
  }

  if (AUDIO_FORMATS.has(format)) {
    return new Promise<MediaProbeResult>((resolve) => {
      const url = URL.createObjectURL(blob);
      const audio = document.createElement("audio");
      audio.preload = "metadata";

      let settled = false;
      const cleanup = () => {
        clearTimeout(timer);
        audio.removeAttribute("src");
        audio.load();
        URL.revokeObjectURL(url);
      };

      const finish = (result: MediaProbeResult) => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve(result);
      };

      const timer = setTimeout(() => {
        finish({ decodable: false, error: "Audio metadata probe timed out" });
      }, 3000);

      audio.addEventListener(
        "loadedmetadata",
        () => {
          const durationSec = Number.isFinite(audio.duration)
            ? audio.duration
            : undefined;
          finish({ decodable: true, durationSec });
        },
        { once: true },
      );

      audio.addEventListener(
        "error",
        () => {
          finish({ decodable: false, error: "Audio decode failed" });
        },
        { once: true },
      );

      audio.src = url;
    });
  }

  if (VIDEO_FORMATS.has(format)) {
    return new Promise<MediaProbeResult>((resolve) => {
      const url = URL.createObjectURL(blob);
      const video = document.createElement("video");
      video.preload = "metadata";

      let settled = false;
      const cleanup = () => {
        clearTimeout(timer);
        video.removeAttribute("src");
        video.load();
        URL.revokeObjectURL(url);
      };

      const finish = (result: MediaProbeResult) => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve(result);
      };

      const timer = setTimeout(() => {
        finish({ decodable: false, error: "Video metadata probe timed out" });
      }, 3000);

      video.addEventListener(
        "loadedmetadata",
        () => {
          const durationSec = Number.isFinite(video.duration)
            ? video.duration
            : undefined;
          finish({
            decodable: true,
            width: video.videoWidth || undefined,
            height: video.videoHeight || undefined,
            durationSec,
          });
        },
        { once: true },
      );

      video.addEventListener(
        "error",
        () => {
          finish({ decodable: false, error: "Video decode failed" });
        },
        { once: true },
      );

      video.src = url;
    });
  }

  return undefined;
}

/**
 * Re-encodes a decodable image Blob through a 2D canvas into a clean,
 * spec-compliant JPEG or PNG Blob.
 */
export async function salvageImageViaCanvas(
  blob: Blob,
  targetMime: "image/png" | "image/jpeg",
): Promise<Blob> {
  let source: ImageBitmap | HTMLImageElement;
  let width: number;
  let height: number;
  let closeSource: () => void;

  try {
    const bitmap = await createImageBitmap(blob);
    source = bitmap;
    width = bitmap.width;
    height = bitmap.height;
    closeSource = () => bitmap.close();
  } catch {
    const img = await loadImageElement(blob);
    source = img;
    width = img.naturalWidth;
    height = img.naturalHeight;
    closeSource = () => {};
  }

  try {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Could not acquire 2D canvas context for re-encoding.");
    }
    ctx.drawImage(source, 0, 0);

    const quality = targetMime === "image/jpeg" ? 0.92 : undefined;
    const encoded = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result) {
            resolve(result);
          } else {
            reject(new Error("Canvas re-encoding produced an empty image."));
          }
        },
        targetMime,
        quality,
      );
    });
    return encoded;
  } finally {
    closeSource();
  }
}
