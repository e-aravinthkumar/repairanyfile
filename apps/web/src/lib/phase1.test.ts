import assert from "node:assert/strict";
import { test } from "node:test";
import { crc32, createStoredZipBlob, deduplicateFilename } from "./zipBundle.ts";
import { resolveVerificationStatus } from "./repairStatus.ts";

test("crc32 computes standard IEEE checksum", () => {
  const bytes = new TextEncoder().encode("123456789");
  assert.equal(crc32(bytes), 0xcbf43926);
});

test("deduplicateFilename handles collisions, multi-dot, and extensionless names", () => {
  const seen = new Set<string>();
  assert.equal(deduplicateFilename("photo.jpg", seen), "photo.jpg");
  assert.equal(deduplicateFilename("photo.jpg", seen), "photo (1).jpg");
  assert.equal(deduplicateFilename("archive.tar.gz", seen), "archive.tar.gz");
  assert.equal(deduplicateFilename("archive.tar.gz", seen), "archive.tar (1).gz");
  assert.equal(deduplicateFilename("README", seen), "README");
  assert.equal(deduplicateFilename("README", seen), "README (1)");
});

test("createStoredZipBlob rejects empty entry list", async () => {
  await assert.rejects(() => createStoredZipBlob([]), /zero entries/);
});

test("createStoredZipBlob writes valid local, central, UTF-8 flag, and EOCD headers", async () => {
  const zip = await createStoredZipBlob([
    { name: "hello.txt", blob: new Blob(["world"]) },
    { name: "hello.txt", blob: new Blob(["again"]) },
  ]);
  const bytes = new Uint8Array(await zip.arrayBuffer());
  const view = new DataView(bytes.buffer);

  // Local file signature PK\x03\x04 and UTF-8 flag 0x0800
  assert.equal(view.getUint32(0, true), 0x04034b50);
  assert.equal(view.getUint16(6, true), 0x0800);

  // EOCD at the end (22 bytes)
  const eocdOffset = bytes.length - 22;
  assert.equal(view.getUint32(eocdOffset, true), 0x06054b50);
  assert.equal(view.getUint16(eocdOffset + 8, true), 2);
  assert.equal(view.getUint16(eocdOffset + 10, true), 2);
});

test("resolveVerificationStatus updates media formats and preserves non-media formats", () => {
  assert.equal(resolveVerificationStatus("container_only", undefined), "container_only");
  assert.equal(resolveVerificationStatus("unreadable", undefined), "unreadable");
  assert.equal(
    resolveVerificationStatus("container_only", { decodable: true, width: 10, height: 10 }),
    "verified_decodable",
  );
  assert.equal(
    resolveVerificationStatus("container_only", { decodable: false, error: "bad" }),
    "unreadable",
  );
});
