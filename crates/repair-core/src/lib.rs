use serde::{Deserialize, Serialize};
use thiserror::Error;

/// Detected file format based on magic bytes or container inspection.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum FileFormat {
    Jpeg,
    Png,
    Webp,
    Gif,
    Bmp,
    Tiff,
    Ico,
    Wav,
    Mp3,
    Mp4,
    Mov,
    Xlsx,
    Docx,
    Pptx,
    Pdf,
    Csv,
    Json,
    Xml,
    Svg,
    Zip,
    Sqlite,
    Unknown,
}

/// Outcome of a repair attempt.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum RepairStatus {
    Healthy,
    Repaired,
    PartiallyRepaired,
    Unrecoverable,
}

/// Whether the output has been verified as decodable or only structurally checked.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum VerificationStatus {
    VerifiedDecodable,
    ContainerOnly,
    Unreadable,
}

/// Structured report returned to the UI after diagnosis/repair.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RepairReport {
    pub detected_format: FileFormat,
    pub status: RepairStatus,
    pub verification_status: VerificationStatus,
    pub plain_summary: String,
    pub original_size: usize,
    pub repaired_size: usize,
    pub issues_found: Vec<String>,
    pub actions_taken: Vec<String>,
    #[serde(default)]
    pub notes: Vec<String>,
    pub recovered_percentage: Option<f32>,
}

/// Output of a repair operation.
#[derive(Debug, Clone)]
pub struct RepairOutcome {
    pub report: RepairReport,
    pub data: Vec<u8>,
}

#[derive(Debug, Error)]
pub enum RepairError {
    #[error("unsupported or unrecognized file format")]
    UnsupportedFormat,
    #[error("file is empty")]
    EmptyFile,
    #[error("repair failed: {0}")]
    Failed(String),
}

fn has_valid_mp3_frame_header(bytes: &[u8]) -> bool {
    if bytes.len() < 4 || bytes[0] != 0xFF || (bytes[1] & 0xE0) != 0xE0 {
        return false;
    }
    let version = (bytes[1] >> 3) & 0x03;
    let layer = (bytes[1] >> 1) & 0x03;
    let bitrate_idx = (bytes[2] >> 4) & 0x0F;
    let sample_idx = (bytes[2] >> 2) & 0x03;
    version != 0x01 && layer != 0x00 && bitrate_idx != 0x0F && sample_idx != 0x03
}

/// Detect format from leading magic bytes (with optional filename hint).
pub fn detect_format(bytes: &[u8], filename_hint: Option<&str>) -> FileFormat {
    if bytes.starts_with(&[0xFF, 0xD8, 0xFF])
        || (bytes.len() >= 8
            && ((bytes.starts_with(&[0xFF, 0xE0]) && &bytes[4..8] == b"JFIF")
                || (bytes.starts_with(&[0xFF, 0xE1]) && &bytes[4..8] == b"Exif")))
    {
        return FileFormat::Jpeg;
    }
    if bytes.starts_with(&[0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]) {
        return FileFormat::Png;
    }
    if bytes.len() >= 12 && &bytes[0..4] == b"RIFF" && &bytes[8..12] == b"WEBP" {
        return FileFormat::Webp;
    }
    if bytes.len() >= 12 && &bytes[0..4] == b"RIFF" && &bytes[8..12] == b"WAVE" {
        return FileFormat::Wav;
    }
    if bytes.starts_with(b"GIF87a") || bytes.starts_with(b"GIF89a") {
        return FileFormat::Gif;
    }
    if bytes.starts_with(b"BM") && bytes.len() >= 14 {
        return FileFormat::Bmp;
    }
    if bytes.starts_with(b"II*\0") || bytes.starts_with(b"MM\0*") {
        return FileFormat::Tiff;
    }
    if bytes.starts_with(&[0x00, 0x00, 0x01, 0x00]) && bytes.len() >= 22 {
        return FileFormat::Ico;
    }
    if bytes.starts_with(b"%PDF-") {
        return FileFormat::Pdf;
    }
    if bytes.starts_with(b"SQLite format 3\0") {
        return FileFormat::Sqlite;
    }
    if bytes.len() >= 12 && &bytes[4..8] == b"ftyp" {
        if &bytes[8..12] == b"qt  "
            || filename_hint
                .map(|n| n.to_ascii_lowercase().ends_with(".mov"))
                .unwrap_or(false)
        {
            return FileFormat::Mov;
        }
        return FileFormat::Mp4;
    }
    let is_mp3_or_unknown_ext = filename_hint
        .map(|n| {
            let lower = n.to_ascii_lowercase();
            lower.ends_with(".mp3") || !lower.contains('.')
        })
        .unwrap_or(true);
    if bytes.starts_with(b"ID3") || (is_mp3_or_unknown_ext && has_valid_mp3_frame_header(bytes)) {
        return FileFormat::Mp3;
    }
    if bytes.starts_with(&[0x50, 0x4B, 0x03, 0x04]) {
        if let Some(name) = filename_hint {
            let lower = name.to_ascii_lowercase();
            if lower.ends_with(".xlsx") {
                return FileFormat::Xlsx;
            }
            if lower.ends_with(".docx") {
                return FileFormat::Docx;
            }
            if lower.ends_with(".pptx") {
                return FileFormat::Pptx;
            }
        }
        return FileFormat::Zip;
    }

    if let Some(name) = filename_hint {
        let lower = name.to_ascii_lowercase();
        if lower.ends_with(".jpg") || lower.ends_with(".jpeg") {
            return FileFormat::Jpeg;
        }
        if lower.ends_with(".png") {
            return FileFormat::Png;
        }
        if lower.ends_with(".webp") {
            return FileFormat::Webp;
        }
        if lower.ends_with(".gif") {
            return FileFormat::Gif;
        }
        if lower.ends_with(".bmp") {
            return FileFormat::Bmp;
        }
        if lower.ends_with(".tif") || lower.ends_with(".tiff") {
            return FileFormat::Tiff;
        }
        if lower.ends_with(".ico") {
            return FileFormat::Ico;
        }
        if lower.ends_with(".wav") {
            return FileFormat::Wav;
        }
        if lower.ends_with(".mp3") {
            return FileFormat::Mp3;
        }
        if lower.ends_with(".mp4") {
            return FileFormat::Mp4;
        }
        if lower.ends_with(".mov") {
            return FileFormat::Mov;
        }
        if lower.ends_with(".xlsx") {
            return FileFormat::Xlsx;
        }
        if lower.ends_with(".docx") {
            return FileFormat::Docx;
        }
        if lower.ends_with(".pptx") {
            return FileFormat::Pptx;
        }
        if lower.ends_with(".pdf") {
            return FileFormat::Pdf;
        }
        if lower.ends_with(".csv") || lower.ends_with(".tsv") {
            return FileFormat::Csv;
        }
        if lower.ends_with(".json") {
            return FileFormat::Json;
        }
        if lower.ends_with(".svg") {
            return FileFormat::Svg;
        }
        if lower.ends_with(".xml") {
            return FileFormat::Xml;
        }
        if lower.ends_with(".zip") {
            return FileFormat::Zip;
        }
        if lower.ends_with(".db") || lower.ends_with(".sqlite") || lower.ends_with(".sqlite3") {
            return FileFormat::Sqlite;
        }
    }

    // Content-based fallback for text formats without filename hints
    let trimmed = bytes
        .iter()
        .copied()
        .skip_while(|b| b.is_ascii_whitespace())
        .take(32)
        .collect::<Vec<u8>>();
    if trimmed.starts_with(b"<svg") {
        return FileFormat::Svg;
    }
    if trimmed.starts_with(b"<?xml") {
        return FileFormat::Xml;
    }
    if trimmed.starts_with(b"{") || trimmed.starts_with(b"[") {
        return FileFormat::Json;
    }

    FileFormat::Unknown
}

