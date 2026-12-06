use js_sys::Uint8Array;
use repair_core::{
    detect_format, FileFormat, RepairError, RepairReport, RepairStatus, VerificationStatus,
};
use wasm_bindgen::prelude::*;

/// Result object returned to JavaScript from `repair_file`.
#[wasm_bindgen]
pub struct WasmRepairResult {
    report_json: String,
    data: Vec<u8>,
}

#[wasm_bindgen]
impl WasmRepairResult {
    /// JSON-serialized `repair_core::RepairReport`.
    #[wasm_bindgen(getter, js_name = reportJson)]
    pub fn report_json(&self) -> String {
        self.report_json.clone()
    }

    /// Repaired file bytes copied into a JS `Uint8Array`.
    #[wasm_bindgen(js_name = takeBytes)]
    pub fn take_bytes(&self) -> Uint8Array {
        Uint8Array::from(self.data.as_slice())
    }

    /// Zero-copy view into WASM linear memory. Must be copied once in JS before calling `free()`.
    #[wasm_bindgen(js_name = bytesView)]
    pub fn bytes_view(&self) -> Uint8Array {
        // SAFETY: `self.data` lives until `WasmRepairResult::free()` is called and no
        // Rust allocations occur while JS copies from this view.
        unsafe { Uint8Array::view(&self.data) }
    }
}

/// Edge-patch result for streaming large files (>25 MB) without loading the middle payload into WASM.
#[wasm_bindgen]
pub struct WasmStreamPatch {
    report_json: String,
    head: Vec<u8>,
    head_consumed: usize,
    tail_append: Vec<u8>,
}

#[wasm_bindgen]
impl WasmStreamPatch {
    #[wasm_bindgen(getter, js_name = reportJson)]
    pub fn report_json(&self) -> String {
        self.report_json.clone()
    }

    #[wasm_bindgen(getter, js_name = headConsumed)]
    pub fn head_consumed(&self) -> usize {
        self.head_consumed
    }

    #[wasm_bindgen(js_name = headView)]
    pub fn head_view(&self) -> Uint8Array {
        unsafe { Uint8Array::view(&self.head) }
    }

    #[wasm_bindgen(js_name = tailAppendView)]
    pub fn tail_append_view(&self) -> Uint8Array {
        unsafe { Uint8Array::view(&self.tail_append) }
    }
}

/// Inspects and repairs a file byte buffer entirely inside WebAssembly.
#[wasm_bindgen]
pub fn repair_file(
    bytes: &[u8],
    filename_hint: Option<String>,
) -> Result<WasmRepairResult, JsValue> {
    if bytes.is_empty() {
        return Err(JsValue::from_str(&RepairError::EmptyFile.to_string()));
    }

    let format = detect_format(bytes, filename_hint.as_deref());
    let outcome = match format {
        FileFormat::Jpeg
        | FileFormat::Png
        | FileFormat::Webp
        | FileFormat::Gif
        | FileFormat::Bmp
        | FileFormat::Tiff
        | FileFormat::Ico => repair_image::repair_image(format, bytes),
        FileFormat::Wav | FileFormat::Mp3 => repair_audio::repair_audio(format, bytes),
        FileFormat::Mp4 | FileFormat::Mov => repair_video::repair_video(format, bytes),
        FileFormat::Xlsx
        | FileFormat::Docx
        | FileFormat::Pptx
        | FileFormat::Pdf
        | FileFormat::Csv
        | FileFormat::Json
        | FileFormat::Xml
        | FileFormat::Svg
        | FileFormat::Zip => repair_sheet::repair_sheet(format, bytes),
        FileFormat::Unknown => {
            return Err(JsValue::from_str(
                &RepairError::UnsupportedFormat.to_string(),
            ));
        }
    };

    let report_json = serde_json::to_string(&outcome.report)
        .map_err(|err| JsValue::from_str(&err.to_string()))?;

    Ok(WasmRepairResult {
        report_json,
        data: outcome.data,
    })
}

/// Detects file format from a leading prefix (e.g. first 64 KB) + optional filename.
#[wasm_bindgen]
pub fn detect_format_prefix(prefix: &[u8], filename_hint: Option<String>) -> String {
    let format = detect_format(prefix, filename_hint.as_deref());
    serde_json::to_string(&format)
        .unwrap_or_else(|_| "\"unknown\"".to_string())
        .trim_matches('"')
        .to_string()
}

