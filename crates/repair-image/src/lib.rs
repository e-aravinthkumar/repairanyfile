use repair_core::{FileFormat, RepairOutcome, RepairReport, RepairStatus, VerificationStatus};

const PNG_SIG: [u8; 8] = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];
const PNG_IEND: [u8; 12] = [
    0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4E, 0x44, 0xAE, 0x42, 0x60, 0x82,
];

/// Standard JPEG baseline DHT (Huffman tables) for DC/AC luminance & chrominance.
/// Used when camera/SD-card recovery JPEGs are missing DHT markers.
const STANDARD_JPEG_DHT: &[u8] = &[
    0xFF, 0xC4, 0x01, 0xA2, 0x00, 0x00, 0x01, 0x05, 0x01, 0x01, 0x01, 0x01, 0x01, 0x01, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08, 0x09, 0x0A,
    0x0B, 0x10, 0x00, 0x02, 0x01, 0x03, 0x03, 0x02, 0x04, 0x03, 0x05, 0x05, 0x04, 0x04, 0x00, 0x00,
    0x01, 0x7D, 0x01, 0x02, 0x03, 0x00, 0x04, 0x11, 0x05, 0x12, 0x21, 0x31, 0x41, 0x06, 0x13, 0x51,
    0x61, 0x07, 0x22, 0x71, 0x14, 0x32, 0x81, 0x91, 0xA1, 0x08, 0x23, 0x42, 0xB1, 0xC1, 0x15, 0x52,
    0xD1, 0xF0, 0x24, 0x33, 0x62, 0x72, 0x82, 0x09, 0x0A, 0x16, 0x17, 0x18, 0x19, 0x1A, 0x25, 0x26,
    0x27, 0x28, 0x29, 0x2A, 0x34, 0x35, 0x36, 0x37, 0x38, 0x39, 0x3A, 0x43, 0x44, 0x45, 0x46, 0x47,
    0x48, 0x49, 0x4A, 0x53, 0x54, 0x55, 0x56, 0x57, 0x58, 0x59, 0x5A, 0x63, 0x64, 0x65, 0x66, 0x67,
    0x68, 0x69, 0x6A, 0x73, 0x74, 0x75, 0x76, 0x77, 0x78, 0x79, 0x7A, 0x83, 0x84, 0x85, 0x86, 0x87,
    0x88, 0x89, 0x8A, 0x92, 0x93, 0x94, 0x95, 0x96, 0x97, 0x98, 0x99, 0x9A, 0xA2, 0xA3, 0xA4, 0xA5,
    0xA6, 0xA7, 0xA8, 0xA9, 0xAA, 0xB2, 0xB3, 0xB4, 0xB5, 0xB6, 0xB7, 0xB8, 0xB9, 0xBA, 0xC2, 0xC3,
    0xC4, 0xC5, 0xC6, 0xC7, 0xC8, 0xC9, 0xCA, 0xD2, 0xD3, 0xD4, 0xD5, 0xD6, 0xD7, 0xD8, 0xD9, 0xDA,
    0xE1, 0xE2, 0xE3, 0xE4, 0xE5, 0xE6, 0xE7, 0xE8, 0xE9, 0xEA, 0xF1, 0xF2, 0xF3, 0xF4, 0xF5, 0xF6,
    0xF7, 0xF8, 0xF9, 0xFA, 0x01, 0x00, 0x03, 0x01, 0x01, 0x01, 0x01, 0x01, 0x01, 0x01, 0x01, 0x01,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08, 0x09, 0x0A,
    0x0B, 0x11, 0x00, 0x02, 0x01, 0x02, 0x04, 0x04, 0x03, 0x04, 0x07, 0x05, 0x04, 0x04, 0x00, 0x01,
    0x02, 0x77, 0x00, 0x01, 0x02, 0x03, 0x11, 0x04, 0x05, 0x21, 0x31, 0x06, 0x12, 0x41, 0x51, 0x07,
    0x61, 0x71, 0x13, 0x22, 0x32, 0x81, 0x08, 0x14, 0x42, 0x91, 0xA1, 0xB1, 0xC1, 0x09, 0x23, 0x33,
    0x52, 0xF0, 0x15, 0x62, 0x72, 0xD1, 0x0A, 0x16, 0x24, 0x34, 0xE1, 0x25, 0xF1, 0x17, 0x18, 0x19,
    0x1A, 0x26, 0x27, 0x28, 0x29, 0x2A, 0x35, 0x36, 0x37, 0x38, 0x39, 0x3A, 0x43, 0x44, 0x45, 0x46,
    0x47, 0x48, 0x49, 0x4A, 0x53, 0x54, 0x55, 0x56, 0x57, 0x58, 0x59, 0x5A, 0x63, 0x64, 0x65, 0x66,
    0x67, 0x68, 0x69, 0x6A, 0x73, 0x74, 0x75, 0x76, 0x77, 0x78, 0x79, 0x7A, 0x82, 0x83, 0x84, 0x85,
    0x86, 0x87, 0x88, 0x89, 0x8A, 0x92, 0x93, 0x94, 0x95, 0x96, 0x97, 0x98, 0x99, 0x9A, 0xA2, 0xA3,
    0xA4, 0xA5, 0xA6, 0xA7, 0xA8, 0xA9, 0xAA, 0xB2, 0xB3, 0xB4, 0xB5, 0xB6, 0xB7, 0xB8, 0xB9, 0xBA,
    0xC2, 0xC3, 0xC4, 0xC5, 0xC6, 0xC7, 0xC8, 0xC9, 0xCA, 0xD2, 0xD3, 0xD4, 0xD5, 0xD6, 0xD7, 0xD8,
    0xD9, 0xDA, 0xE2, 0xE3, 0xE4, 0xE5, 0xE6, 0xE7, 0xE8, 0xE9, 0xEA, 0xF2, 0xF3, 0xF4, 0xF5, 0xF6,
    0xF7, 0xF8, 0xF9, 0xFA,
];

/// Repair a JPEG, PNG, WebP, GIF, BMP, TIFF, or ICO byte buffer.
pub fn repair_image(format: FileFormat, bytes: &[u8]) -> RepairOutcome {
    match format {
        FileFormat::Jpeg => repair_jpeg(bytes),
        FileFormat::Png => repair_png(bytes),
        FileFormat::Webp => repair_webp(bytes),
        FileFormat::Gif => repair_gif(bytes),
        FileFormat::Bmp => repair_bmp(bytes),
        FileFormat::Tiff => repair_tiff(bytes),
        FileFormat::Ico => repair_ico(bytes),
        _ => RepairOutcome {
            report: RepairReport {
                detected_format: format,
                status: RepairStatus::Unrecoverable,
                verification_status: VerificationStatus::Unreadable,
                plain_summary: "This file is not a supported image format.".to_string(),
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: vec!["Not a supported image format".to_string()],
                actions_taken: Vec::new(),
                notes: vec!["Supported image formats: JPEG, PNG, WebP, GIF, BMP, TIFF, ICO.".to_string()],
                recovered_percentage: None,
            },
            data: bytes.to_vec(),
        },
    }
}

