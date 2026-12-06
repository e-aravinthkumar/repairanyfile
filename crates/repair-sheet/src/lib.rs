use repair_core::{FileFormat, RepairOutcome, RepairReport, RepairStatus};

const LOCAL_FILE_SIG: [u8; 4] = [0x50, 0x4B, 0x03, 0x04];
const CENTRAL_DIR_SIG: [u8; 4] = [0x50, 0x4B, 0x01, 0x02];
const EOCD_SIG: [u8; 4] = [0x50, 0x4B, 0x05, 0x06];

/// Repair an XLSX/ZIP container or CSV/TSV spreadsheet.
pub fn repair_sheet(format: FileFormat, bytes: &[u8]) -> RepairOutcome {
    match format {
        FileFormat::Xlsx | FileFormat::Zip => repair_zip_container(format, bytes),
        FileFormat::Csv => repair_csv(bytes),
        _ => RepairOutcome {
            report: RepairReport {
                detected_format: format,
                status: RepairStatus::Unrecoverable,
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: vec!["Not a supported spreadsheet or archive format".to_string()],
                actions_taken: Vec::new(),
                recovered_percentage: 0.0,
            },
            data: bytes.to_vec(),
        },
    }
}

struct ZipEntryMeta {
    local_offset: u32,
    version_needed: [u8; 2],
    flags: [u8; 2],
    method: [u8; 2],
    mod_time: [u8; 2],
    mod_date: [u8; 2],
    crc32: [u8; 4],
    comp_size: u32,
    uncomp_size: [u8; 4],
    filename: Vec<u8>,
    extra: Vec<u8>,
}

fn has_valid_eocd(bytes: &[u8]) -> bool {
    let Some(eocd_pos) = bytes.windows(4).rposition(|w| w == EOCD_SIG) else {
        return false;
    };
    if eocd_pos + 22 > bytes.len() {
        return false;
    }
    let total_entries = u16::from_le_bytes([bytes[eocd_pos + 10], bytes[eocd_pos + 11]]);
    let cd_size = u32::from_le_bytes([
        bytes[eocd_pos + 12],
        bytes[eocd_pos + 13],
        bytes[eocd_pos + 14],
        bytes[eocd_pos + 15],
    ]) as usize;
    let cd_offset = u32::from_le_bytes([
        bytes[eocd_pos + 16],
        bytes[eocd_pos + 17],
        bytes[eocd_pos + 18],
        bytes[eocd_pos + 19],
    ]) as usize;

    if cd_offset.saturating_add(cd_size) > eocd_pos {
        return false;
    }
    if total_entries > 0 {
        return bytes.get(cd_offset..cd_offset + 4) == Some(&CENTRAL_DIR_SIG);
    }
    true
}

