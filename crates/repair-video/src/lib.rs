use repair_core::{
    FileFormat, RepairOutcome, RepairReport, RepairStatus, VerificationStatus,
};

/// Repair an MP4 or MOV (ISO Base Media File Format) container.
pub fn repair_video(format: FileFormat, bytes: &[u8]) -> RepairOutcome {
    if !matches!(format, FileFormat::Mp4 | FileFormat::Mov) {
        return RepairOutcome {
            report: RepairReport {
                detected_format: format,
                status: RepairStatus::Unrecoverable,
                verification_status: VerificationStatus::Unreadable,
                plain_summary: "This file is not a supported video format.".to_string(),
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: vec!["Not a supported video format".to_string()],
                actions_taken: Vec::new(),
                notes: vec!["Supported video formats: MP4, MOV.".to_string()],
                recovered_percentage: None,
            },
            data: bytes.to_vec(),
        };
    }

    if bytes.len() < 12 {
        return RepairOutcome {
            report: RepairReport {
                detected_format: format,
                status: RepairStatus::Unrecoverable,
                verification_status: VerificationStatus::Unreadable,
                plain_summary: "Video file is too small to contain a valid MP4/MOV header.".to_string(),
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: vec!["Video file is too small (< 12 bytes)".to_string()],
                actions_taken: Vec::new(),
                notes: vec!["A valid MP4/MOV requires an `ftyp` atom header.".to_string()],
                recovered_percentage: None,
            },
            data: bytes.to_vec(),
        };
    }

    let mut issues = Vec::new();
    let mut actions = Vec::new();
    let mut notes = Vec::new();
    let mut out = bytes.to_vec();

    let mut pos = 0usize;
    let mut has_ftyp = false;
    let mut has_moov = false;
    let mut has_mdat = false;

    while pos + 8 <= out.len() {
        let size32 = u32::from_be_bytes([out[pos], out[pos + 1], out[pos + 2], out[pos + 3]]) as usize;
        let atom_type = [out[pos + 4], out[pos + 5], out[pos + 6], out[pos + 7]];

        if &atom_type == b"ftyp" {
            has_ftyp = true;
        } else if &atom_type == b"moov" {
            has_moov = true;
        } else if &atom_type == b"mdat" {
            has_mdat = true;
            let remaining = out.len() - pos;
            if size32 == 0 || pos + size32 > out.len() {
                let fixed_size = remaining as u32;
                out[pos..pos + 4].copy_from_slice(&fixed_size.to_be_bytes());
                issues.push(format!(
                    "Truncated or zeroed `mdat` media atom size (header={size32}, actual={remaining})"
                ));
                actions.push("Updated `mdat` atom size to match available media payload".to_string());
                break;
            }
        }

        if size32 == 0 {
            break;
        }
        let step = if size32 == 1 && pos + 16 <= out.len() {
            u64::from_be_bytes([
                out[pos + 8],
                out[pos + 9],
                out[pos + 10],
                out[pos + 11],
                out[pos + 12],
                out[pos + 13],
                out[pos + 14],
                out[pos + 15],
            ]) as usize
        } else {
            size32
        };
        if step < 8 || pos.saturating_add(step) > out.len() {
            break;
        }
        pos += step;
    }

    if !has_ftyp {
        issues.push("Missing `ftyp` file-type atom".to_string());
    }
    if !has_moov {
        issues.push("Missing `moov` index atom (common on interrupted recordings)".to_string());
        notes.push("Without a `moov` atom, players do not know video dimensions, codec parameters, or frame timestamps.".to_string());
    }

    let status = if !has_ftyp && !has_mdat {
        RepairStatus::Unrecoverable
    } else if !has_moov {
        RepairStatus::PartiallyRepaired
    } else if issues.is_empty() {
        actions.push("Verified MP4/MOV `ftyp`, `mdat`, and `moov` atoms".to_string());
        notes.push("Video container atoms are intact.".to_string());
        RepairStatus::Healthy
    } else {
        RepairStatus::Repaired
    };

    let (verification_status, plain_summary, recovered_percentage) = match status {
        RepairStatus::Unrecoverable => (
            VerificationStatus::Unreadable,
            "No valid MP4/MOV container atoms were found.".to_string(),
            None,
        ),
        RepairStatus::PartiallyRepaired => (
            VerificationStatus::ContainerOnly,
            "Repaired media atom sizes, but the `moov` index atom is missing.".to_string(),
            None,
        ),
        RepairStatus::Healthy => (
            VerificationStatus::ContainerOnly,
            "MP4/MOV container atoms are already valid.".to_string(),
            Some(100.0),
        ),
        RepairStatus::Repaired => (
            VerificationStatus::ContainerOnly,
            "Repaired MP4/MOV container atom sizes.".to_string(),
            Some(100.0),
        ),
    };

    RepairOutcome {
        report: RepairReport {
            detected_format: format,
            status,
            verification_status,
            plain_summary,
            original_size: bytes.len(),
            repaired_size: out.len(),
            issues_found: issues,
            actions_taken: actions,
            notes,
            recovered_percentage,
        },
        data: out,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn repairs_mp4_zeroed_mdat_size_with_moov() {
        let mut mp4 = Vec::new();
        // ftyp (16 bytes)
        mp4.extend_from_slice(&16u32.to_be_bytes());
        mp4.extend_from_slice(b"ftypisom");
        mp4.extend_from_slice(&[0u8; 4]);
        // moov (8 bytes)
        mp4.extend_from_slice(&8u32.to_be_bytes());
        mp4.extend_from_slice(b"moov");
        // mdat with zeroed size (12 bytes total)
        mp4.extend_from_slice(&0u32.to_be_bytes());
        mp4.extend_from_slice(b"mdat");
        mp4.extend_from_slice(&[1, 2, 3, 4]);

        let outcome = repair_video(FileFormat::Mp4, &mp4);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        let fixed_mdat = u32::from_be_bytes(outcome.data[24..28].try_into().unwrap());
        assert_eq!(fixed_mdat, 12);
    }
}