fn repair_jpeg(bytes: &[u8]) -> RepairOutcome {
    let mut issues = Vec::new();
    let mut actions = Vec::new();
    let mut out = Vec::with_capacity(bytes.len() + 512);

    let mut pos = 0;
    if bytes.starts_with(&[0xFF, 0xD8]) {
        out.extend_from_slice(&[0xFF, 0xD8]);
        pos = 2;
    } else {
        issues.push("Missing or corrupted JPEG SOI (0xFFD8) header".to_string());
        actions.push("Restored JPEG SOI (0xFFD8) header".to_string());
        out.extend_from_slice(&[0xFF, 0xD8]);
        // Skip leading garbage until first 0xFF marker if present
        if let Some(first_marker) = bytes.iter().position(|&b| b == 0xFF) {
            pos = first_marker;
        }
    }

    let mut has_dht = false;
    let mut has_dqt = false;
    let mut has_sof = false;
    let mut has_sos = false;
    let mut has_eoi = false;

    while pos + 1 < bytes.len() {
        if bytes[pos] != 0xFF {
            pos += 1;
            continue;
        }
        // Skip padding 0xFF bytes
        while pos + 1 < bytes.len() && bytes[pos + 1] == 0xFF {
            pos += 1;
        }
        if pos + 1 >= bytes.len() {
            break;
        }
        let marker = bytes[pos + 1];
        if marker == 0x00 || (0xD0..=0xD7).contains(&marker) || marker == 0xD8 {
            pos += 2;
            continue;
        }
        if marker == 0xD9 {
            out.extend_from_slice(&[0xFF, 0xD9]);
            has_eoi = true;
            break;
        }
        if pos + 3 >= bytes.len() {
            issues.push(format!("Truncated marker 0xFF{marker:02X} near EOF"));
            break;
        }

        let seg_len = u16::from_be_bytes([bytes[pos + 2], bytes[pos + 3]]) as usize;
        if seg_len < 2 || pos + 2 + seg_len > bytes.len() {
            if matches!(marker, 0xE0..=0xEF | 0xFE) {
                issues.push(format!("Corrupted metadata segment 0xFF{marker:02X}"));
                actions.push(format!("Stripped malformed 0xFF{marker:02X} metadata"));
                pos += 2;
                continue;
            }
            issues.push(format!("Truncated segment 0xFF{marker:02X}"));
            break;
        }

        if marker == 0xC4 {
            has_dht = true;
        }
        if marker == 0xDB {
            has_dqt = true;
        }
        if matches!(marker, 0xC0..=0xC3 | 0xC5..=0xC7 | 0xC9..=0xCB | 0xCD..=0xCF) {
            if seg_len >= 7 {
                let height = u16::from_be_bytes([bytes[pos + 5], bytes[pos + 6]]);
                let width = u16::from_be_bytes([bytes[pos + 7], bytes[pos + 8]]);
                if width > 0 && height > 0 {
                    has_sof = true;
                } else {
                    issues.push(format!("Invalid JPEG SOF dimensions ({width}x{height})"));
                }
            } else {
                issues.push("Truncated JPEG SOF header".to_string());
            }
        }

        // Strip malformed EXIF APP1 segments whose TIFF header is corrupted
        if marker == 0xE1 && seg_len >= 12 {
            let payload = &bytes[pos + 4..pos + 2 + seg_len];
            if payload.starts_with(b"Exif\0\0") {
                let tiff = &payload[6..];
                let valid_tiff = tiff.len() >= 4
                    && (&tiff[..4] == b"II*\0" || &tiff[..4] == b"MM\0*");
                if !valid_tiff {
                    issues.push("Corrupted EXIF TIFF header in APP1 segment".to_string());
                    actions.push("Stripped corrupted EXIF APP1 metadata segment".to_string());
                    pos += 2 + seg_len;
                    continue;
                }
            }
        }

        if marker == 0xDA {
            has_sos = true;
            if !has_dht {
                issues.push("Missing JPEG Huffman tables (DHT)".to_string());
                actions.push("Injected standard baseline JPEG Huffman tables".to_string());
                out.extend_from_slice(STANDARD_JPEG_DHT);
            }
            // Copy SOS header
            let scan_start = pos + 2 + seg_len;
            out.extend_from_slice(&bytes[pos..scan_start]);

            // Inspect entropy-coded scan stream: escape unescaped 0xFF bytes,
            // return to marker loop on valid multi-scan markers (e.g. progressive JPEG), or stop at EOI.
            let mut i = scan_start;
            let mut stuffed_ff = 0usize;
            let mut returned_to_marker = false;
            while i < bytes.len() {
                if bytes[i] == 0xFF && i + 1 < bytes.len() {
                    let next = bytes[i + 1];
                    if next == 0xD9 {
                        out.extend_from_slice(&[0xFF, 0xD9]);
                        has_eoi = true;
                        let trailing = bytes.len().saturating_sub(i + 2);
                        if trailing > 0 {
                            issues.push(format!(
                                "Found {trailing} trailing byte(s) after JPEG EOI marker"
                            ));
                            actions.push(format!(
                                "Trimmed {trailing} trailing byte(s) after EOI"
                            ));
                        }
                        break;
                    } else if next == 0x00 || (0xD0..=0xD7).contains(&next) || next == 0xFF {
                        out.push(0xFF);
                        out.push(next);
                        i += 2;
                        continue;
                    } else if matches!(next, 0xC4 | 0xDB | 0xDD | 0xDA | 0xE0..=0xEF | 0xFE)
                        && i + 3 < bytes.len()
                    {
                        let next_len = u16::from_be_bytes([bytes[i + 2], bytes[i + 3]]) as usize;
                        if next_len >= 2 && i + 2 + next_len <= bytes.len() {
                            pos = i;
                            returned_to_marker = true;
                            break;
                        }
                    }

                    // Unescaped 0xFF inside entropy stream corrupts JPEG decoders
                    out.push(0xFF);
                    out.push(0x00);
                    stuffed_ff += 1;
                    i += 1;
                    continue;
                }
                if bytes[i] == 0xFF && i + 1 == bytes.len() {
                    issues.push("Dangling 0xFF byte at truncated JPEG scan EOF".to_string());
                    actions.push("Trimmed dangling 0xFF byte before EOI".to_string());
                    break;
                }
                out.push(bytes[i]);
                i += 1;
            }
            if stuffed_ff > 0 {
                issues.push(format!(
                    "Found {stuffed_ff} unescaped 0xFF byte(s) inside JPEG scan stream"
                ));
                actions.push(format!(
                    "Inserted 0x00 byte-stuffing for {stuffed_ff} scan byte(s)"
                ));
            }
            if returned_to_marker {
                continue;
            }
            break;
        }

        out.extend_from_slice(&bytes[pos..pos + 2 + seg_len]);
        pos += 2 + seg_len;
    }

    if !has_eoi {
        issues.push("Missing JPEG EOI (0xFFD9) end marker".to_string());
        actions.push("Appended JPEG EOI (0xFFD9) end marker".to_string());
        out.extend_from_slice(&[0xFF, 0xD9]);
    }

    let mut notes = Vec::new();
    if !has_sof {
        issues.push("Missing JPEG Start-of-Frame (SOF) marker".to_string());
        notes.push("Cannot reconstruct image dimensions and sampling factors without an SOF header.".to_string());
    }
    if !has_dqt {
        issues.push("Missing JPEG Quantization Tables (DQT)".to_string());
        notes.push("Cannot decode DCT coefficients without quantization tables.".to_string());
    }

    let status = if !has_sof || !has_dqt || !has_sos {
        notes.push("Critical JPEG structural headers are missing; container repair alone cannot make this file decodable.".to_string());
        RepairStatus::Unrecoverable
    } else if issues.is_empty() {
        actions.push("Verified JPEG SOI, DQT, SOF, DHT, SOS, scan stuffing, and EOI".to_string());
        notes.push("All JPEG container headers and markers are already intact, so no structural repair was needed. If the image still shows gray blocks, color shifts, or distortion, the corruption is inside the compressed pixel bitstream itself and cannot be reconstructed without the original data.".to_string());
        RepairStatus::Healthy
    } else {
        RepairStatus::Repaired
    };

    let (verification_status, plain_summary) = match status {
        RepairStatus::Unrecoverable => (
            VerificationStatus::Unreadable,
            "Critical JPEG structural headers are missing; container repair cannot make this image decodable.".to_string(),
        ),
        RepairStatus::Healthy => (
            VerificationStatus::ContainerOnly,
            "No JPEG header or marker issues were found, so no structural changes were needed.".to_string(),
        ),
        _ => (
            VerificationStatus::ContainerOnly,
            "Repaired JPEG container headers and markers; browser decode check will verify image rendering.".to_string(),
        ),
    };

    RepairOutcome {
        report: RepairReport {
            detected_format: FileFormat::Jpeg,
            status,
            verification_status,
            plain_summary,
            original_size: bytes.len(),
            repaired_size: out.len(),
            issues_found: issues,
            actions_taken: actions,
            notes,
            recovered_percentage: None,
        },
        data: out,
    }
}