/// Carves Local File Headers (`PK\x03\x04`) and rebuilds the ZIP Central Directory & EOCD
/// when missing or truncated (common in corrupted `.xlsx`, `.docx`, `.zip` files).
fn repair_zip_container(format: FileFormat, bytes: &[u8]) -> RepairOutcome {
    if bytes.starts_with(&LOCAL_FILE_SIG) && has_valid_eocd(bytes) {
        return RepairOutcome {
            report: RepairReport {
                detected_format: format,
                status: RepairStatus::Healthy,
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: Vec::new(),
                actions_taken: vec!["Verified ZIP/OOXML local headers and Central Directory".to_string()],
                recovered_percentage: 100.0,
            },
            data: bytes.to_vec(),
        };
    }

    let mut issues = Vec::new();
    let mut actions = Vec::new();
    let mut out = Vec::with_capacity(bytes.len() + 512);
    let mut entries = Vec::new();
    let mut pos = 0usize;

    while pos + 30 <= bytes.len() {
        let Some(rel) = bytes[pos..].windows(4).position(|w| w == LOCAL_FILE_SIG) else {
            break;
        };
        pos += rel;
        if pos + 30 > bytes.len() {
            break;
        }

        let name_len = u16::from_le_bytes([bytes[pos + 26], bytes[pos + 27]]) as usize;
        let extra_len = u16::from_le_bytes([bytes[pos + 28], bytes[pos + 29]]) as usize;
        let header_end = pos + 30 + name_len + extra_len;
        if header_end > bytes.len() {
            break;
        }

        let mut comp_size = u32::from_le_bytes([
            bytes[pos + 18],
            bytes[pos + 19],
            bytes[pos + 20],
            bytes[pos + 21],
        ]);
        let mut payload_end = header_end.saturating_add(comp_size as usize);
        if comp_size == 0 || payload_end > bytes.len() {
            // Find next PK header if compressed size is missing (data descriptor) or truncated
            let next_pk = bytes[header_end..]
                .windows(4)
                .position(|w| w == LOCAL_FILE_SIG || w == CENTRAL_DIR_SIG);
            payload_end = match next_pk {
                Some(offset) => header_end + offset,
                None => bytes.len(),
            };
            comp_size = (payload_end - header_end) as u32;
        }

        let local_offset = out.len() as u32;
        out.extend_from_slice(&bytes[pos..payload_end]);

        entries.push(ZipEntryMeta {
            local_offset,
            version_needed: [bytes[pos + 4], bytes[pos + 5]],
            flags: [bytes[pos + 6], bytes[pos + 7]],
            method: [bytes[pos + 8], bytes[pos + 9]],
            mod_time: [bytes[pos + 10], bytes[pos + 11]],
            mod_date: [bytes[pos + 12], bytes[pos + 13]],
            crc32: [
                bytes[pos + 14],
                bytes[pos + 15],
                bytes[pos + 16],
                bytes[pos + 17],
            ],
            comp_size,
            uncomp_size: [
                bytes[pos + 22],
                bytes[pos + 23],
                bytes[pos + 24],
                bytes[pos + 25],
            ],
            filename: bytes[pos + 30..pos + 30 + name_len].to_vec(),
            extra: bytes[pos + 30 + name_len..header_end].to_vec(),
        });

        pos = payload_end;
    }

    if entries.is_empty() {
        return RepairOutcome {
            report: RepairReport {
                detected_format: format,
                status: RepairStatus::Unrecoverable,
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: vec!["No valid ZIP/OOXML local file headers found".to_string()],
                actions_taken: Vec::new(),
                recovered_percentage: 0.0,
            },
            data: bytes.to_vec(),
        };
    }

    issues.push("Missing or corrupted ZIP/OOXML End-of-Central-Directory".to_string());
    actions.push(format!(
        "Carved {} ZIP/OOXML entries and rebuilt Central Directory",
        entries.len()
    ));

    let cd_offset = out.len() as u32;
    for entry in &entries {
        out.extend_from_slice(&CENTRAL_DIR_SIG);
        out.extend_from_slice(&[20, 0]); // version made by
        out.extend_from_slice(&entry.version_needed);
        out.extend_from_slice(&entry.flags);
        out.extend_from_slice(&entry.method);
        out.extend_from_slice(&entry.mod_time);
        out.extend_from_slice(&entry.mod_date);
        out.extend_from_slice(&entry.crc32);
        out.extend_from_slice(&entry.comp_size.to_le_bytes());
        out.extend_from_slice(&entry.uncomp_size);
        out.extend_from_slice(&(entry.filename.len() as u16).to_le_bytes());
        out.extend_from_slice(&(entry.extra.len() as u16).to_le_bytes());
        out.extend_from_slice(&[0, 0]); // comment len
        out.extend_from_slice(&[0, 0]); // disk number start
        out.extend_from_slice(&[0, 0]); // internal attrs
        out.extend_from_slice(&[0, 0, 0, 0]); // external attrs
        out.extend_from_slice(&entry.local_offset.to_le_bytes());
        out.extend_from_slice(&entry.filename);
        out.extend_from_slice(&entry.extra);
    }
    let cd_size = (out.len() as u32) - cd_offset;
    let count = entries.len() as u16;

    // Write End of Central Directory (22 bytes)
    out.extend_from_slice(&EOCD_SIG);
    out.extend_from_slice(&[0, 0, 0, 0]); // disk numbers
    out.extend_from_slice(&count.to_le_bytes());
    out.extend_from_slice(&count.to_le_bytes());
    out.extend_from_slice(&cd_size.to_le_bytes());
    out.extend_from_slice(&cd_offset.to_le_bytes());
    out.extend_from_slice(&[0, 0]); // comment len

    RepairOutcome {
        report: RepairReport {
            detected_format: format,
            status: RepairStatus::Repaired,
            original_size: bytes.len(),
            repaired_size: out.len(),
            issues_found: issues,
            actions_taken: actions,
            recovered_percentage: 100.0,
        },
        data: out,
    }
}

