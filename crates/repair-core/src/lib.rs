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
    Avi,
    M4a,
    Xlsx,
    Docx,
    Pptx,
    Epub,
    Pdf,
    Csv,
    Json,
    Xml,
    Svg,
    Heic,
    Psd,
    Dng,
    Ai,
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

/// Shared RIFF container helpers reused across `repair-audio` (WAV) and `repair-video` (AVI).
pub mod riff {
    #[inline]
    pub fn read_u32_le(bytes: &[u8], offset: usize) -> Option<u32> {
        let end = offset.checked_add(4)?;
        let slice = bytes.get(offset..end)?;
        Some(u32::from_le_bytes([slice[0], slice[1], slice[2], slice[3]]))
    }

    #[inline]
    pub fn write_u32_le(bytes: &mut [u8], offset: usize, value: u32) -> bool {
        let Some(end) = offset.checked_add(4) else {
            return false;
        };
        if let Some(slice) = bytes.get_mut(offset..end) {
            slice.copy_from_slice(&value.to_le_bytes());
            true
        } else {
            false
        }
    }

    /// Compute the next chunk offset respecting RIFF word-alignment padding (odd sizes pad 1 byte).
    #[inline]
    pub fn next_chunk_offset(data_start: usize, size: u32) -> Option<usize> {
        let padded = (size as usize).checked_add((size as usize) & 1)?;
        data_start.checked_add(padded)
    }

    /// Check whether a RIFF container's `RIFF` magic, form type (e.g. `b"WAVE"`, `b"AVI "`),
    /// and 32-bit payload size match `out.len() - 8`. Returns `(issues, actions)` descriptions.
    pub fn validate_and_fix_header(
        out: &mut [u8],
        form_type: &[u8; 4],
        label: &str,
    ) -> (Vec<String>, Vec<String>) {
        let mut issues = Vec::new();
        let mut actions = Vec::new();
        if out.len() < 12 {
            return (issues, actions);
        }
        if &out[0..4] != b"RIFF" {
            out[0..4].copy_from_slice(b"RIFF");
            issues.push(format!("Corrupted RIFF signature in {label} header"));
            actions.push("Restored RIFF signature".to_string());
        }
        if &out[8..12] != form_type {
            out[8..12].copy_from_slice(form_type);
            let name = String::from_utf8_lossy(form_type).trim().to_string();
            issues.push(format!("Corrupted {name} form type in {label} header"));
            actions.push(format!("Restored {name} form type"));
        }
        if let (Ok(expected_size), Some(current_size)) =
            (u32::try_from(out.len() - 8), read_u32_le(out, 4))
        {
            if current_size != expected_size {
                write_u32_le(out, 4, expected_size);
                issues.push(format!(
                    "RIFF chunk size mismatch (header={current_size}, actual={expected_size})"
                ));
                actions.push("Recalculated RIFF chunk size".to_string());
            }
        }
        (issues, actions)
    }
}

fn ftyp_has_brand(bytes: &[u8], brands: &[&[u8; 4]]) -> bool {
    if bytes.len() < 12 || &bytes[4..8] != b"ftyp" {
        return false;
    }
    let major = &bytes[8..12];
    if brands.iter().any(|b| b.as_slice() == major) {
        return true;
    }
    // Check compatible brands inside the ftyp box (bytes 16..ftyp_end).
    let box_size = u32::from_be_bytes([bytes[0], bytes[1], bytes[2], bytes[3]]) as usize;
    let end = box_size.clamp(12, bytes.len());
    let mut off = 16;
    while off + 4 <= end {
        let compat = &bytes[off..off + 4];
        if brands.iter().any(|b| b.as_slice() == compat) {
            return true;
        }
        off += 4;
    }
    false
}