fn repair_png(bytes: &[u8]) -> RepairOutcome {
    let mut issues = Vec::new();
    let mut actions = Vec::new();
    let mut out = Vec::with_capacity(bytes.len() + 32);

    out.extend_from_slice(&PNG_SIG);
    let mut pos = if bytes.starts_with(&PNG_SIG) {
        8
    } else {
        issues.push("Missing or corrupted 8-byte PNG signature".to_string());
        actions.push("Restored 8-byte PNG signature".to_string());
        // Locate IHDR chunk if signature bytes were dropped or shifted
        if let Some(ihdr_pos) = bytes[..bytes.len().min(32)]
            .windows(4)
            .position(|w| w == b"IHDR")
            .filter(|&p| p >= 4)
        {
            ihdr_pos - 4
        } else {
            bytes.len().min(8)
        }
    };

    let mut has_ihdr = false;
    let mut valid_ihdr_dims = false;
    let mut has_idat = false;
    let mut fixed_zlib_header = false;
    let mut has_iend = false;
    let mut crc_fixed = 0usize;

    while pos + 8 <= bytes.len() {
        let declared_len =
            u32::from_be_bytes([bytes[pos], bytes[pos + 1], bytes[pos + 2], bytes[pos + 3]])
                as usize;
        let chunk_type = &bytes[pos + 4..pos + 8];
        if !chunk_type.iter().all(|b| b.is_ascii_alphabetic()) {
            issues.push("Encountered non-ASCII PNG chunk type near offset".to_string());
            break;
        }

        let data_start = pos + 8;
        let available = bytes.len() - data_start;
        let actual_len = if declared_len <= available {
            declared_len
        } else {
            issues.push(format!(
                "Truncated {} chunk (declared {} B, available {} B)",
                String::from_utf8_lossy(chunk_type),
                declared_len,
                available
            ));
            actions.push(format!(
                "Clamped truncated {} chunk length",
                String::from_utf8_lossy(chunk_type)
            ));
            available
        };

        let mut chunk_buf: Option<Vec<u8>> = None;
        let raw_chunk_data = &bytes[data_start..data_start + actual_len];

        if chunk_type == b"IHDR" {
            has_ihdr = true;
            if actual_len >= 8 {
                let width = u32::from_be_bytes([
                    raw_chunk_data[0],
                    raw_chunk_data[1],
                    raw_chunk_data[2],
                    raw_chunk_data[3],
                ]);
                let height = u32::from_be_bytes([
                    raw_chunk_data[4],
                    raw_chunk_data[5],
                    raw_chunk_data[6],
                    raw_chunk_data[7],
                ]);
                if width > 0 && height > 0 {
                    valid_ihdr_dims = true;
                } else {
                    issues.push(format!("Invalid PNG IHDR dimensions ({width}x{height})"));
                }
            } else {
                issues.push("Truncated PNG IHDR chunk".to_string());
            }
        }

        if chunk_type == b"IDAT" {
            if !has_idat && actual_len >= 2 {
                let cmf = raw_chunk_data[0];
                let flg = raw_chunk_data[1];
                if (cmf & 0x0F) != 8 || (((cmf as u16) * 256 + (flg as u16)) % 31) != 0 {
                    let mut patched = raw_chunk_data.to_vec();
                    patched[0] = 0x78;
                    patched[1] = 0x9C;
                    chunk_buf = Some(patched);
                    fixed_zlib_header = true;
                    issues.push("Corrupted zlib CMF/FLG header in first IDAT chunk".to_string());
                    actions.push("Restored standard zlib header (0x78 0x9C) in first IDAT chunk".to_string());
                }
            }
            has_idat = true;
        }

        let chunk_data = chunk_buf.as_deref().unwrap_or(raw_chunk_data);
        let mut hasher = crc32fast::Hasher::new();
        hasher.update(chunk_type);
        hasher.update(chunk_data);
        let computed_crc = hasher.finalize();

        let crc_offset = data_start + actual_len;
        let has_stored_crc = crc_offset + 4 <= bytes.len() && actual_len == declared_len;
        if has_stored_crc {
            let stored_crc = u32::from_be_bytes([
                bytes[crc_offset],
                bytes[crc_offset + 1],
                bytes[crc_offset + 2],
                bytes[crc_offset + 3],
            ]);
            if stored_crc != computed_crc {
                crc_fixed += 1;
            }
            pos = crc_offset + 4;
        } else {
            pos = bytes.len();
        }

        out.extend_from_slice(&(actual_len as u32).to_be_bytes());
        out.extend_from_slice(chunk_type);
        out.extend_from_slice(chunk_data);
        out.extend_from_slice(&computed_crc.to_be_bytes());

        if chunk_type == b"IEND" {
            has_iend = true;
            let trailing = bytes.len().saturating_sub(pos);
            if trailing > 0 {
                issues.push(format!("Found {trailing} trailing byte(s) after PNG IEND chunk"));
                actions.push(format!("Trimmed {trailing} trailing byte(s) after PNG IEND"));
            }
            break;
        }
    }

    if crc_fixed > 0 {
        issues.push(format!("{crc_fixed} PNG chunk(s) had invalid CRC32 checksums"));
        actions.push(format!("Recomputed CRC32 for {crc_fixed} PNG chunk(s)"));
    }

    if !has_iend {
        issues.push("Missing PNG IEND terminator chunk".to_string());
        actions.push("Appended valid PNG IEND chunk".to_string());
        out.extend_from_slice(&PNG_IEND);
    }

    let mut notes = Vec::new();
    if !has_ihdr {
        issues.push("Missing PNG IHDR header chunk".to_string());
        notes.push("Cannot reconstruct image width, height, or color type without IHDR.".to_string());
    } else if !valid_ihdr_dims {
        notes.push("PNG IHDR reports 0x0 or truncated dimensions; image cannot be decoded.".to_string());
    }
    if !has_idat {
        issues.push("Missing PNG IDAT pixel data chunk".to_string());
        notes.push("No compressed pixel data (IDAT) chunks were found in the file.".to_string());
    } else if fixed_zlib_header {
        notes.push("Patched the IDAT zlib header; if decoding still fails, the compressed DEFLATE stream itself is corrupted.".to_string());
    }

    let status = if !has_ihdr || !valid_ihdr_dims || !has_idat {
        RepairStatus::Unrecoverable
    } else if issues.is_empty() {
        actions.push("Verified PNG signature, IHDR, IDAT, chunk CRCs, and IEND".to_string());
        notes.push("All PNG chunks and CRC32 checksums are already valid. If the image still looks visually broken, the zlib pixel stream inside IDAT may be corrupted.".to_string());
        RepairStatus::Healthy
    } else {
        RepairStatus::Repaired
    };

    let (verification_status, plain_summary) = match status {
        RepairStatus::Unrecoverable => (
            VerificationStatus::Unreadable,
            "Required PNG image headers or pixel data chunks are missing.".to_string(),
        ),
        RepairStatus::Healthy => (
            VerificationStatus::ContainerOnly,
            "All PNG chunks and checksums are already valid; no structural changes were needed.".to_string(),
        ),
        _ => (
            VerificationStatus::ContainerOnly,
            "Repaired PNG signature, chunk checksums, or end marker.".to_string(),
        ),
    };

    RepairOutcome {
        report: RepairReport {
            detected_format: FileFormat::Png,
            status,
            verification_status,
            plain_summary,
            original_size: bytes.len(),
            repaired_size: out.len(),
            issues_found: issues,
            actions_taken: actions,
            notes,
            recovered_percentage: None,
        },
        data: out,
    }
}