/// Computes head/tail patches for large (>25 MB) streamable files without loading the full payload.
#[wasm_bindgen]
pub fn plan_stream_patch(
    head: &[u8],
    tail: &[u8],
    total_size: f64,
    filename_hint: Option<String>,
) -> Result<WasmStreamPatch, JsValue> {
    if total_size <= 0.0 || head.is_empty() {
        return Err(JsValue::from_str(&RepairError::EmptyFile.to_string()));
    }

    let format = detect_format(head, filename_hint.as_deref());
    if matches!(format, FileFormat::Wav | FileFormat::Webp | FileFormat::Bmp)
        && total_size > (u32::MAX as f64)
    {
        return Err(JsValue::from_str(
            "File exceeds the 4 GB 32-bit RIFF/BMP container limit.",
        ));
    }
    let total = total_size.min(usize::MAX as f64) as usize;
    let patch = compute_stream_patch(format, head, tail, total)
        .map_err(|err| JsValue::from_str(&err.to_string()))?;

    let report_json = serde_json::to_string(&patch.report)
        .map_err(|err| JsValue::from_str(&err.to_string()))?;
    Ok(WasmStreamPatch {
        report_json,
        head: patch.head,
        head_consumed: patch.head_consumed,
        tail_append: patch.tail_append,
    })
}

struct StreamPatchData {
    report: RepairReport,
    head: Vec<u8>,
    head_consumed: usize,
    tail_append: Vec<u8>,
}