fn repair_csv(bytes: &[u8]) -> RepairOutcome {
    let mut issues = Vec::new();
    let mut actions = Vec::new();

    let decoded = String::from_utf8_lossy(bytes);
    if matches!(decoded, std::borrow::Cow::Owned(_)) {
        issues.push("Invalid UTF-8 byte sequences found in CSV".to_string());
        actions.push("Sanitized invalid UTF-8 sequences".to_string());
    }

    let mut text = decoded.into_owned();
    if text.contains('\0') {
        text = text.replace('\0', "");
        issues.push("NUL (0x00) bytes found in CSV".to_string());
        actions.push("Removed NUL bytes".to_string());
    }

    // Only attempt per-line quote closing when the file has an odd total quote count,
    // so valid RFC 4180 multi-line quoted fields remain untouched.
    let total_quotes = text.bytes().filter(|&b| b == b'"').count();
    let out_bytes = if total_quotes % 2 == 1 {
        let mut fixed_lines = Vec::new();
        let mut closed_quotes = 0usize;
        for raw_line in text.lines() {
            let quote_count = raw_line.bytes().filter(|&b| b == b'"').count();
            if quote_count % 2 == 1 {
                closed_quotes += 1;
                fixed_lines.push(format!("{raw_line}\""));
            } else {
                fixed_lines.push(raw_line.to_string());
            }
        }
        if closed_quotes > 0 {
            issues.push(format!("{closed_quotes} line(s) had unclosed quotes"));
            actions.push(format!("Auto-closed {closed_quotes} unclosed quote(s)"));
        }
        fixed_lines.join("\n").into_bytes()
    } else {
        text.into_bytes()
    };
    let status = if issues.is_empty() {
        actions.push("Verified CSV UTF-8 encoding and quote balance".to_string());
        RepairStatus::Healthy
    } else {
        RepairStatus::Repaired
    };

    RepairOutcome {
        report: RepairReport {
            detected_format: FileFormat::Csv,
            status,
            original_size: bytes.len(),
            repaired_size: out_bytes.len(),
            issues_found: issues,
            actions_taken: actions,
            recovered_percentage: 100.0,
        },
        data: out_bytes,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rebuilds_missing_zip_central_directory_for_xlsx() {
        let mut fake_xlsx = Vec::new();
        // Minimal Local File Header for "xl/workbook.xml" with 4 bytes payload
        fake_xlsx.extend_from_slice(&LOCAL_FILE_SIG);
        fake_xlsx.extend_from_slice(&[20, 0, 0, 0, 0, 0, 0, 0, 0, 0]); // version..date
        fake_xlsx.extend_from_slice(&[0, 0, 0, 0]); // crc
        fake_xlsx.extend_from_slice(&4u32.to_le_bytes()); // comp size
        fake_xlsx.extend_from_slice(&4u32.to_le_bytes()); // uncomp size
        fake_xlsx.extend_from_slice(&15u16.to_le_bytes()); // name len
        fake_xlsx.extend_from_slice(&0u16.to_le_bytes()); // extra len
        fake_xlsx.extend_from_slice(b"xl/workbook.xml");
        fake_xlsx.extend_from_slice(b"<wb>");

        let outcome = repair_sheet(FileFormat::Xlsx, &fake_xlsx);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert!(outcome.data.windows(4).any(|w| w == CENTRAL_DIR_SIG));
        assert!(outcome.data.windows(4).any(|w| w == EOCD_SIG));
    }

    #[test]
    fn repairs_csv_unclosed_quote_and_nul() {
        let broken = b"name,amount\n\"Alice,100\0\nBob,200";
        let outcome = repair_sheet(FileFormat::Csv, broken);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        let text = String::from_utf8(outcome.data).unwrap();
        assert_eq!(text, "name,amount\n\"Alice,100\"\nBob,200");
    }

    #[test]
    fn preserves_valid_multiline_quoted_csv() {
        let valid = b"name,note\n\"Alice\",\"line 1\nline 2\"\nBob,ok\n";
        let outcome = repair_sheet(FileFormat::Csv, valid);
        assert_eq!(outcome.report.status, RepairStatus::Healthy);
        assert_eq!(outcome.data, valid);
    }
}
