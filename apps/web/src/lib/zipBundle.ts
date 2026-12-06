const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function deduplicateFilename(name: string, seen: Set<string>): string {
  if (!seen.has(name)) {
    seen.add(name);
    return name;
  }
  const dotIdx = name.lastIndexOf(".");
  const stem = dotIdx > 0 ? name.slice(0, dotIdx) : name;
  const ext = dotIdx > 0 ? name.slice(dotIdx) : "";
  let counter = 1;
  while (seen.has(`${stem} (${counter})${ext}`)) {
    counter++;
  }
  const unique = `${stem} (${counter})${ext}`;
  seen.add(unique);
  return unique;
}

export interface ZipBundleEntry {
  name: string;
  blob: Blob;
}

/**
 * Packages multiple Blobs into a stored-only (compression method = 0) ZIP
 * archive sequentially to keep peak browser memory bounded.
 */
export async function createStoredZipBlob(
  entries: ZipBundleEntry[],
): Promise<Blob> {
  if (entries.length === 0) {
    throw new Error("Cannot create a ZIP archive with zero entries.");
  }

  const encoder = new TextEncoder();
  const seenNames = new Set<string>();
  const parts: BlobPart[] = [];
  const centralRecords: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const uniqueName = deduplicateFilename(entry.name, seenNames);
    const nameBytes = encoder.encode(uniqueName);
    const payload = new Uint8Array(await entry.blob.arrayBuffer());
    const checksum = crc32(payload);
    const size = payload.byteLength;

    // Local File Header (30 bytes + filename)
    const localHeader = new ArrayBuffer(30 + nameBytes.length);
    const lv = new DataView(localHeader);
    lv.setUint32(0, 0x04034b50, true); // PK\x03\x04
    lv.setUint16(4, 20, true); // version needed
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // method = 0 (stored)
    lv.setUint16(10, 0, true); // mod time
    lv.setUint16(12, 0, true); // mod date
    lv.setUint32(14, checksum, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true); // extra len
    new Uint8Array(localHeader, 30).set(nameBytes);

    // Central Directory Header (46 bytes + filename)
    const centralBuf = new ArrayBuffer(46 + nameBytes.length);
    const cv = new DataView(centralBuf);
    cv.setUint32(0, 0x02014b50, true); // PK\x01\x02
    cv.setUint16(4, 20, true); // version made by
    cv.setUint16(6, 20, true); // version needed
    cv.setUint16(8, 0x0800, true); // UTF-8 filename flag
    cv.setUint16(10, 0, true); // method = 0 (stored)
    cv.setUint16(12, 0, true); // mod time
    cv.setUint16(14, 0, true); // mod date
    cv.setUint32(16, checksum, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true); // extra len
    cv.setUint16(32, 0, true); // comment len
    cv.setUint16(34, 0, true); // disk start
    cv.setUint16(36, 0, true); // internal attrs
    cv.setUint32(38, 0, true); // external attrs
    cv.setUint32(42, offset, true); // local header offset
    new Uint8Array(centralBuf, 46).set(nameBytes);

    parts.push(localHeader, payload);
    centralRecords.push(new Uint8Array(centralBuf));
    offset += 30 + nameBytes.length + size;
  }

  let cdSize = 0;
  for (const rec of centralRecords) {
    parts.push(rec.buffer as ArrayBuffer);
    cdSize += rec.byteLength;
  }

  // End of Central Directory (22 bytes)
  const eocd = new ArrayBuffer(22);
  const ev = new DataView(eocd);
  ev.setUint32(0, 0x06054b50, true); // PK\x05\x06
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, centralRecords.length, true);
  ev.setUint16(10, centralRecords.length, true);
  ev.setUint32(12, cdSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);
  parts.push(eocd);

  return new Blob(parts, { type: "application/zip" });
}