fn compute_stream_patch(
    format: FileFormat,
    head: &[u8],
    tail: &[u8],
    total_size: usize,
) -> Result<StreamPatchData, RepairError> {
    let mut issues = Vec::new();
    let mut actions = Vec::new();
    let mut notes = Vec::new();

    match format {
        FileFormat::Wav => {
            if head.len() < 12 {
                return Err(RepairError::Failed("WAV header is too short".to_string()));
            }
            let mut patched = head.to_vec();
            if &patched[0..4] != b"RIFF" {
                patched[0..4].copy_from_slice(b"RIFF");
                issues.push("Corrupted RIFF signature in WAV header".to_string());
                actions.push("Restored RIFF signature".to_string());
            }
            if &patched[8..12] != b"WAVE" {
                patched[8..12].copy_from_slice(b"WAVE");
                issues.push("Corrupted WAVE FourCC marker".to_string());
                actions.push("Restored WAVE FourCC marker".to_string());
            }
            let expected_riff = total_size.saturating_sub(8) as u32;
            let current_riff = u32::from_le_bytes([patched[4], patched[5], patched[6], patched[7]]);
            if current_riff != expected_riff {
                patched[4..8].copy_from_slice(&expected_riff.to_le_bytes());
                issues.push(format!(
                    "RIFF chunk size mismatch (header={current_riff}, actual={expected_riff})"
                ));
                actions.push("Recalculated RIFF chunk size".to_string());
            }

            let mut pos = 12usize;
            let mut found_data = false;
            while pos + 8 <= patched.len() {
                let chunk_id = [
                    patched[pos],
                    patched[pos + 1],
                    patched[pos + 2],
                    patched[pos + 3],
                ];
                let chunk_size = u32::from_le_bytes([
                    patched[pos + 4],
                    patched[pos + 5],
                    patched[pos + 6],
                    patched[pos + 7],
                ]) as usize;
                let payload_start = pos + 8;
                if &chunk_id == b"data" {
                    found_data = true;
                    let actual_data = total_size.saturating_sub(payload_start) as u32;
                    if chunk_size != actual_data as usize {
                        patched[pos + 4..pos + 8].copy_from_slice(&actual_data.to_le_bytes());
                        issues.push("Truncated or zeroed WAV `data` chunk size".to_string());
                        actions.push("Updated WAV `data` subchunk size".to_string());
                    }
                    break;
                }
                let padded = chunk_size.saturating_add(chunk_size & 1);
                if payload_start.saturating_add(padded) > patched.len() {
                    break;
                }
                pos = payload_start + padded;
            }
            if !found_data {
                issues.push("Could not locate `data` audio chunk in header prefix".to_string());
            }

            let status = if issues.is_empty() {
                actions.push("Verified WAV RIFF header and `data` chunk (streamed)".to_string());
                RepairStatus::Healthy
            } else if found_data {
                RepairStatus::Repaired
            } else {
                RepairStatus::PartiallyRepaired
            };

            Ok(StreamPatchData {
                report: RepairReport {
                    detected_format: FileFormat::Wav,
                    status,
                    verification_status: VerificationStatus::ContainerOnly,
                    plain_summary: if status == RepairStatus::Healthy {
                        "WAV headers are already valid (streamed large-file check).".to_string()
                    } else {
                        "Repaired WAV headers via streaming mode without loading the full audio payload into memory.".to_string()
                    },
                    original_size: total_size,
                    repaired_size: total_size,
                    issues_found: issues,
                    actions_taken: actions,
                    notes,
                    recovered_percentage: if status == RepairStatus::PartiallyRepaired {
                        None
                    } else {
                        Some(100.0)
                    },
                },
                head_consumed: head.len(),
                head: patched,
                tail_append: Vec::new(),
            })
        }
        FileFormat::Webp => {
            let mut patched = head.to_vec();
            if patched.len() >= 12 {
                if &patched[0..4] != b"RIFF" {
                    patched[0..4].copy_from_slice(b"RIFF");
                    issues.push("Corrupted RIFF header in WebP".to_string());
                    actions.push("Restored RIFF signature".to_string());
                }
                if &patched[8..12] != b"WEBP" {
                    patched[8..12].copy_from_slice(b"WEBP");
                    issues.push("Corrupted WEBP FourCC marker".to_string());
                    actions.push("Restored WEBP FourCC marker".to_string());
                }
                let expected = total_size.saturating_sub(8) as u32;
                let current =
                    u32::from_le_bytes([patched[4], patched[5], patched[6], patched[7]]);
                if current != expected {
                    patched[4..8].copy_from_slice(&expected.to_le_bytes());
                    issues.push("Mismatched RIFF payload size in WebP header".to_string());
                    actions.push("Recalculated RIFF payload size".to_string());
                }
            }
            let status = if issues.is_empty() {
                actions.push("Verified WebP RIFF header (streamed)".to_string());
                RepairStatus::Healthy
            } else {
                RepairStatus::Repaired
            };
            Ok(StreamPatchData {
                report: RepairReport {
                    detected_format: FileFormat::Webp,
                    status,
                    verification_status: VerificationStatus::ContainerOnly,
                    plain_summary: if status == RepairStatus::Healthy {
                        "WebP container header is already valid (streamed).".to_string()
                    } else {
                        "Repaired WebP container header via streaming mode.".to_string()
                    },
                    original_size: total_size,
                    repaired_size: total_size,
                    issues_found: issues,
                    actions_taken: actions,
                    notes,
                    recovered_percentage: None,
                },
                head_consumed: head.len(),
                head: patched,
                tail_append: Vec::new(),
            })
        }
        FileFormat::Bmp => {
            let mut patched = head.to_vec();
            if patched.len() >= 26 {
                if &patched[0..2] != b"BM" {
                    patched[0..2].copy_from_slice(b"BM");
                    issues.push("Corrupted BMP `BM` signature".to_string());
                    actions.push("Restored BMP `BM` signature".to_string());
                }
                let expected_size = total_size as u32;
                let current_size =
                    u32::from_le_bytes([patched[2], patched[3], patched[4], patched[5]]);
                if current_size != expected_size {
                    patched[2..6].copy_from_slice(&expected_size.to_le_bytes());
                    issues.push("BMP file size mismatch".to_string());
                    actions.push("Recalculated BMP `bfSize` header".to_string());
                }
            }
            let status = if issues.is_empty() {
                actions.push("Verified BMP header (streamed)".to_string());
                RepairStatus::Healthy
            } else {
                RepairStatus::Repaired
            };
            Ok(StreamPatchData {
                report: RepairReport {
                    detected_format: FileFormat::Bmp,
                    status,
                    verification_status: VerificationStatus::ContainerOnly,
                    plain_summary: if status == RepairStatus::Healthy {
                        "BMP headers are already valid (streamed).".to_string()
                    } else {
                        "Repaired BMP file signature or size header via streaming mode.".to_string()
                    },
                    original_size: total_size,
                    repaired_size: total_size,
                    issues_found: issues,
                    actions_taken: actions,
                    notes,
                    recovered_percentage: None,
                },
                head_consumed: head.len(),
                head: patched,
                tail_append: Vec::new(),
            })
        }
        FileFormat::Gif => {
            let mut patched = head.to_vec();
            if patched.len() >= 6 && !patched.starts_with(b"GIF87a") && !patched.starts_with(b"GIF89a") {
                patched[0..6].copy_from_slice(b"GIF89a");
                issues.push("Missing or corrupted GIF87a/GIF89a header".to_string());
                actions.push("Restored GIF89a header signature".to_string());
            }
            let mut tail_append = Vec::new();
            if tail.last() != Some(&0x3B) {
                tail_append.push(0x3B);
                issues.push("Missing GIF trailer byte (0x3B)".to_string());
                actions.push("Appended GIF trailer byte (0x3B)".to_string());
            }
            let status = if issues.is_empty() {
                actions.push("Verified GIF header and trailer (streamed)".to_string());
                RepairStatus::Healthy
            } else {
                RepairStatus::Repaired
            };
            Ok(StreamPatchData {
                report: RepairReport {
                    detected_format: FileFormat::Gif,
                    status,
                    verification_status: VerificationStatus::ContainerOnly,
                    plain_summary: if status == RepairStatus::Healthy {
                        "GIF header and trailer are already valid (streamed).".to_string()
                    } else {
                        "Restored GIF header or end trailer via streaming mode.".to_string()
                    },
                    original_size: total_size,
                    repaired_size: total_size + tail_append.len(),
                    issues_found: issues,
                    actions_taken: actions,
                    notes,
                    recovered_percentage: None,
                },
                head_consumed: head.len(),
                head: patched,
                tail_append,
            })
        }
        FileFormat::Pdf => {
            let Some(pdf_start) = head.windows(5).position(|w| w == b"%PDF-") else {
                return Ok(StreamPatchData {
                    report: RepairReport {
                        detected_format: FileFormat::Pdf,
                        status: RepairStatus::Unrecoverable,
                        verification_status: VerificationStatus::Unreadable,
                        plain_summary: "No PDF header was found in the file prefix.".to_string(),
                        original_size: total_size,
                        repaired_size: total_size,
                        issues_found: vec!["Missing `%PDF-` header signature".to_string()],
                        actions_taken: Vec::new(),
                        notes: vec!["No `%PDF-` header was found in the first 64 KB.".to_string()],
                        recovered_percentage: None,
                    },
                    head_consumed: head.len(),
                    head: head.to_vec(),
                    tail_append: Vec::new(),
                });
            };
            let patched = if pdf_start > 0 {
                issues.push(format!("Found {pdf_start} leading garbage byte(s) before `%PDF-`"));
                actions.push("Trimmed leading garbage bytes before `%PDF-` header".to_string());
                head[pdf_start..].to_vec()
            } else {
                head.to_vec()
            };
            let mut tail_append = Vec::new();
            if !tail.windows(5).any(|w| w == b"%%EOF") {
                if tail.last() != Some(&b'\n') {
                    tail_append.push(b'\n');
                }
                tail_append.extend_from_slice(b"%%EOF\n");
                issues.push("Missing `%%EOF` trailer marker".to_string());
                actions.push("Appended `%%EOF` trailer marker".to_string());
            }
            let has_xref =
                tail.windows(4).any(|w| w == b"xref") || tail.windows(5).any(|w| w == b"/XRef");
            if !has_xref {
                issues.push("No PDF `xref` table found in trailing bytes".to_string());
                notes.push("Large PDFs are patched in streaming mode; if the `xref` index is missing, some viewers may rebuild it on open.".to_string());
            }
            let status = if issues.is_empty() {
                actions.push("Verified `%PDF-` header, `xref` table, and `%%EOF` trailer (streamed)".to_string());
                notes.push("Large PDF checked in streaming mode.".to_string());
                RepairStatus::Healthy
            } else if has_xref {
                RepairStatus::Repaired
            } else {
                RepairStatus::PartiallyRepaired
            };
            Ok(StreamPatchData {
                report: RepairReport {
                    detected_format: FileFormat::Pdf,
                    status,
                    verification_status: VerificationStatus::ContainerOnly,
                    plain_summary: if status == RepairStatus::Healthy {
                        "PDF header and end marker are already valid (streamed).".to_string()
                    } else {
                        "Trimmed leading garbage or restored the PDF end marker via streaming mode.".to_string()
                    },
                    original_size: total_size,
                    repaired_size: total_size - pdf_start + tail_append.len(),
                    issues_found: issues,
                    actions_taken: actions,
                    notes,
                    recovered_percentage: Some(100.0),
                },
                head_consumed: head.len(),
                head: patched,
                tail_append,
            })
        }
        _ => Err(RepairError::UnsupportedFormat),
    }
}