fn is_epub_zip_header(bytes: &[u8]) -> bool {
    if bytes.len() < 58 || !bytes.starts_with(&[0x50, 0x4B, 0x03, 0x04]) {
        return false;
    }
    let name_len = u16::from_le_bytes([bytes[26], bytes[27]]) as usize;
    let extra_len = u16::from_le_bytes([bytes[28], bytes[29]]) as usize;
    let name_start = 30;
    let name_end = name_start + name_len;
    if name_len != 8 || bytes.len() < name_end {
        return false;
    }
    if &bytes[name_start..name_end] != b"mimetype" {
        return false;
    }
    let data_start = name_end + extra_len;
    let mime = b"application/epub+zip";
    bytes
        .get(data_start..data_start + mime.len())
        .map(|s| s == mime)
        .unwrap_or(false)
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
    if bytes.len() >= 12 && &bytes[0..4] == b"RIFF" && &bytes[8..12] == b"AVI " {
        return FileFormat::Avi;
    }
    if bytes.starts_with(b"GIF87a") || bytes.starts_with(b"GIF89a") {
        return FileFormat::Gif;
    }
    if bytes.starts_with(b"BM") && bytes.len() >= 14 && bytes[6..10] == [0, 0, 0, 0] {
        return FileFormat::Bmp;
    }
    if bytes.starts_with(b"8BPS") && bytes.len() >= 26 {
        return FileFormat::Psd;
    }
    if bytes.starts_with(b"II*\0") || bytes.starts_with(b"MM\0*") {
        if filename_hint
            .map(|n| n.to_ascii_lowercase().ends_with(".dng"))
            .unwrap_or(false)
        {
            return FileFormat::Dng;
        }
        return FileFormat::Tiff;
    }
    if bytes.starts_with(&[0x00, 0x00, 0x01, 0x00])
        && bytes.len() >= 22
        && u16::from_le_bytes([bytes[4], bytes[5]]) > 0
    {
        return FileFormat::Ico;
    }
    if bytes.starts_with(b"%PDF-") {
        if filename_hint
            .map(|n| n.to_ascii_lowercase().ends_with(".ai"))
            .unwrap_or(false)
        {
            return FileFormat::Ai;
        }
        return FileFormat::Pdf;
    }
    if bytes.starts_with(b"SQLite format 3\0") {
        return FileFormat::Sqlite;
    }
    if bytes.len() >= 16 && &bytes[4..8] == b"ftyp" {
        let ftyp_size = u32::from_be_bytes([bytes[0], bytes[1], bytes[2], bytes[3]]);
        if ftyp_size >= 16 && ftyp_size % 4 == 0 && (ftyp_size as usize) <= bytes.len().max(4096) {
            // Do not misroute AVIF/AVIS containers into the HEIC repairer via shared `mif1` brand.
            const AVIF_BRANDS: &[&[u8; 4]] = &[b"avif", b"avis"];
            if ftyp_has_brand(bytes, AVIF_BRANDS)
                || filename_hint
                    .map(|n| n.to_ascii_lowercase().ends_with(".avif"))
                    .unwrap_or(false)
            {
                return FileFormat::Unknown;
            }
            // Check HEIC/HEIF brands FIRST so HEIC is never routed to MP4 moov repair.
            const HEIC_BRANDS: &[&[u8; 4]] = &[b"heic", b"heix", b"hevc", b"hevx", b"mif1", b"msf1"];
            if ftyp_has_brand(bytes, HEIC_BRANDS) {
                return FileFormat::Heic;
            }
            const M4A_BRANDS: &[&[u8; 4]] = &[b"M4A ", b"M4B ", b"M4P "];
            if ftyp_has_brand(bytes, M4A_BRANDS)
                || filename_hint
                    .map(|n| {
                        let l = n.to_ascii_lowercase();
                        l.ends_with(".m4a") || l.ends_with(".m4b")
                    })
                    .unwrap_or(false)
            {
                return FileFormat::M4a;
            }
            if &bytes[8..12] == b"qt  "
                || filename_hint
                    .map(|n| n.to_ascii_lowercase().ends_with(".mov"))
                    .unwrap_or(false)
            {
                return FileFormat::Mov;
            }
            return FileFormat::Mp4;
        }
    }
    let is_mp3_or_unknown_ext = filename_hint
        .map(|n| {
            let lower = n.to_ascii_lowercase();
            lower.ends_with(".mp3") || !lower.contains('.')
        })
        .unwrap_or(true);
    if is_valid_id3v2_header(bytes).is_some()
        || (is_mp3_or_unknown_ext && has_valid_mp3_frame_header(bytes))
    {
        return FileFormat::Mp3;
    }
    if bytes.starts_with(&[0x50, 0x4B, 0x03, 0x04]) {
        if is_epub_zip_header(bytes) {
            return FileFormat::Epub;
        }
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
            if lower.ends_with(".epub") {
                return FileFormat::Epub;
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
        if lower.ends_with(".avi") {
            return FileFormat::Avi;
        }
        if lower.ends_with(".m4a") || lower.ends_with(".m4b") {
            return FileFormat::M4a;
        }
        if lower.ends_with(".heic") || lower.ends_with(".heif") {
            return FileFormat::Heic;
        }
        if lower.ends_with(".psd") || lower.ends_with(".psb") {
            return FileFormat::Psd;
        }
        if lower.ends_with(".dng") {
            return FileFormat::Dng;
        }
        if lower.ends_with(".ai") {
            return FileFormat::Ai;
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
        if lower.ends_with(".epub") {
            return FileFormat::Epub;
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
    let content = bytes.strip_prefix(&[0xEF, 0xBB, 0xBF]).unwrap_or(bytes);
    let trimmed = content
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
    if trimmed.starts_with(b"{") {
        return FileFormat::Json;
    }
    if trimmed.starts_with(b"[") {
        // Avoid misclassifying INI headers like `[section]\nkey=value` as JSON arrays.
        let next = trimmed[1..].iter().copied().find(|b| !b.is_ascii_whitespace());
        if matches!(next, Some(b'{' | b'[' | b'"' | b']' | b'-' | b'0'..=b'9')) {
            return FileFormat::Json;
        }
        let rest = &trimmed[1..];
        let rest_ws = rest.iter().position(|b| !b.is_ascii_whitespace()).unwrap_or(rest.len());
        let after = &rest[rest_ws..];
        if after.starts_with(b"true") || after.starts_with(b"false") || after.starts_with(b"null") {
            return FileFormat::Json;
        }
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

/// Validates an ID3v2 header prefix and returns its full byte length
/// (10-byte header + synchsafe tag size + 10-byte footer when v2.4 footer flag is set).
pub fn is_valid_id3v2_header(bytes: &[u8]) -> Option<usize> {
    if bytes.len() < 10 || &bytes[0..3] != b"ID3" {
        return None;
    }
    let major = bytes[3];
    let allowed_flags = match major {
        2 => 0xC0, // unsynchronisation, compression
        3 => 0xE0, // unsynchronisation, extended header, experimental
        4 => 0xF0, // unsynchronisation, extended header, experimental, footer present
        _ => return None,
    };
    if bytes[4] == 0xFF {
        return None;
    }
    let flags = bytes[5];
    if (flags & !allowed_flags) != 0 {
        return None;
    }
    if bytes[6..10].iter().any(|&b| (b & 0x80) != 0) {
        return None;
    }
    let tag_size = ((bytes[6] as usize) << 21)
        | ((bytes[7] as usize) << 14)
        | ((bytes[8] as usize) << 7)
        | (bytes[9] as usize);
    let footer = if major == 4 && (flags & 0x10) != 0 {
        10
    } else {
        0
    };
    10usize.checked_add(tag_size)?.checked_add(footer)
}

/// Returns true when the first 4 KB sample has Shannon entropy above 7.5 bits/byte.
pub fn is_high_entropy_sample(bytes: &[u8]) -> bool {
    let sample = &bytes[..bytes.len().min(4096)];
    if sample.len() < 64 {
        return false;
    }
    let mut counts = [0u32; 256];
    for &b in sample {
        counts[b as usize] += 1;
    }
    let len = sample.len() as f64;
    let entropy: f64 = counts
        .iter()
        .filter(|&&c| c > 0)
        .map(|&c| {
            let p = c as f64 / len;
            -p * p.log2()
        })
        .sum();
    entropy > 7.5
}

/// Returns true when the first 4 KB sample (ignoring ASCII whitespace) consists
/// almost entirely of Base64 characters (`A-Z`, `a-z`, `0-9`, `+`, `/`, `=`).
pub fn looks_like_base64(bytes: &[u8]) -> bool {
    let sample = &bytes[..bytes.len().min(4096)];
    let mut non_ws = 0usize;
    let mut b64 = 0usize;
    for &b in sample {
        if matches!(b, b' ' | b'\t' | b'\r' | b'\n') {
            continue;
        }
        non_ws += 1;
        if b.is_ascii_alphanumeric() || matches!(b, b'+' | b'/' | b'=') {
            b64 += 1;
        }
    }
    non_ws >= 16 && b64 * 20 >= non_ws * 19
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

    #[test]
    fn detects_avi_m4a_heic_epub_magic() {
        let avi = b"RIFF\x24\x00\x00\x00AVI LIST";
        assert_eq!(detect_format(avi, None), FileFormat::Avi);

        let mut m4a = Vec::new();
        m4a.extend_from_slice(&20u32.to_be_bytes());
        m4a.extend_from_slice(b"ftypM4A \x00\x00\x00\x00M4A ");
        assert_eq!(detect_format(&m4a, None), FileFormat::M4a);

        let mut heic = Vec::new();
        heic.extend_from_slice(&24u32.to_be_bytes());
        heic.extend_from_slice(b"ftypheic\x00\x00\x00\x00mif1heic");
        assert_eq!(detect_format(&heic, Some("photo.bin")), FileFormat::Heic);

        let mut epub = Vec::new();
        epub.extend_from_slice(&[0x50, 0x4B, 0x03, 0x04]);
        epub.extend_from_slice(&[0u8; 22]);
        epub.extend_from_slice(&8u16.to_le_bytes()); // name len = 8 ("mimetype")
        epub.extend_from_slice(&0u16.to_le_bytes()); // extra len = 0
        epub.extend_from_slice(b"mimetype");
        epub.extend_from_slice(b"application/epub+zip");
        assert_eq!(detect_format(&epub, Some("book.bin")), FileFormat::Epub);
    }

    #[test]
    fn detects_psd_dng_ai_magic() {
        let mut psd = vec![0u8; 26];
        psd[0..4].copy_from_slice(b"8BPS");
        psd[4..6].copy_from_slice(&1u16.to_be_bytes());
        assert_eq!(detect_format(&psd, None), FileFormat::Psd);

        let dng = b"II*\0\x08\x00\x00\x00";
        assert_eq!(detect_format(dng, Some("photo.dng")), FileFormat::Dng);

        let ai = b"%PDF-1.5\n";
        assert_eq!(detect_format(ai, Some("logo.ai")), FileFormat::Ai);
    }

    #[test]
    fn avoids_detect_format_false_positives_and_strips_bom() {
        // Prose starting with "BM" must not be misdetected as BMP.
        assert_eq!(detect_format(b"BMW sales report Q4 2026", Some("report.csv")), FileFormat::Csv);
        // Arbitrary ASCII containing "ftyp" must not be misdetected as MP4.
        assert_eq!(detect_format(b"1234ftypabcd1234", Some("notes.txt")), FileFormat::Unknown);
        // AVIF sharing `mif1` compatible brand must not route to HEIC.
        let avif = b"\x00\x00\x00\x18ftypavif\x00\x00\x00\x00avifmif1";
        assert_eq!(detect_format(avif, Some("photo.avif")), FileFormat::Unknown);
        // UTF-8 BOM-prefixed JSON and XML are detected properly.
        assert_eq!(detect_format(b"\xEF\xBB\xBF{\"ok\":true}", None), FileFormat::Json);
        assert_eq!(detect_format(b"\xEF\xBB\xBF<?xml version=\"1.0\"?>", None), FileFormat::Xml);
        // INI section header is not misclassified as a JSON array.
        assert_eq!(detect_format(b"[section]\nkey=value\n", None), FileFormat::Unknown);
        assert_eq!(detect_format(b"[1, 2, 3]", None), FileFormat::Json);
        assert_eq!(detect_format(b"[true, false]", None), FileFormat::Json);
    }

    #[test]
    fn validates_id3v2_header_strictly() {
        // Valid v2.3 with zero flags and synchsafe size 0x00000020 (32) -> 42 bytes
        let v23 = [b'I', b'D', b'3', 3, 0, 0, 0, 0, 0, 0x20];
        assert_eq!(is_valid_id3v2_header(&v23), Some(42));

        // Valid v2.4 with no footer and synchsafe size 0x00000100 (128) -> 138 bytes
        let v24 = [b'I', b'D', b'3', 4, 0, 0, 0, 0, 0x01, 0x00];
        assert_eq!(is_valid_id3v2_header(&v24), Some(138));

        // Valid v2.4 with footer flag (0x10) adds 10 bytes -> 148 bytes
        let v24_footer = [b'I', b'D', b'3', 4, 0, 0x10, 0, 0, 0x01, 0x00];
        assert_eq!(is_valid_id3v2_header(&v24_footer), Some(148));

        // Invalid major version 0x6A (issue #22)
        let bad_ver = [0x49, 0x44, 0x33, 0x6A, 0x47, 0x74, 0x7A, 0x48, 0x66, 0x71];
        assert_eq!(is_valid_id3v2_header(&bad_ver), None);

        // Invalid revision 0xFF
        let bad_rev = [b'I', b'D', b'3', 3, 0xFF, 0, 0, 0, 0, 0x10];
        assert_eq!(is_valid_id3v2_header(&bad_rev), None);

        // Non-synchsafe size byte (high bit set)
        let non_synchsafe = [b'I', b'D', b'3', 3, 0, 0, 0, 0, 0x80, 0x00];
        assert_eq!(is_valid_id3v2_header(&non_synchsafe), None);

        // Undefined flag bit for v2.3 (footer bit 0x10 is v2.4 only)
        let bad_flags = [b'I', b'D', b'3', 3, 0, 0x10, 0, 0, 0, 0x10];
        assert_eq!(is_valid_id3v2_header(&bad_flags), None);

        // Too short
        assert_eq!(is_valid_id3v2_header(b"ID3\x03\x00"), None);
    }

    #[test]
    fn issue_22_base64_id3_prefix_is_not_detected_as_mp3() {
        let header: [u8; 32] = [
            0x49, 0x44, 0x33, 0x6A, 0x47, 0x74, 0x7A, 0x48, 0x66, 0x71, 0x62, 0x33, 0x73, 0x2B,
            0x31, 0x74, 0x2B, 0x52, 0x49, 0x68, 0x4C, 0x6D, 0x76, 0x76, 0x72, 0x59, 0x4D, 0x76,
            0x77, 0x51, 0x59, 0x78,
        ];
        assert_eq!(is_valid_id3v2_header(&header), None);
        assert_eq!(detect_format(&header, Some("file.bin")), FileFormat::Unknown);
        assert_eq!(detect_format(&header, None), FileFormat::Unknown);
    }
}