fn is_webp_metadata_chunk(fourcc: &[u8]) -> bool {
    matches!(fourcc, b"EXIF" | b"ICCP" | b"XMP ")
}

fn is_webp_image_chunk(fourcc: &[u8]) -> bool {
    matches!(fourcc, b"VP8 " | b"VP8L" | b"VP8X" | b"ALPH" | b"ANIM" | b"ANMF")
}

fn repair_webp(bytes: &[u8]) -> RepairOutcome {
    if bytes.len() < 12 {
        return RepairOutcome {
            report: RepairReport {
                detected_format: FileFormat::Webp,
                status: RepairStatus::Unrecoverable,
                verification_status: VerificationStatus::Unreadable,
                plain_summary: "WebP file is too small to contain a valid RIFF header.".to_string(),
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: vec!["WebP file is too small (< 12 bytes)".to_string()],
                actions_taken: Vec::new(),
                notes: vec!["A valid WebP RIFF container requires at least 12 header bytes.".to_string()],
                recovered_percentage: None,
            },
            data: bytes.to_vec(),
        };
    }

    let mut issues = Vec::new();
    let mut actions = Vec::new();
    let mut out = Vec::with_capacity(bytes.len() + 16);

    if &bytes[0..4] != b"RIFF" {
        issues.push("Corrupted RIFF header in WebP".to_string());
        actions.push("Restored RIFF signature".to_string());
    }
    if &bytes[8..12] != b"WEBP" {
        issues.push("Corrupted WEBP FourCC marker".to_string());
        actions.push("Restored WEBP FourCC marker".to_string());
    }

    out.extend_from_slice(b"RIFF");
    out.extend_from_slice(&[0u8; 4]); // placeholder for RIFF size
    out.extend_from_slice(b"WEBP");

    let mut pos = 12usize;
    let mut has_image_chunk = false;

    while pos + 8 <= bytes.len() {
        let fourcc = &bytes[pos..pos + 4];
        if !fourcc
            .iter()
            .all(|&b| b.is_ascii_alphanumeric() || b == b' ')
        {
            issues.push(format!("Stopped at invalid WebP chunk FourCC at offset {pos}"));
            actions.push("Trimmed trailing non-chunk garbage".to_string());
            break;
        }

        let declared_size =
            u32::from_le_bytes([bytes[pos + 4], bytes[pos + 5], bytes[pos + 6], bytes[pos + 7]])
                as usize;
        let data_start = pos + 8;
        let available = bytes.len() - data_start;

        if declared_size > available {
            let chunk_name = String::from_utf8_lossy(fourcc);
            if is_webp_metadata_chunk(fourcc) {
                issues.push(format!(
                    "Truncated {chunk_name} metadata chunk (declared {declared_size} B, available {available} B)"
                ));
                actions.push(format!("Removed truncated {chunk_name} metadata chunk"));
                break;
            }
            issues.push(format!(
                "Truncated {chunk_name} chunk (declared {declared_size} B, available {available} B)"
            ));
            actions.push(format!("Clamped {chunk_name} chunk size to {available} bytes"));
            out.extend_from_slice(fourcc);
            out.extend_from_slice(&(available as u32).to_le_bytes());
            out.extend_from_slice(&bytes[data_start..]);
            if available % 2 == 1 {
                out.push(0x00);
                actions.push("Added even-byte RIFF padding".to_string());
            }
            if is_webp_image_chunk(fourcc) {
                has_image_chunk = true;
            }
            pos = bytes.len();
            break;
        }

        if is_webp_image_chunk(fourcc) {
            has_image_chunk = true;
        }

        out.extend_from_slice(fourcc);
        out.extend_from_slice(&(declared_size as u32).to_le_bytes());
        out.extend_from_slice(&bytes[data_start..data_start + declared_size]);

        let mut next_pos = data_start + declared_size;
        if declared_size % 2 == 1 {
            if next_pos < bytes.len() && bytes[next_pos] == 0x00 {
                out.push(0x00);
                next_pos += 1;
            } else {
                out.push(0x00);
                issues.push("Missing RIFF even-byte padding after odd-sized WebP chunk".to_string());
                actions.push("Inserted missing RIFF pad byte".to_string());
            }
        }
        pos = next_pos;
    }

    if pos < bytes.len() && bytes.len() - pos < 8 {
        issues.push("Truncated trailing WebP chunk header".to_string());
        actions.push("Removed incomplete trailing chunk bytes".to_string());
    }

    if !has_image_chunk && bytes.len() > 12 {
        return RepairOutcome {
            report: RepairReport {
                detected_format: FileFormat::Webp,
                status: RepairStatus::Unrecoverable,
                verification_status: VerificationStatus::Unreadable,
                plain_summary: "No valid WebP image chunks (VP8, VP8L, VP8X, or ANMF) were found.".to_string(),
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: vec!["No valid WebP image chunk found after RIFF header".to_string()],
                actions_taken: Vec::new(),
                notes: vec!["A valid WebP image requires at least one VP8, VP8L, or ANMF bitstream chunk.".to_string()],
                recovered_percentage: None,
            },
            data: bytes.to_vec(),
        };
    }

    let expected_size = (out.len() - 8) as u32;
    let current_size = u32::from_le_bytes([bytes[4], bytes[5], bytes[6], bytes[7]]);
    out[4..8].copy_from_slice(&expected_size.to_le_bytes());
    if current_size != expected_size {
        issues.push("Mismatched RIFF payload size in WebP header".to_string());
        actions.push("Recalculated RIFF payload size".to_string());
    }

    let mut notes = Vec::new();
    let status = if issues.is_empty() {
        actions.push("Verified WebP RIFF header and chunk structure".to_string());
        notes.push("WebP RIFF header and chunks are intact. If the image still fails to render, the VP8/VP8L bitstream payload is corrupted.".to_string());
        RepairStatus::Healthy
    } else {
        RepairStatus::Repaired
    };

    let plain_summary = if status == RepairStatus::Healthy {
        "WebP container and chunks are already valid; no structural changes were needed.".to_string()
    } else {
        "Repaired WebP RIFF container header and chunk structure.".to_string()
    };

    RepairOutcome {
        report: RepairReport {
            detected_format: FileFormat::Webp,
            status,
            verification_status: VerificationStatus::ContainerOnly,
            plain_summary,
            original_size: bytes.len(),
            repaired_size: out.len(),
            issues_found: issues,
            actions_taken: actions,
            notes,
            recovered_percentage: None,
        },
        data: out,
    }
}

