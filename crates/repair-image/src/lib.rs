use repair_core::{FileFormat, RepairOutcome, RepairReport, RepairStatus};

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

/// Repair a JPEG, PNG, or WebP byte buffer.
pub fn repair_image(format: FileFormat, bytes: &[u8]) -> RepairOutcome {
    match format {
        FileFormat::Jpeg => repair_jpeg(bytes),
        FileFormat::Png => repair_png(bytes),
        FileFormat::Webp => repair_webp(bytes),
        _ => RepairOutcome {
            report: RepairReport {
                detected_format: format,
                status: RepairStatus::Unrecoverable,
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: vec!["Not a supported image format".to_string()],
                actions_taken: Vec::new(),
                recovered_percentage: 0.0,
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

        if marker == 0xDA {
            has_sos = true;
            if !has_dht {
                issues.push("Missing JPEG Huffman tables (DHT)".to_string());
                actions.push("Injected standard baseline JPEG Huffman tables".to_string());
                out.extend_from_slice(STANDARD_JPEG_DHT);
            }
            // Copy SOS header and remaining entropy-coded scan stream
            out.extend_from_slice(&bytes[pos..]);
            if bytes.ends_with(&[0xFF, 0xD9]) {
                has_eoi = true;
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

    let status = if issues.is_empty() {
        actions.push("Verified JPEG markers, tables, and EOI".to_string());
        RepairStatus::Healthy
    } else if has_sos {
        RepairStatus::Repaired
    } else {
        RepairStatus::PartiallyRepaired
    };

    let recovered = if bytes.is_empty() {
        0.0
    } else {
        ((out.len().min(bytes.len()) as f32) / (bytes.len() as f32) * 100.0).min(100.0)
    };

    RepairOutcome {
        report: RepairReport {
            detected_format: FileFormat::Jpeg,
            status,
            original_size: bytes.len(),
            repaired_size: out.len(),
            issues_found: issues,
            actions_taken: actions,
            recovered_percentage: recovered,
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

        let chunk_data = &bytes[data_start..data_start + actual_len];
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

    let status = if issues.is_empty() {
        actions.push("Verified PNG signature, chunk CRCs, and IEND".to_string());
        RepairStatus::Healthy
    } else {
        RepairStatus::Repaired
    };

    RepairOutcome {
        report: RepairReport {
            detected_format: FileFormat::Png,
            status,
            original_size: bytes.len(),
            repaired_size: out.len(),
            issues_found: issues,
            actions_taken: actions,
            recovered_percentage: 100.0,
        },
        data: out,
    }
}

fn repair_webp(bytes: &[u8]) -> RepairOutcome {
    if bytes.len() < 12 {
        return RepairOutcome {
            report: RepairReport {
                detected_format: FileFormat::Webp,
                status: RepairStatus::Unrecoverable,
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: vec!["WebP file is too small (< 12 bytes)".to_string()],
                actions_taken: Vec::new(),
                recovered_percentage: 0.0,
            },
            data: bytes.to_vec(),
        };
    }

    let mut issues = Vec::new();
    let mut actions = Vec::new();
    let mut out = bytes.to_vec();

    if &out[0..4] != b"RIFF" {
        out[0..4].copy_from_slice(b"RIFF");
        issues.push("Corrupted RIFF header in WebP".to_string());
        actions.push("Restored RIFF signature".to_string());
    }
    if &out[8..12] != b"WEBP" {
        out[8..12].copy_from_slice(b"WEBP");
        issues.push("Corrupted WEBP FourCC marker".to_string());
        actions.push("Restored WEBP FourCC marker".to_string());
    }
    let expected_size = (out.len() - 8) as u32;
    let current_size = u32::from_le_bytes([out[4], out[5], out[6], out[7]]);
    if current_size != expected_size {
        out[4..8].copy_from_slice(&expected_size.to_le_bytes());
        issues.push("Mismatched RIFF payload size in WebP header".to_string());
        actions.push("Recalculated RIFF payload size".to_string());
    }

    let status = if issues.is_empty() {
        actions.push("Verified WebP RIFF container header".to_string());
        RepairStatus::Healthy
    } else {
        RepairStatus::Repaired
    };

    RepairOutcome {
        report: RepairReport {
            detected_format: FileFormat::Webp,
            status,
            original_size: bytes.len(),
            repaired_size: out.len(),
            issues_found: issues,
            actions_taken: actions,
            recovered_percentage: 100.0,
        },
        data: out,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn repairs_jpeg_missing_soi_dht_and_eoi() {
        // Minimal SOF0 + SOS without SOI, DHT, or EOI
        let broken = vec![
            0xFF, 0xC0, 0x00, 0x0B, 0x08, 0x00, 0x01, 0x00, 0x01, 0x01, 0x01, 0x11, 0x00, 0xFF,
            0xDA, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3F, 0x00, 0xAA, 0xBB,
        ];
        let outcome = repair_image(FileFormat::Jpeg, &broken);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert!(outcome.data.starts_with(&[0xFF, 0xD8]));
        assert!(outcome.data.ends_with(&[0xFF, 0xD9]));
        assert!(outcome.data.windows(2).any(|w| w == [0xFF, 0xC4]));
    }

    #[test]
    fn repairs_png_bad_crc_and_missing_iend() {
        let mut png = Vec::new();
        png.extend_from_slice(&PNG_SIG);
        // IHDR chunk (13 bytes) with intentionally zeroed CRC
        png.extend_from_slice(&13u32.to_be_bytes());
        png.extend_from_slice(b"IHDR");
        png.extend_from_slice(&[0u8; 13]);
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
    fn repairs_png_with_truncated_signature() {
        // Missing first 4 bytes of PNG signature
        let mut png = Vec::new();
        png.extend_from_slice(&PNG_SIG[4..]);
        png.extend_from_slice(&13u32.to_be_bytes());
        png.extend_from_slice(b"IHDR");
        png.extend_from_slice(&[0u8; 13]);
        png.extend_from_slice(&[0, 0, 0, 0]);

        let outcome = repair_image(FileFormat::Png, &png);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert!(outcome.data.starts_with(&PNG_SIG));
        assert_eq!(&outcome.data[12..16], b"IHDR");
    }
}