/// Phase 1 entry point for inspecting and repairing a byte buffer.
/// Format-specific repairers will plug in here during Phase 2.
pub fn inspect_and_repair(
    bytes: &[u8],
    filename_hint: Option<&str>,
) -> Result<RepairOutcome, RepairError> {
    if bytes.is_empty() {
        return Err(RepairError::EmptyFile);
    }

    let format = detect_format(bytes, filename_hint);
    let report = RepairReport {
        detected_format: format,
        status: RepairStatus::Healthy,
        verification_status: VerificationStatus::ContainerOnly,
        plain_summary: "Initial magic-byte and header inspection completed.".to_string(),
        original_size: bytes.len(),
        repaired_size: bytes.len(),
        issues_found: Vec::new(),
        actions_taken: vec!["Completed initial magic-byte & header inspection".to_string()],
        notes: Vec::new(),
        recovered_percentage: None,
    };

    Ok(RepairOutcome {
        report,
        data: bytes.to_vec(),
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn detects_jpeg_magic() {
        let data = [0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10];
        assert_eq!(detect_format(&data, None), FileFormat::Jpeg);
    }

    #[test]
    fn detects_png_magic() {
        let data = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00];
        assert_eq!(detect_format(&data, None), FileFormat::Png);
    }

    #[test]
    fn detects_wav_magic() {
        let data = b"RIFF\x24\x00\x00\x00WAVEfmt ";
        assert_eq!(detect_format(data, None), FileFormat::Wav);
    }

    #[test]
    fn rejects_empty_file() {
        let err = inspect_and_repair(&[], Some("broken.jpg")).unwrap_err();
        assert!(matches!(err, RepairError::EmptyFile));
    }

    #[test]
    fn falls_back_to_zip_extension_on_corrupted_magic() {
        let data = [0x00, 0x00, 0x00, 0x00];
        assert_eq!(detect_format(&data, Some("archive.zip")), FileFormat::Zip);
    }

    #[test]
    fn detects_jpeg_missing_soi_starting_with_app0_not_mp3() {
        let data = [0xFF, 0xE0, 0x00, 0x10, b'J', b'F', b'I', b'F', 0x00];
        assert_eq!(detect_format(&data, Some("sample_broken.jpg")), FileFormat::Jpeg);
        assert_eq!(detect_format(&data, Some("unknown_file.bin")), FileFormat::Jpeg);
    }
}