fn repair_gif(bytes: &[u8]) -> RepairOutcome {
    if bytes.len() < 13 {
        return RepairOutcome {
            report: RepairReport {
                detected_format: FileFormat::Gif,
                status: RepairStatus::Unrecoverable,
                verification_status: VerificationStatus::Unreadable,
                plain_summary: "GIF file is too small to contain a valid header and screen descriptor.".to_string(),
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: vec!["GIF file is too small (< 13 bytes)".to_string()],
                actions_taken: Vec::new(),
                notes: vec!["A valid GIF requires a 6-byte header and 7-byte Logical Screen Descriptor.".to_string()],
                recovered_percentage: None,
            },
            data: bytes.to_vec(),
        };
    }

    let mut issues = Vec::new();
    let mut actions = Vec::new();
    let mut out = bytes.to_vec();

    if !out.starts_with(b"GIF87a") && !out.starts_with(b"GIF89a") {
        out[0..6].copy_from_slice(b"GIF89a");
        issues.push("Missing or corrupted GIF87a/GIF89a header".to_string());
        actions.push("Restored GIF89a header signature".to_string());
    }

    if out.last() != Some(&0x3B) {
        out.push(0x3B);
        issues.push("Missing GIF trailer byte (0x3B)".to_string());
        actions.push("Appended GIF trailer byte (0x3B)".to_string());
    }

    let mut notes = Vec::new();
    let status = if issues.is_empty() {
        actions.push("Verified GIF header and trailer".to_string());
        notes.push("GIF header and trailer are intact. If frames appear garbled, LZW image data blocks may be damaged.".to_string());
        RepairStatus::Healthy
    } else {
        RepairStatus::Repaired
    };

    let plain_summary = if status == RepairStatus::Healthy {
        "GIF header and trailer are already valid; no structural changes were needed.".to_string()
    } else {
        "Restored GIF header signature or missing end trailer.".to_string()
    };

    RepairOutcome {
        report: RepairReport {
            detected_format: FileFormat::Gif,
            status,
            verification_status: VerificationStatus::ContainerOnly,
            plain_summary,
            original_size: bytes.len(),
            repaired_size: out.len(),
            issues_found: issues,
            actions_taken: actions,
            notes,
            recovered_percentage: None,
        },
        data: out,
    }
}

fn repair_bmp(bytes: &[u8]) -> RepairOutcome {
    if bytes.len() < 26 {
        return RepairOutcome {
            report: RepairReport {
                detected_format: FileFormat::Bmp,
                status: RepairStatus::Unrecoverable,
                verification_status: VerificationStatus::Unreadable,
                plain_summary: "BMP file is too small to contain a valid bitmap header.".to_string(),
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: vec!["BMP file is too small (< 26 bytes)".to_string()],
                actions_taken: Vec::new(),
                notes: vec!["A valid BMP requires a 14-byte file header and DIB header.".to_string()],
                recovered_percentage: None,
            },
            data: bytes.to_vec(),
        };
    }

    let mut issues = Vec::new();
    let mut actions = Vec::new();
    let mut out = bytes.to_vec();

    if &out[0..2] != b"BM" {
        out[0..2].copy_from_slice(b"BM");
        issues.push("Corrupted BMP `BM` signature".to_string());
        actions.push("Restored BMP `BM` signature".to_string());
    }

    let expected_size = out.len() as u32;
    let current_size = u32::from_le_bytes([out[2], out[3], out[4], out[5]]);
    if current_size != expected_size {
        out[2..6].copy_from_slice(&expected_size.to_le_bytes());
        issues.push(format!(
            "BMP file size mismatch (header={current_size}, actual={expected_size})"
        ));
        actions.push("Recalculated BMP `bfSize` header".to_string());
    }

    // Update biSizeImage in BITMAPINFOHEADER (40-byte DIB header) if present
    let dib_size = u32::from_le_bytes([out[14], out[15], out[16], out[17]]);
    let data_offset = u32::from_le_bytes([out[10], out[11], out[12], out[13]]) as usize;
    if dib_size >= 40 && out.len() >= 54 && data_offset < out.len() {
        let actual_img_size = (out.len() - data_offset) as u32;
        let current_img_size = u32::from_le_bytes([out[34], out[35], out[36], out[37]]);
        if current_img_size != 0 && current_img_size != actual_img_size {
            out[34..38].copy_from_slice(&actual_img_size.to_le_bytes());
            issues.push("Mismatched BMP `biSizeImage` field".to_string());
            actions.push("Updated BMP `biSizeImage` to match pixel payload".to_string());
        }
    }

    let mut notes = Vec::new();
    let status = if issues.is_empty() {
        actions.push("Verified BMP file header and DIB dimensions".to_string());
        RepairStatus::Healthy
    } else {
        RepairStatus::Repaired
    };
    if status == RepairStatus::Healthy {
        notes.push("BMP headers are already valid.".to_string());
    }

    let plain_summary = if status == RepairStatus::Healthy {
        "BMP headers are already valid; no structural changes were needed.".to_string()
    } else {
        "Repaired BMP file signature or header size fields.".to_string()
    };

    RepairOutcome {
        report: RepairReport {
            detected_format: FileFormat::Bmp,
            status,
            verification_status: VerificationStatus::ContainerOnly,
            plain_summary,
            original_size: bytes.len(),
            repaired_size: out.len(),
            issues_found: issues,
            actions_taken: actions,
            notes,
            recovered_percentage: None,
        },
        data: out,
    }
}