/// Returns the version of the WASM repair engine (useful for smoke tests).
#[wasm_bindgen]
pub fn engine_version() -> String {
    env!("CARGO_PKG_VERSION").to_string()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn stream_patch_repairs_large_wav_without_full_buffer() {
        let mut head = Vec::new();
        head.extend_from_slice(b"RIFF");
        head.extend_from_slice(&0u32.to_le_bytes());
        head.extend_from_slice(b"WAVEfmt ");
        head.extend_from_slice(&16u32.to_le_bytes());
        head.extend_from_slice(&[1, 0, 1, 0, 0x44, 0xAC, 0, 0, 0x88, 0x58, 1, 0, 2, 0, 16, 0]);
        head.extend_from_slice(b"data");
        head.extend_from_slice(&0u32.to_le_bytes());
        head.resize(64, 0xAA);

        let fake_total = 100_000_000usize; // 100 MB
        let patch = compute_stream_patch(FileFormat::Wav, &head, &[], fake_total).unwrap();
        assert_eq!(patch.report.status, RepairStatus::Repaired);
        assert_eq!(
            u32::from_le_bytes(patch.head[4..8].try_into().unwrap()) as usize,
            fake_total - 8
        );
        assert_eq!(
            u32::from_le_bytes(patch.head[40..44].try_into().unwrap()) as usize,
            fake_total - 44
        );
    }
}