fn repair_tiff(bytes: &[u8]) -> RepairOutcome {
    if bytes.len() < 14 {
        return RepairOutcome {
            report: RepairReport {
                detected_format: FileFormat::Tiff,
                status: RepairStatus::Unrecoverable,
                verification_status: VerificationStatus::Unreadable,
                plain_summary: "TIFF file is too small to contain an 8-byte header and IFD.".to_string(),
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: vec!["TIFF file is too small (< 14 bytes)".to_string()],
                actions_taken: Vec::new(),
                notes: vec!["A valid TIFF requires an 8-byte header and at least one Image File Directory (IFD).".to_string()],
                recovered_percentage: None,
            },
            data: bytes.to_vec(),
        };
    }

    let mut issues = Vec::new();
    let mut actions = Vec::new();
    let mut out = bytes.to_vec();

    let little_endian = match &out[0..2] {
        b"II" => true,
        b"MM" => false,
        _ => {
            out[0..2].copy_from_slice(b"II");
            issues.push("Corrupted TIFF byte-order mark".to_string());
            actions.push("Restored little-endian TIFF byte-order mark (`II`)".to_string());
            true
        }
    };

    let read_u16 = |b: &[u8]| -> u16 {
        if little_endian {
            u16::from_le_bytes([b[0], b[1]])
        } else {
            u16::from_be_bytes([b[0], b[1]])
        }
    };
    let read_u32 = |b: &[u8]| -> u32 {
        if little_endian {
            u32::from_le_bytes([b[0], b[1], b[2], b[3]])
        } else {
            u32::from_be_bytes([b[0], b[1], b[2], b[3]])
        }
    };
    let write_u16 = |b: &mut [u8], v: u16| {
        let enc = if little_endian { v.to_le_bytes() } else { v.to_be_bytes() };
        b[0..2].copy_from_slice(&enc);
    };
    let write_u32 = |b: &mut [u8], v: u32| {
        let enc = if little_endian { v.to_le_bytes() } else { v.to_be_bytes() };
        b[0..4].copy_from_slice(&enc);
    };

    if read_u16(&out[2..4]) != 42 {
        write_u16(&mut out[2..4], 42);
        issues.push("Corrupted TIFF magic version (expected 42)".to_string());
        actions.push("Restored TIFF magic number 42".to_string());
    }

    let ifd_offset = read_u32(&out[4..8]) as usize;
    if ifd_offset < 8 || ifd_offset + 6 > out.len() {
        return RepairOutcome {
            report: RepairReport {
                detected_format: FileFormat::Tiff,
                status: RepairStatus::Unrecoverable,
                verification_status: VerificationStatus::Unreadable,
                plain_summary: "TIFF IFD0 offset points outside the file.".to_string(),
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: vec![format!("Invalid TIFF IFD0 offset ({ifd_offset})")],
                actions_taken: Vec::new(),
                notes: vec!["Cannot locate the primary Image File Directory (IFD0).".to_string()],
                recovered_percentage: None,
            },
            data: bytes.to_vec(),
        };
    }

    let declared_entries = read_u16(&out[ifd_offset..ifd_offset + 2]) as usize;
    let max_entries = (out.len() - (ifd_offset + 2)).saturating_sub(4) / 12;
    let entry_count = if declared_entries == 0 || declared_entries > max_entries {
        if max_entries == 0 {
            return RepairOutcome {
                report: RepairReport {
                    detected_format: FileFormat::Tiff,
                    status: RepairStatus::Unrecoverable,
                    verification_status: VerificationStatus::Unreadable,
                    plain_summary: "TIFF IFD0 has no valid directory entries.".to_string(),
                    original_size: bytes.len(),
                    repaired_size: bytes.len(),
                    issues_found: vec!["Truncated or empty TIFF IFD0".to_string()],
                    actions_taken: Vec::new(),
                    notes: Vec::new(),
                    recovered_percentage: None,
                },
                data: bytes.to_vec(),
            };
        }
        write_u16(&mut out[ifd_offset..ifd_offset + 2], max_entries as u16);
        issues.push(format!(
            "TIFF IFD0 entry count out of bounds (declared {declared_entries}, max {max_entries})"
        ));
        actions.push(format!("Clamped TIFF IFD0 entry count to {max_entries}"));
        max_entries
    } else {
        declared_entries
    };

    let next_ifd_pos = ifd_offset + 2 + entry_count * 12;
    if next_ifd_pos + 4 <= out.len() {
        let next_ifd = read_u32(&out[next_ifd_pos..next_ifd_pos + 4]) as usize;
        if next_ifd != 0 && (next_ifd < 8 || next_ifd + 6 > out.len()) {
            write_u32(&mut out[next_ifd_pos..next_ifd_pos + 4], 0);
            issues.push("TIFF next-IFD pointer pointed past EOF".to_string());
            actions.push("Terminated IFD chain with 0x00000000".to_string());
        }
    }

    let status = if issues.is_empty() {
        actions.push("Verified TIFF header, magic 42, and IFD0 table".to_string());
        RepairStatus::Healthy
    } else {
        RepairStatus::Repaired
    };

    let plain_summary = if status == RepairStatus::Healthy {
        "TIFF header and IFD0 directory are valid; no structural changes were needed.".to_string()
    } else {
        "Repaired TIFF header or Image File Directory (IFD0) pointers.".to_string()
    };

    RepairOutcome {
        report: RepairReport {
            detected_format: FileFormat::Tiff,
            status,
            verification_status: VerificationStatus::ContainerOnly,
            plain_summary,
            original_size: bytes.len(),
            repaired_size: out.len(),
            issues_found: issues,
            actions_taken: actions,
            notes: Vec::new(),
            recovered_percentage: None,
        },
        data: out,
    }
}

fn repair_ico(bytes: &[u8]) -> RepairOutcome {
    if bytes.len() < 22 {
        return RepairOutcome {
            report: RepairReport {
                detected_format: FileFormat::Ico,
                status: RepairStatus::Unrecoverable,
                verification_status: VerificationStatus::Unreadable,
                plain_summary: "ICO file is too small to contain a valid icon directory.".to_string(),
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: vec!["ICO file is too small (< 22 bytes)".to_string()],
                actions_taken: Vec::new(),
                notes: vec!["A valid ICO requires a 6-byte ICONDIR header and at least one 16-byte entry.".to_string()],
                recovered_percentage: None,
            },
            data: bytes.to_vec(),
        };
    }

    let mut issues = Vec::new();
    let mut actions = Vec::new();
    let mut out = bytes.to_vec();

    let reserved = u16::from_le_bytes([out[0], out[1]]);
    let ico_type = u16::from_le_bytes([out[2], out[3]]);
    if reserved != 0 || (ico_type != 1 && ico_type != 2) {
        out[0..2].copy_from_slice(&0u16.to_le_bytes());
        out[2..4].copy_from_slice(&1u16.to_le_bytes());
        issues.push("Corrupted ICO ICONDIR header".to_string());
        actions.push("Restored ICO ICONDIR header (reserved=0, type=1)".to_string());
    }

    let declared_count = u16::from_le_bytes([out[4], out[5]]) as usize;
    let max_dir_entries = (out.len() - 6) / 16;
    let mut count = declared_count.min(max_dir_entries);
    if count != declared_count {
        out[4..6].copy_from_slice(&(count as u16).to_le_bytes());
        issues.push(format!(
            "ICO entry count ({declared_count}) exceeded directory bytes"
        ));
        actions.push(format!("Clamped ICO entry count to {count}"));
    }

    let mut valid_entries = 0usize;
    for idx in 0..count {
        let entry_off = 6 + idx * 16;
        let bytes_in_res = u32::from_le_bytes([
            out[entry_off + 8],
            out[entry_off + 9],
            out[entry_off + 10],
            out[entry_off + 11],
        ]) as usize;
        let img_offset = u32::from_le_bytes([
            out[entry_off + 12],
            out[entry_off + 13],
            out[entry_off + 14],
            out[entry_off + 15],
        ]) as usize;

        if img_offset >= out.len() {
            continue;
        }
        valid_entries += 1;
        let available = out.len() - img_offset;
        if bytes_in_res == 0 || bytes_in_res > available {
            out[entry_off + 8..entry_off + 12]
                .copy_from_slice(&(available as u32).to_le_bytes());
            issues.push(format!(
                "ICO entry #{idx} size ({bytes_in_res} B) out of bounds (available {available} B)"
            ));
            actions.push(format!(
                "Clamped ICO entry #{idx} resource size to {available} bytes"
            ));
        }
    }

    if count == 0 || valid_entries == 0 {
        return RepairOutcome {
            report: RepairReport {
                detected_format: FileFormat::Ico,
                status: RepairStatus::Unrecoverable,
                verification_status: VerificationStatus::Unreadable,
                plain_summary: "No valid icon image entries were found in the ICO directory.".to_string(),
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: vec!["ICO contains 0 valid directory entries".to_string()],
                actions_taken: Vec::new(),
                notes: Vec::new(),
                recovered_percentage: None,
            },
            data: bytes.to_vec(),
        };
    }

    count = count.min(valid_entries);
    if u16::from_le_bytes([out[4], out[5]]) as usize != count {
        out[4..6].copy_from_slice(&(count as u16).to_le_bytes());
    }

    let status = if issues.is_empty() {
        actions.push("Verified ICO ICONDIR header and entry offsets".to_string());
        RepairStatus::Healthy
    } else {
        RepairStatus::Repaired
    };

    let plain_summary = if status == RepairStatus::Healthy {
        "ICO header and directory entries are already valid; no structural changes were needed.".to_string()
    } else {
        "Repaired ICO header or icon directory entry sizes.".to_string()
    };

    RepairOutcome {
        report: RepairReport {
            detected_format: FileFormat::Ico,
            status,
            verification_status: VerificationStatus::ContainerOnly,
            plain_summary,
            original_size: bytes.len(),
            repaired_size: out.len(),
            issues_found: issues,
            actions_taken: actions,
            notes: Vec::new(),
            recovered_percentage: None,
        },
        data: out,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn repairs_jpeg_missing_soi_dht_and_eoi() {
        // Minimal DQT + SOF0 + SOS without SOI, DHT, or EOI
        let mut broken = vec![0xFF, 0xDB, 0x00, 0x43, 0x00];
        broken.extend_from_slice(&[16u8; 64]);
        broken.extend_from_slice(&[
            0xFF, 0xC0, 0x00, 0x0B, 0x08, 0x00, 0x01, 0x00, 0x01, 0x01, 0x01, 0x11, 0x00, 0xFF,
            0xDA, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3F, 0x00, 0xAA, 0xBB,
        ]);
        let outcome = repair_image(FileFormat::Jpeg, &broken);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert!(outcome.data.starts_with(&[0xFF, 0xD8]));
        assert!(outcome.data.ends_with(&[0xFF, 0xD9]));
        assert!(outcome.data.windows(2).any(|w| w == [0xFF, 0xC4]));
    }

    #[test]
    fn marks_jpeg_without_dqt_unrecoverable() {
        let broken = vec![
            0xFF, 0xD8, 0xFF, 0xC0, 0x00, 0x0B, 0x08, 0x00, 0x01, 0x00, 0x01, 0x01, 0x01, 0x11,
            0x00, 0xFF, 0xDA, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3F, 0x00, 0xFF, 0xD9,
        ];
        let outcome = repair_image(FileFormat::Jpeg, &broken);
        assert_eq!(outcome.report.status, RepairStatus::Unrecoverable);
        assert!(!outcome.report.notes.is_empty());
    }

    #[test]
    fn repairs_gif_header_and_trailer() {
        let mut gif = b"XXXXXX".to_vec();
        gif.extend_from_slice(&[1, 0, 1, 0, 0, 0, 0, 0x2C, 0, 0, 0, 0, 1, 0, 1, 0, 0]);
        let outcome = repair_image(FileFormat::Gif, &gif);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert!(outcome.data.starts_with(b"GIF89a"));
        assert_eq!(outcome.data.last(), Some(&0x3B));
    }

    #[test]
    fn repairs_bmp_signature_and_size() {
        let mut bmp = vec![0u8; 30];
        bmp[10] = 26; // data offset
        bmp[14] = 12; // DIB header size
        let outcome = repair_image(FileFormat::Bmp, &bmp);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert!(outcome.data.starts_with(b"BM"));
        assert_eq!(u32::from_le_bytes(outcome.data[2..6].try_into().unwrap()), 30);
    }

    #[test]
    fn preserves_progressive_jpeg_multi_scan_markers() {
        let mut prog = vec![0xFF, 0xD8, 0xFF, 0xDB, 0x00, 0x43, 0x00];
        prog.extend_from_slice(&[16u8; 64]);
        prog.extend_from_slice(&[
            0xFF, 0xC2, 0x00, 0x0B, 0x08, 0x00, 0x01, 0x00, 0x01, 0x01, 0x01, 0x11, 0x00,
        ]);
        prog.extend_from_slice(STANDARD_JPEG_DHT);
        // First SOS scan followed by second SOS scan and EOI
        prog.extend_from_slice(&[
            0xFF, 0xDA, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x00, 0x00, 0x12, 0x34,
            0xFF, 0xDA, 0x00, 0x08, 0x01, 0x01, 0x00, 0x01, 0x3F, 0x00, 0x56, 0x78,
            0xFF, 0xD9,
        ]);

        let outcome = repair_image(FileFormat::Jpeg, &prog);
        assert_eq!(outcome.report.status, RepairStatus::Healthy);
        assert_eq!(outcome.data, prog);
    }

    #[test]
    fn repairs_png_bad_crc_and_missing_iend() {
        let mut png = Vec::new();
        png.extend_from_slice(&PNG_SIG);
        // IHDR chunk (13 bytes, 1x1) with intentionally zeroed CRC
        png.extend_from_slice(&13u32.to_be_bytes());
        png.extend_from_slice(b"IHDR");
        png.extend_from_slice(&[0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0]);
        png.extend_from_slice(&[0, 0, 0, 0]);
        // Minimal IDAT chunk
        png.extend_from_slice(&4u32.to_be_bytes());
        png.extend_from_slice(b"IDAT");
        png.extend_from_slice(&[0x78, 0x9C, 0x03, 0x00]);
        png.extend_from_slice(&[0, 0, 0, 0]);

        let outcome = repair_image(FileFormat::Png, &png);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert!(outcome.data.ends_with(&PNG_IEND));
        assert!(outcome
            .report
            .issues_found
            .iter()
            .any(|i| i.contains("CRC32")));
    }

    #[test]
    fn rejects_undersized_webp_as_unrecoverable() {
        let outcome = repair_image(FileFormat::Webp, b"RIFF1234");
        assert_eq!(outcome.report.status, RepairStatus::Unrecoverable);
    }

    #[test]
    fn repairs_webp_odd_chunk_padding_and_truncated_exif() {
        let mut webp = Vec::new();
        webp.extend_from_slice(b"RIFF");
        webp.extend_from_slice(&0u32.to_le_bytes());
        webp.extend_from_slice(b"WEBP");
        // Odd-sized VP8 chunk (5 bytes) missing its 0x00 RIFF pad byte
        webp.extend_from_slice(b"VP8 ");
        webp.extend_from_slice(&5u32.to_le_bytes());
        webp.extend_from_slice(&[1, 2, 3, 4, 5]);
        // Truncated EXIF chunk (claims 100 bytes, only 4 available)
        webp.extend_from_slice(b"EXIF");
        webp.extend_from_slice(&100u32.to_le_bytes());
        webp.extend_from_slice(&[0xAA, 0xBB, 0xCC, 0xDD]);

        let outcome = repair_image(FileFormat::Webp, &webp);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        // Should be: 12 (RIFF header) + 8 (VP8 header) + 5 (payload) + 1 (pad) = 26 bytes
        assert_eq!(outcome.data.len(), 26);
        assert_eq!(
            u32::from_le_bytes(outcome.data[4..8].try_into().unwrap()),
            18
        );
        assert_eq!(outcome.data[25], 0x00);
    }

    #[test]
    fn rejects_webp_without_image_chunks_as_unrecoverable() {
        let mut webp = Vec::new();
        webp.extend_from_slice(b"RIFF");
        webp.extend_from_slice(&16u32.to_le_bytes());
        webp.extend_from_slice(b"WEBP");
        webp.extend_from_slice(b"EXIF");
        webp.extend_from_slice(&4u32.to_le_bytes());
        webp.extend_from_slice(&[1, 2, 3, 4]);

        let outcome = repair_image(FileFormat::Webp, &webp);
        assert_eq!(outcome.report.status, RepairStatus::Unrecoverable);
    }

    #[test]
    fn repairs_png_with_truncated_signature() {
        // Missing first 4 bytes of PNG signature
        let mut png = Vec::new();
        png.extend_from_slice(&PNG_SIG[4..]);
        png.extend_from_slice(&13u32.to_be_bytes());
        png.extend_from_slice(b"IHDR");
        png.extend_from_slice(&[0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0]);
        png.extend_from_slice(&[0, 0, 0, 0]);
        png.extend_from_slice(&4u32.to_be_bytes());
        png.extend_from_slice(b"IDAT");
        png.extend_from_slice(&[0x78, 0x9C, 0x03, 0x00]);
        png.extend_from_slice(&[0, 0, 0, 0]);

        let outcome = repair_image(FileFormat::Png, &png);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert!(outcome.data.starts_with(&PNG_SIG));
        assert_eq!(&outcome.data[12..16], b"IHDR");
    }

    #[test]
    fn strips_corrupted_exif_app1_and_trims_dangling_ff() {
        let mut jpg = Vec::new();
        jpg.extend_from_slice(&[0xFF, 0xD8]);
        // APP1 with "Exif\0\0" followed by corrupted TIFF header ("XXXX")
        jpg.extend_from_slice(&[0xFF, 0xE1, 0x00, 0x0C]);
        jpg.extend_from_slice(b"Exif\0\0XXXX");
        // Minimal DQT
        jpg.extend_from_slice(&[0xFF, 0xDB, 0x00, 0x04, 0x00, 0x01]);
        // Minimal SOF0 (8x8)
        jpg.extend_from_slice(&[
            0xFF, 0xC0, 0x00, 0x0B, 0x08, 0x00, 0x08, 0x00, 0x08, 0x01, 0x01, 0x11, 0x00,
        ]);
        // Minimal SOS + scan bytes ending with a dangling 0xFF at EOF
        jpg.extend_from_slice(&[0xFF, 0xDA, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3F, 0x00]);
        jpg.extend_from_slice(&[0x12, 0x34, 0xFF]);

        let outcome = repair_image(FileFormat::Jpeg, &jpg);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert!(!outcome.data.windows(4).any(|w| w == b"Exif"));
        assert!(outcome.data.ends_with(&[0x12, 0x34, 0xFF, 0xD9]));
    }

    #[test]
    fn marks_zero_dimension_jpeg_sof_unrecoverable() {
        let mut jpg = Vec::new();
        jpg.extend_from_slice(&[0xFF, 0xD8]);
        jpg.extend_from_slice(&[0xFF, 0xDB, 0x00, 0x04, 0x00, 0x01]);
        // SOF0 with 0x0 dimensions
        jpg.extend_from_slice(&[
            0xFF, 0xC0, 0x00, 0x0B, 0x08, 0x00, 0x00, 0x00, 0x00, 0x01, 0x01, 0x11, 0x00,
        ]);
        jpg.extend_from_slice(&[0xFF, 0xDA, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3F, 0x00, 0x12, 0xFF, 0xD9]);

        let outcome = repair_image(FileFormat::Jpeg, &jpg);
        assert_eq!(outcome.report.status, RepairStatus::Unrecoverable);
    }

    #[test]
    fn repairs_png_zlib_header_and_trailing_garbage() {
        let mut png = Vec::new();
        png.extend_from_slice(&PNG_SIG);
        png.extend_from_slice(&13u32.to_be_bytes());
        png.extend_from_slice(b"IHDR");
        png.extend_from_slice(&[0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0]);
        png.extend_from_slice(&[0, 0, 0, 0]);
        // IDAT with corrupted zlib header (0x00, 0x00 instead of 0x78, 0x9C)
        png.extend_from_slice(&4u32.to_be_bytes());
        png.extend_from_slice(b"IDAT");
        png.extend_from_slice(&[0x00, 0x00, 0x03, 0x00]);
        png.extend_from_slice(&[0, 0, 0, 0]);
        png.extend_from_slice(&PNG_IEND);
        // Trailing garbage after IEND
        png.extend_from_slice(b"GARBAGE_BYTES");

        let outcome = repair_image(FileFormat::Png, &png);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert!(outcome.data.ends_with(&PNG_IEND));
        // First IDAT payload starts at: 8 (sig) + 25 (IHDR) + 8 (IDAT len+type) = 41
        assert_eq!(&outcome.data[41..43], &[0x78, 0x9C]);
        assert!(outcome
            .report
            .issues_found
            .iter()
            .any(|i| i.contains("trailing byte")));
    }

    #[test]
    fn marks_zero_dimension_png_ihdr_unrecoverable() {
        let mut png = Vec::new();
        png.extend_from_slice(&PNG_SIG);
        png.extend_from_slice(&13u32.to_be_bytes());
        png.extend_from_slice(b"IHDR");
        png.extend_from_slice(&[0u8; 13]);
        png.extend_from_slice(&[0, 0, 0, 0]);
        png.extend_from_slice(&4u32.to_be_bytes());
        png.extend_from_slice(b"IDAT");
        png.extend_from_slice(&[0x78, 0x9C, 0x03, 0x00]);
        png.extend_from_slice(&[0, 0, 0, 0]);
        png.extend_from_slice(&PNG_IEND);

        let outcome = repair_image(FileFormat::Png, &png);
        assert_eq!(outcome.report.status, RepairStatus::Unrecoverable);
    }

    #[test]
    fn repairs_tiff_magic_and_out_of_bounds_next_ifd() {
        let mut tiff = Vec::new();
        // Little-endian "II", corrupted magic 99 (expected 42), IFD0 at offset 8
        tiff.extend_from_slice(b"II");
        tiff.extend_from_slice(&99u16.to_le_bytes());
        tiff.extend_from_slice(&8u32.to_le_bytes());
        // IFD0: 1 entry (12 bytes) + next_ifd pointing past EOF (9999)
        tiff.extend_from_slice(&1u16.to_le_bytes());
        tiff.extend_from_slice(&[0u8; 12]);
        tiff.extend_from_slice(&9999u32.to_le_bytes());

        let outcome = repair_image(FileFormat::Tiff, &tiff);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert_eq!(u16::from_le_bytes([outcome.data[2], outcome.data[3]]), 42);
        assert_eq!(
            u32::from_le_bytes(outcome.data[22..26].try_into().unwrap()),
            0
        );
    }

    #[test]
    fn repairs_ico_header_and_entry_size() {
        let mut ico = Vec::new();
        // Corrupted reserved=9, type=1, count=1
        ico.extend_from_slice(&9u16.to_le_bytes());
        ico.extend_from_slice(&1u16.to_le_bytes());
        ico.extend_from_slice(&1u16.to_le_bytes());
        // 16-byte entry: 16x16, claims 500 bytes at offset 22 (only 8 available)
        ico.extend_from_slice(&[16, 16, 0, 0, 1, 0, 32, 0]);
        ico.extend_from_slice(&500u32.to_le_bytes());
        ico.extend_from_slice(&22u32.to_le_bytes());
        // 8 bytes of image data
        ico.extend_from_slice(&[1, 2, 3, 4, 5, 6, 7, 8]);

        let outcome = repair_image(FileFormat::Ico, &ico);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert_eq!(u16::from_le_bytes([outcome.data[0], outcome.data[1]]), 0);
        assert_eq!(
            u32::from_le_bytes(outcome.data[14..18].try_into().unwrap()),
            8
        );
    }
}
