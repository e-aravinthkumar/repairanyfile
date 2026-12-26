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

fn dispatch_repair(format: FileFormat, bytes: &[u8]) -> Result<repair_core::RepairOutcome, RepairError> {
    let outcome = match format {
        FileFormat::Jpeg
        | FileFormat::Png
        | FileFormat::Webp
        | FileFormat::Gif
        | FileFormat::Bmp
        | FileFormat::Tiff
        | FileFormat::Ico
        | FileFormat::Heic
        | FileFormat::Psd
        | FileFormat::Dng => repair_image::repair_image(format, bytes),
        FileFormat::Wav | FileFormat::Mp3 => repair_audio::repair_audio(format, bytes),
        FileFormat::Mp4 | FileFormat::Mov | FileFormat::M4a | FileFormat::Avi => {
            repair_video::repair_video(format, bytes)
        }
        FileFormat::Xlsx
        | FileFormat::Docx
        | FileFormat::Pptx
        | FileFormat::Epub
        | FileFormat::Pdf
        | FileFormat::Ai
        | FileFormat::Csv
        | FileFormat::Json
        | FileFormat::Xml
        | FileFormat::Svg
        | FileFormat::Zip
        | FileFormat::Sqlite => repair_sheet::repair_sheet(format, bytes),
        FileFormat::Unknown => return Err(RepairError::UnsupportedFormat),
    };
    Ok(outcome)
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
    let outcome = dispatch_repair(format, bytes).map_err(|e| JsValue::from_str(&e.to_string()))?;

    let report_json = serde_json::to_string(&outcome.report)
        .map_err(|err| JsValue::from_str(&err.to_string()))?;

    Ok(WasmRepairResult {
        report_json,
        data: outcome.data,
    })
}

/// Reconstructs a missing `moov` atom in a broken MP4/MOV using a working reference video.
#[wasm_bindgen]
pub fn repair_video_with_reference(
    broken_bytes: &[u8],
    reference_bytes: &[u8],
    filename_hint: Option<String>,
) -> Result<WasmRepairResult, JsValue> {
    if broken_bytes.is_empty() || reference_bytes.is_empty() {
        return Err(JsValue::from_str(&RepairError::EmptyFile.to_string()));
    }
    let detected = detect_format(broken_bytes, filename_hint.as_deref());
    let format = match detected {
        FileFormat::Mov => FileFormat::Mov,
        FileFormat::M4a => FileFormat::M4a,
        _ => FileFormat::Mp4,
    };
    let outcome = repair_video::repair_video_with_reference(format, broken_bytes, reference_bytes);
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
    if !total_size.is_finite() || total_size <= 0.0 || head.is_empty() {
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

/// Finds a structurally valid trailing `moov` box inside `tail` by walking candidate boxes
/// forward to verify the top-level box chain lands cleanly at `tail.len()`.
fn find_trailing_moov_box(tail: &[u8]) -> Option<usize> {
    let mut search = 0usize;
    while search + 8 <= tail.len() {
        let Some(rel) = tail[search + 4..].windows(4).position(|w| w == b"moov") else {
            break;
        };
        let moff = search + rel;
        search = moff + 4;

        // Walk from `moff` forward; every box must have printable ASCII FourCC and valid size,
        // and the chain must end exactly at `tail.len()`.
        let mut cursor = moff;
        let mut valid_chain = false;
        while cursor + 8 <= tail.len() {
            let raw_size = u32::from_be_bytes([
                tail[cursor],
                tail[cursor + 1],
                tail[cursor + 2],
                tail[cursor + 3],
            ]);
            let box_type = &tail[cursor + 4..cursor + 8];
            if !box_type.iter().all(|b| b.is_ascii_graphic() || *b == b' ') {
                break;
            }
            let (box_size, min_hdr) = if raw_size == 1 {
                if cursor + 16 > tail.len() {
                    break;
                }
                let large = u64::from_be_bytes([
                    tail[cursor + 8],
                    tail[cursor + 9],
                    tail[cursor + 10],
                    tail[cursor + 11],
                    tail[cursor + 12],
                    tail[cursor + 13],
                    tail[cursor + 14],
                    tail[cursor + 15],
                ]);
                (large, 16u64)
            } else if raw_size == 0 {
                // Reject raw_size == 0 inside trailing payload scans to avoid false `\0\0\0\0moov` matches splitting mdat.
                break;
            } else {
                (raw_size as u64, 8u64)
            };
            if box_size < min_hdr {
                break;
            }
            let Some(next) = cursor.checked_add(box_size.min(usize::MAX as u64) as usize) else {
                break;
            };
            if next == tail.len() {
                valid_chain = true;
                break;
            }
            if next > tail.len() {
                break;
            }
            cursor = next;
        }

        if valid_chain {
            return Some(moff);
        }
    }
    None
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
            if patched.len() < 12 {
                issues.push("WebP header is too short (fewer than 12 bytes)".to_string());
            } else {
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
            let status = if patched.len() < 12 {
                RepairStatus::Unrecoverable
            } else if issues.is_empty() {
                actions.push("Verified WebP RIFF header (streamed)".to_string());
                RepairStatus::Healthy
            } else {
                RepairStatus::Repaired
            };
            Ok(StreamPatchData {
                report: RepairReport {
                    detected_format: FileFormat::Webp,
                    status,
                    verification_status: if status == RepairStatus::Unrecoverable {
                        VerificationStatus::Unreadable
                    } else {
                        VerificationStatus::ContainerOnly
                    },
                    plain_summary: if status == RepairStatus::Unrecoverable {
                        "WebP header is too short to repair.".to_string()
                    } else if status == RepairStatus::Healthy {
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
            if patched.len() < 26 {
                issues.push("BMP header is too short (fewer than 26 bytes)".to_string());
            } else {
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
            let status = if patched.len() < 26 {
                RepairStatus::Unrecoverable
            } else if issues.is_empty() {
                actions.push("Verified BMP header (streamed)".to_string());
                RepairStatus::Healthy
            } else {
                RepairStatus::Repaired
            };
            Ok(StreamPatchData {
                report: RepairReport {
                    detected_format: FileFormat::Bmp,
                    status,
                    verification_status: if status == RepairStatus::Unrecoverable {
                        VerificationStatus::Unreadable
                    } else {
                        VerificationStatus::ContainerOnly
                    },
                    plain_summary: if status == RepairStatus::Unrecoverable {
                        "BMP header is too short to repair.".to_string()
                    } else if status == RepairStatus::Healthy {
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
                    repaired_size: total_size.saturating_add(tail_append.len()),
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
            let has_xref = tail.windows(4).enumerate().any(|(i, w)| {
                w == b"xref"
                    && (i == 0 || !tail[i - 1].is_ascii_alphanumeric())
                    && (i + 4 == tail.len() || !tail[i + 4].is_ascii_alphanumeric())
            }) || tail.windows(5).enumerate().any(|(i, w)| {
                w == b"/XRef"
                    && (i + 5 == tail.len() || !tail[i + 5].is_ascii_alphanumeric())
            });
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
                    repaired_size: total_size.saturating_sub(pdf_start).saturating_add(tail_append.len()),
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
        FileFormat::Mp4 | FileFormat::Mov | FileFormat::M4a => {
            let mut patched = head.to_vec();
            let mut pos = 0usize;
            let mut has_moov_in_head = false;
            let mut mdat_pos: Option<usize> = None;
            let mut mdat_is_64 = false;
            let mut mdat_header_size: u64 = 0;

            while pos + 8 <= patched.len() {
                let raw_size = u32::from_be_bytes([
                    patched[pos],
                    patched[pos + 1],
                    patched[pos + 2],
                    patched[pos + 3],
                ]);
                let box_type = [
                    patched[pos + 4],
                    patched[pos + 5],
                    patched[pos + 6],
                    patched[pos + 7],
                ];
                let (box_size, is_64) = if raw_size == 1 {
                    if pos + 16 > patched.len() {
                        break;
                    }
                    let largesize = u64::from_be_bytes([
                        patched[pos + 8],
                        patched[pos + 9],
                        patched[pos + 10],
                        patched[pos + 11],
                        patched[pos + 12],
                        patched[pos + 13],
                        patched[pos + 14],
                        patched[pos + 15],
                    ]);
                    (largesize, true)
                } else {
                    (raw_size as u64, false)
                };

                if &box_type == b"moov" {
                    has_moov_in_head = true;
                }
                if &box_type == b"mdat" {
                    mdat_pos = Some(pos);
                    mdat_is_64 = is_64;
                    mdat_header_size = box_size;
                    break;
                }
                if box_size < if is_64 { 16 } else { 8 } {
                    break;
                }
                let next = pos.saturating_add(box_size.min(usize::MAX as u64) as usize);
                if next <= pos || next >= patched.len() {
                    break;
                }
                pos = next;
            }

            // Structurally validate any candidate `moov` box in `tail` instead of trusting raw bytes
            // inside `mdat` media payloads. A real trailing box chain must walk cleanly to `tail.len()`.
            let moov_in_tail_offset = find_trailing_moov_box(tail);
            let has_moov = has_moov_in_head || moov_in_tail_offset.is_some();

            if let Some(mpos) = mdat_pos {
                if has_moov_in_head {
                    // Legal ISOBMFF: size 0 means "extends to EOF". Only flag a mismatch when an
                    // explicit non-zero box size claims to extend past EOF (truncated file).
                    if mdat_header_size > 0 && (mpos as u64).saturating_add(mdat_header_size) > total_size as u64 {
                        let clamped = total_size.saturating_sub(mpos) as u64;
                        if clamped >= if mdat_is_64 { 16 } else { 8 } {
                            if mdat_is_64 {
                                if mpos + 16 <= patched.len() {
                                    patched[mpos + 8..mpos + 16]
                                        .copy_from_slice(&clamped.to_be_bytes());
                                    issues.push(format!(
                                        "64-bit mdat box extends past EOF (header={mdat_header_size}, remaining={clamped})"
                                    ));
                                    actions.push("Clamped 64-bit mdat largesize field to EOF via streaming mode".to_string());
                                }
                            } else if let Ok(sz32) = u32::try_from(clamped) {
                                patched[mpos..mpos + 4].copy_from_slice(&sz32.to_be_bytes());
                                issues.push(format!(
                                    "mdat box extends past EOF (header={mdat_header_size}, remaining={clamped})"
                                ));
                                actions.push("Clamped 32-bit mdat box size to EOF via streaming mode".to_string());
                            }
                        }
                    }
                } else if let Some(moff) = moov_in_tail_offset {
                    let tail_start = total_size.saturating_sub(tail.len());
                    let expected_end = tail_start.saturating_add(moff);
                    let expected_size = expected_end.saturating_sub(mpos) as u64;
                    if expected_size >= if mdat_is_64 { 16 } else { 8 }
                        && mdat_header_size != expected_size
                    {
                        if mdat_is_64 {
                            if mpos + 16 <= patched.len() {
                                patched[mpos + 8..mpos + 16]
                                    .copy_from_slice(&expected_size.to_be_bytes());
                                issues.push(format!(
                                    "64-bit mdat box size mismatch (header={mdat_header_size}, actual={expected_size})"
                                ));
                                actions.push("Patched 64-bit mdat largesize field via streaming mode".to_string());
                            }
                        } else if let Ok(sz32) = u32::try_from(expected_size) {
                            patched[mpos..mpos + 4].copy_from_slice(&sz32.to_be_bytes());
                            issues.push(format!(
                                "mdat box size mismatch (header={mdat_header_size}, actual={expected_size})"
                            ));
                            actions.push("Patched 32-bit mdat box size via streaming mode".to_string());
                        } else {
                            issues.push("32-bit mdat box exceeds 4 GiB limit".to_string());
                            notes.push("Expanding a 32-bit mdat header to 64-bit would shift all chunk offsets (`stco`/`co64`). Use `ffmpeg -i input.mp4 -c copy output.mp4` on desktop.".to_string());
                        }
                    }
                }
            }

            if !has_moov {
                issues.push("No `moov` atom found in the leading or trailing 64 KB".to_string());
                notes.push("Attach a healthy reference video recorded on the same device/profile to rebuild the missing `moov` atom.".to_string());
            }

            let status = if !has_moov {
                RepairStatus::Unrecoverable
            } else if issues.is_empty() {
                actions.push("Verified top-level atoms and `moov` presence (streamed)".to_string());
                notes.push("Large video checked in constant-memory streaming mode.".to_string());
                RepairStatus::Healthy
            } else if notes.is_empty() {
                RepairStatus::Repaired
            } else {
                RepairStatus::PartiallyRepaired
            };

            Ok(StreamPatchData {
                report: RepairReport {
                    detected_format: format,
                    status,
                    verification_status: if status == RepairStatus::Unrecoverable {
                        VerificationStatus::Unreadable
                    } else {
                        VerificationStatus::ContainerOnly
                    },
                    plain_summary: if status == RepairStatus::Healthy {
                        "Video container header and `moov` atom look valid (streamed).".to_string()
                    } else if status == RepairStatus::Unrecoverable {
                        "Missing `moov` atom in large video. Provide a healthy reference clip to rebuild it.".to_string()
                    } else {
                        "Patched `mdat` box size in constant-memory streaming mode.".to_string()
                    },
                    original_size: total_size,
                    repaired_size: total_size,
                    issues_found: issues,
                    actions_taken: actions,
                    notes,
                    recovered_percentage: if status == RepairStatus::Unrecoverable {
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
        _ => Err(RepairError::UnsupportedFormat),
    }
}

/// Returns the version of the WASM repair engine (useful for smoke tests).
#[wasm_bindgen]
pub fn engine_version() -> String {
    env!("CARGO_PKG_VERSION").to_string()
}

fn format_hex_prefix(bytes: &[u8]) -> String {
    bytes
        .iter()
        .take(16)
        .map(|b| format!("{b:02X}"))
        .collect::<Vec<_>>()
        .join(" ")
}

fn inspect_entries(format: FileFormat, bytes: &[u8]) -> Vec<serde_json::Value> {
    let mut entries = Vec::new();
    match format {
        FileFormat::Png => {
            if bytes.len() >= 8 {
                entries.push(serde_json::json!({
                    "offset": 0,
                    "kind": "PNG Signature",
                    "length": 8,
                    "detail": if bytes.starts_with(&[0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]) { "Valid 8-byte signature" } else { "Corrupted signature" }
                }));
            }
            let mut pos = 8usize;
            while pos.checked_add(8).is_some_and(|e| e <= bytes.len()) && entries.len() < 128 {
                let len = u32::from_be_bytes([bytes[pos], bytes[pos + 1], bytes[pos + 2], bytes[pos + 3]]) as usize;
                let tag = String::from_utf8_lossy(&bytes[pos + 4..pos + 8]).to_string();
                let end_opt = pos.checked_add(12).and_then(|v| v.checked_add(len));
                let detail = match end_opt {
                    Some(end) if end <= bytes.len() => format!("Complete chunk ({len} B payload)"),
                    _ => format!("Truncated chunk (declared {len} B)"),
                };
                entries.push(serde_json::json!({ "offset": pos, "kind": tag, "length": len, "detail": detail }));
                let Some(end) = end_opt else {
                    break;
                };
                if end > bytes.len() || &bytes[pos + 4..pos + 8] == b"IEND" {
                    break;
                }
                pos = end;
            }
        }
        FileFormat::Jpeg => {
            let mut pos = 0usize;
            while pos + 1 < bytes.len() && entries.len() < 128 {
                if bytes[pos] != 0xFF {
                    pos += 1;
                    continue;
                }
                let marker = bytes[pos + 1];
                if marker == 0x00 || marker == 0xFF {
                    pos += 1;
                    continue;
                }
                let name = match marker {
                    0xD8 => "SOI (Start of Image)".to_string(),
                    0xD9 => "EOI (End of Image)".to_string(),
                    0xDB => "DQT (Quantization Table)".to_string(),
                    0xC0..=0xC2 => format!("SOF{} (Frame Header)", marker - 0xC0),
                    0xC4 => "DHT (Huffman Table)".to_string(),
                    0xDA => "SOS (Start of Scan)".to_string(),
                    0xE0..=0xEF => format!("APP{} (Metadata)", marker - 0xE0),
                    _ => format!("0xFF{marker:02X}"),
                };
                if marker == 0xD8 || marker == 0xD9 {
                    entries.push(serde_json::json!({ "offset": pos, "kind": name, "length": 2, "detail": "Marker" }));
                    pos += 2;
                    if marker == 0xD9 {
                        break;
                    }
                    continue;
                }
                if pos + 3 < bytes.len() {
                    let seg_len = u16::from_be_bytes([bytes[pos + 2], bytes[pos + 3]]) as usize;
                    let valid = pos.checked_add(2).and_then(|v| v.checked_add(seg_len)).is_some_and(|e| e <= bytes.len());
                    entries.push(serde_json::json!({
                        "offset": pos,
                        "kind": name,
                        "length": seg_len + 2,
                        "detail": if valid { "Valid segment" } else { "Truncated segment" }
                    }));
                    if marker == 0xDA {
                        break;
                    }
                    let Some(next) = pos.checked_add(2).and_then(|v| v.checked_add(seg_len.max(2))) else {
                        break;
                    };
                    pos = next;
                } else {
                    break;
                }
            }
        }
        FileFormat::Webp | FileFormat::Wav | FileFormat::Avi => {
            if bytes.len() >= 12 {
                entries.push(serde_json::json!({
                    "offset": 0,
                    "kind": "RIFF Header",
                    "length": 12,
                    "detail": format!("Form: {}", String::from_utf8_lossy(&bytes[8..12]))
                }));
                let mut pos = 12usize;
                while pos.checked_add(8).is_some_and(|e| e <= bytes.len()) && entries.len() < 128 {
                    let tag = String::from_utf8_lossy(&bytes[pos..pos + 4]).to_string();
                    let size = u32::from_le_bytes([bytes[pos + 4], bytes[pos + 5], bytes[pos + 6], bytes[pos + 7]]) as usize;
                    let end_opt = pos.checked_add(8).and_then(|v| v.checked_add(size));
                    let padded_end_opt = size
                        .checked_add(size & 1)
                        .and_then(|p| pos.checked_add(8).and_then(|v| v.checked_add(p)));
                    entries.push(serde_json::json!({
                        "offset": pos,
                        "kind": tag,
                        "length": size,
                        "detail": if end_opt.is_some_and(|e| e <= bytes.len()) { "RIFF chunk" } else { "Truncated chunk" }
                    }));
                    let Some(next) = padded_end_opt else {
                        break;
                    };
                    if next > bytes.len() {
                        break;
                    }
                    pos = next;
                }
            }
        }
        FileFormat::Mp4 | FileFormat::Mov | FileFormat::M4a | FileFormat::Heic => {
            let mut pos = 0usize;
            while pos.checked_add(8).is_some_and(|e| e <= bytes.len()) && entries.len() < 128 {
                let size = u32::from_be_bytes([bytes[pos], bytes[pos + 1], bytes[pos + 2], bytes[pos + 3]]) as usize;
                let tag = String::from_utf8_lossy(&bytes[pos + 4..pos + 8]).to_string();
                let end_opt = pos.checked_add(size);
                entries.push(serde_json::json!({
                    "offset": pos,
                    "kind": tag,
                    "length": size,
                    "detail": if size == 0 { "Zeroed atom size" } else if end_opt.is_some_and(|e| e <= bytes.len()) { "ISOBMFF box" } else { "Truncated box" }
                }));
                let Some(next) = end_opt else {
                    break;
                };
                if size < 8 || next > bytes.len() {
                    break;
                }
                pos = next;
            }
        }
        FileFormat::Zip | FileFormat::Xlsx | FileFormat::Docx | FileFormat::Pptx | FileFormat::Epub => {
            let mut pos = 0usize;
            while pos.checked_add(30).is_some_and(|e| e <= bytes.len()) && entries.len() < 128 {
                if bytes[pos..pos + 4] == [0x50, 0x4B, 0x03, 0x04] {
                    let comp_size = u32::from_le_bytes([bytes[pos + 18], bytes[pos + 19], bytes[pos + 20], bytes[pos + 21]]) as usize;
                    let name_len = u16::from_le_bytes([bytes[pos + 26], bytes[pos + 27]]) as usize;
                    let extra_len = u16::from_le_bytes([bytes[pos + 28], bytes[pos + 29]]) as usize;
                    let name_end = pos
                        .saturating_add(30)
                        .saturating_add(name_len)
                        .min(bytes.len());
                    let name = String::from_utf8_lossy(&bytes[pos + 30..name_end]).to_string();
                    entries.push(serde_json::json!({
                        "offset": pos,
                        "kind": "Local File Header",
                        "length": comp_size,
                        "detail": name
                    }));
                    let next_opt = pos
                        .checked_add(30)
                        .and_then(|v| v.checked_add(name_len))
                        .and_then(|v| v.checked_add(extra_len))
                        .and_then(|v| v.checked_add(comp_size));
                    pos = match next_opt {
                        Some(next) => next.max(pos.saturating_add(4)),
                        None => bytes.len(),
                    };
                } else if bytes[pos..pos + 4] == [0x50, 0x4B, 0x05, 0x06] {
                    entries.push(serde_json::json!({
                        "offset": pos,
                        "kind": "EOCD",
                        "length": 22,
                        "detail": "End of Central Directory"
                    }));
                    break;
                } else {
                    pos += 1;
                }
            }
        }
        FileFormat::Sqlite
            if bytes.len() >= 100 => {
                let raw_ps = u16::from_be_bytes([bytes[16], bytes[17]]) as usize;
                let ps = if raw_ps == 1 { 65_536 } else { raw_ps };
                let pages = u32::from_be_bytes([bytes[28], bytes[29], bytes[30], bytes[31]]);
                entries.push(serde_json::json!({
                    "offset": 0,
                    "kind": "SQLite3 Header",
                    "length": 100,
                    "detail": format!("Page size: {ps} B, Header page count: {pages}")
                }));
                if ps >= 512 && ps.is_power_of_two() {
                    let total_pages = (bytes.len() / ps).min(32);
                    for p in 0..total_pages {
                        let page_off = p * ps;
                        let hdr_off = if p == 0 { 100 } else { page_off };
                        if hdr_off < bytes.len() {
                            let btype = match bytes[hdr_off] {
                                0x02 => "Interior Index B-tree",
                                0x05 => "Interior Table B-tree",
                                0x0A => "Leaf Index B-tree",
                                0x0D => "Leaf Table B-tree",
                                _ => "Data / Overflow / Freelist Page",
                            };
                            entries.push(serde_json::json!({
                                "offset": page_off,
                                "kind": format!("Page {}", p + 1),
                                "length": ps,
                                "detail": btype
                            }));
                        }
                    }
                }
            }
        _ => {}
    }
    entries
}

/// Read-only structure inspector returning detected format, hex prefix, and container entries.
#[wasm_bindgen]
pub fn inspect_file_structure(
    bytes: &[u8],
    filename_hint: Option<String>,
) -> Result<String, JsValue> {
    if bytes.is_empty() {
        return Err(JsValue::from_str(&RepairError::EmptyFile.to_string()));
    }
    let format = detect_format(bytes, filename_hint.as_deref());
    let entries = inspect_entries(format, bytes);
    let payload = serde_json::json!({
        "detectedFormat": format,
        "sizeBytes": bytes.len(),
        "magicHex": format_hex_prefix(bytes),
        "entryCount": entries.len(),
        "entries": entries,
    });
    Ok(payload.to_string())
}

fn read_u16_endian(bytes: &[u8], off: usize, le: bool) -> Option<u16> {
    let slice: [u8; 2] = bytes.get(off..off.checked_add(2)?)?.try_into().ok()?;
    Some(if le {
        u16::from_le_bytes(slice)
    } else {
        u16::from_be_bytes(slice)
    })
}

fn read_u32_endian(bytes: &[u8], off: usize, le: bool) -> Option<u32> {
    let slice: [u8; 4] = bytes.get(off..off.checked_add(4)?)?.try_into().ok()?;
    Some(if le {
        u32::from_le_bytes(slice)
    } else {
        u32::from_be_bytes(slice)
    })
}

fn exif_tag_name(tag: u16, is_gps: bool) -> &'static str {
    if is_gps {
        return match tag {
            0x0001 => "GPSLatitudeRef",
            0x0002 => "GPSLatitude",
            0x0003 => "GPSLongitudeRef",
            0x0004 => "GPSLongitude",
            0x0005 => "GPSAltitudeRef",
            0x0006 => "GPSAltitude",
            0x0007 => "GPSTimeStamp",
            0x001D => "GPSDateStamp",
            _ => "GPSTag",
        };
    }
    match tag {
        0x010F => "Make",
        0x0110 => "Model",
        0x0112 => "Orientation",
        0x0131 => "Software",
        0x0132 => "DateTime",
        0x013B => "Artist",
        0x8298 => "Copyright",
        0x829A => "ExposureTime",
        0x829D => "FNumber",
        0x8827 => "ISOSpeedRatings",
        0x9003 => "DateTimeOriginal",
        0x9004 => "DateTimeDigitized",
        0x920A => "FocalLength",
        0xA434 => "LensModel",
        _ => "Tag",
    }
}

const MAX_EXIF_ITEMS: usize = 256;

#[allow(clippy::too_many_arguments)]
fn parse_exif_ifd(
    tiff: &[u8],
    ifd_off: usize,
    le: bool,
    group: &str,
    is_gps: bool,
    items: &mut Vec<serde_json::Value>,
    visited: &mut std::collections::HashSet<usize>,
    depth: u8,
) {
    if depth > 2
        || items.len() >= MAX_EXIF_ITEMS
        || ifd_off.checked_add(2).is_none_or(|e| e > tiff.len())
        || !visited.insert(ifd_off)
    {
        return;
    }
    let count = read_u16_endian(tiff, ifd_off, le).unwrap_or(0) as usize;
    let max_entries = count.min(64);
    for i in 0..max_entries {
        if items.len() >= MAX_EXIF_ITEMS {
            break;
        }
        let Some(e) = ifd_off.checked_add(2).and_then(|b| b.checked_add(i.saturating_mul(12))) else {
            break;
        };
        if e.checked_add(12).is_none_or(|end| end > tiff.len()) {
            break;
        }
        let tag = read_u16_endian(tiff, e, le).unwrap_or(0);
        let typ = read_u16_endian(tiff, e + 2, le).unwrap_or(0);
        let cnt = read_u32_endian(tiff, e + 4, le).unwrap_or(0) as usize;
        let val_off_raw = read_u32_endian(tiff, e + 8, le).unwrap_or(0) as usize;

        if tag == 0x8769 && !is_gps {
            parse_exif_ifd(tiff, val_off_raw, le, "EXIF", false, items, visited, depth + 1);
            continue;
        }
        if tag == 0x8825 && !is_gps {
            parse_exif_ifd(tiff, val_off_raw, le, "GPS", true, items, visited, depth + 1);
            continue;
        }

        let name = exif_tag_name(tag, is_gps);
        if name == "Tag" || name == "GPSTag" {
            continue;
        }

        let value = match typ {
            // ASCII
            2 if cnt > 0 => {
                let raw = if cnt <= 4 {
                    tiff.get(e + 8..e + 8 + cnt)
                } else {
                    val_off_raw.checked_add(cnt).and_then(|end| tiff.get(val_off_raw..end))
                };
                raw.map(|s| {
                    String::from_utf8_lossy(s)
                        .trim_end_matches('\0')
                        .trim()
                        .to_string()
                })
                .filter(|s| !s.is_empty())
            }
            // SHORT
            3 if cnt == 1 => {
                let v = read_u16_endian(tiff, e + 8, le).unwrap_or(0);
                Some(v.to_string())
            }
            // RATIONAL (2x u32)
            5 if cnt == 1 => {
                if let (Some(n), Some(d)) = (
                    read_u32_endian(tiff, val_off_raw, le),
                    val_off_raw.checked_add(4).and_then(|o| read_u32_endian(tiff, o, le)),
                ) {
                    if d > 0 {
                        Some(format!("{:.2}", n as f64 / d as f64))
                    } else {
                        None
                    }
                } else {
                    None
                }
            }
            5 if is_gps && cnt == 3 => {
                let mut parts = Vec::new();
                for k in 0..3usize {
                    let Some(off) = val_off_raw.checked_add(k * 8) else {
                        break;
                    };
                    if let (Some(n), Some(d)) = (
                        read_u32_endian(tiff, off, le),
                        off.checked_add(4).and_then(|o| read_u32_endian(tiff, o, le)),
                    ) {
                        if d > 0 {
                            parts.push(n as f64 / d as f64);
                        }
                    }
                }
                if parts.len() == 3 {
                    Some(format!("{:.0}° {:.0}' {:.2}\"", parts[0], parts[1], parts[2]))
                } else {
                    None
                }
            }
            _ => None,
        };

        if let Some(val) = value {
            items.push(serde_json::json!({
                "group": group,
                "tag": name,
                "value": val,
            }));
        }
    }
}

fn collect_metadata_items(format: FileFormat, bytes: &[u8]) -> (Vec<serde_json::Value>, usize) {
    let mut items = Vec::new();
    let mut strippable_segments = 0usize;

    match format {
        FileFormat::Jpeg => {
            let mut pos = if bytes.starts_with(&[0xFF, 0xD8]) { 2 } else { 0 };
            while pos + 4 <= bytes.len() {
                if bytes[pos] != 0xFF {
                    break;
                }
                while pos + 1 < bytes.len() && bytes[pos + 1] == 0xFF {
                    pos += 1;
                }
                if pos + 2 > bytes.len() {
                    break;
                }
                let marker = bytes[pos + 1];
                if marker == 0xD9 || marker == 0xDA {
                    break;
                }
                if (0xD0..=0xD7).contains(&marker) || marker == 0x01 || marker == 0x00 {
                    pos += 2;
                    continue;
                }
                if pos + 4 > bytes.len() {
                    break;
                }
                let seg_len = u16::from_be_bytes([bytes[pos + 2], bytes[pos + 3]]) as usize;
                let Some(seg_end) = pos.checked_add(2).and_then(|v| v.checked_add(seg_len)) else {
                    break;
                };
                if seg_len < 2 || seg_end > bytes.len() {
                    break;
                }
                let payload = &bytes[pos + 4..seg_end];
                if marker == 0xE1 {
                    strippable_segments += 1;
                    if payload.starts_with(b"Exif\0\0") && payload.len() > 14 {
                        let tiff = &payload[6..];
                        let le = tiff.starts_with(b"II");
                        if (le || tiff.starts_with(b"MM")) && tiff.len() >= 8 {
                            if let Some(ifd0) = read_u32_endian(tiff, 4, le) {
                                let mut visited = std::collections::HashSet::new();
                                parse_exif_ifd(tiff, ifd0 as usize, le, "Camera", false, &mut items, &mut visited, 0);
                            }
                        }
                    } else if payload.starts_with(b"http://ns.adobe.com/xap/1.0/\0") {
                        items.push(serde_json::json!({
                            "group": "XMP",
                            "tag": "XMP Packet",
                            "value": format!("{} bytes embedded XMP metadata", payload.len())
                        }));
                    }
                } else if marker == 0xED || marker == 0xFE {
                    strippable_segments += 1;
                    let text = String::from_utf8_lossy(payload).trim().to_string();
                    if marker == 0xFE && !text.is_empty() {
                        items.push(serde_json::json!({
                            "group": "Comment",
                            "tag": "JPEG Comment",
                            "value": text.chars().take(160).collect::<String>()
                        }));
                    } else if marker == 0xED {
                        items.push(serde_json::json!({
                            "group": "IPTC",
                            "tag": "Photoshop / IPTC",
                            "value": format!("{} bytes APP13 segment", payload.len())
                        }));
                    }
                }
                pos = seg_end;
            }
        }
        FileFormat::Png => {
            let mut pos = 8usize;
            while pos.checked_add(12).is_some_and(|e| e <= bytes.len()) {
                let len = u32::from_be_bytes([bytes[pos], bytes[pos + 1], bytes[pos + 2], bytes[pos + 3]]) as usize;
                let ctype = &bytes[pos + 4..pos + 8];
                let Some(next) = pos.checked_add(12).and_then(|v| v.checked_add(len)) else {
                    break;
                };
                if next > bytes.len() {
                    break;
                }
                let payload = &bytes[pos + 8..pos + 8 + len];
                if ctype == b"tEXt" || ctype == b"iTXt" {
                    strippable_segments += 1;
                    if let Some(nul) = payload.iter().position(|&b| b == 0) {
                        let key = String::from_utf8_lossy(&payload[..nul]).to_string();
                        let val = String::from_utf8_lossy(&payload[nul + 1..])
                            .replace('\0', " ")
                            .trim()
                            .chars()
                            .take(180)
                            .collect::<String>();
                        items.push(serde_json::json!({
                            "group": "PNG Text",
                            "tag": key,
                            "value": if val.is_empty() { "(empty)".to_string() } else { val }
                        }));
                    }
                } else if ctype == b"zTXt" || ctype == b"eXIf" || ctype == b"tIME" {
                    strippable_segments += 1;
                    let cstr = String::from_utf8_lossy(ctype).to_string();
                    if ctype == b"eXIf" && payload.len() >= 8 {
                        let le = payload.starts_with(b"II");
                        if le || payload.starts_with(b"MM") {
                            if let Some(ifd0) = read_u32_endian(payload, 4, le) {
                                let mut visited = std::collections::HashSet::new();
                                parse_exif_ifd(payload, ifd0 as usize, le, "EXIF", false, &mut items, &mut visited, 0);
                            }
                        }
                    } else {
                        items.push(serde_json::json!({
                            "group": "PNG Chunk",
                            "tag": cstr,
                            "value": format!("{} bytes", len)
                        }));
                    }
                }
                if ctype == b"IEND" {
                    break;
                }
                pos = next;
            }
        }
        FileFormat::Webp => {
            let mut pos = 12usize;
            while pos.checked_add(8).is_some_and(|e| e <= bytes.len()) {
                let id = &bytes[pos..pos + 4];
                let len = u32::from_le_bytes([bytes[pos + 4], bytes[pos + 5], bytes[pos + 6], bytes[pos + 7]]) as usize;
                let Some(payload_end) = pos.checked_add(8).and_then(|v| v.checked_add(len)) else {
                    break;
                };
                if payload_end > bytes.len() {
                    break;
                }
                let payload = &bytes[pos + 8..payload_end];
                if id == b"EXIF" {
                    strippable_segments += 1;
                    let tiff = if payload.starts_with(b"Exif\0\0") { &payload[6..] } else { payload };
                    let le = tiff.starts_with(b"II");
                    if (le || tiff.starts_with(b"MM")) && tiff.len() >= 8 {
                        if let Some(ifd0) = read_u32_endian(tiff, 4, le) {
                            let mut visited = std::collections::HashSet::new();
                            parse_exif_ifd(tiff, ifd0 as usize, le, "EXIF", false, &mut items, &mut visited, 0);
                        }
                    }
                    if items.is_empty() {
                        items.push(serde_json::json!({
                            "group": "WebP",
                            "tag": "EXIF Chunk",
                            "value": format!("{} bytes", len)
                        }));
                    }
                } else if id == b"XMP " {
                    strippable_segments += 1;
                    items.push(serde_json::json!({
                        "group": "WebP",
                        "tag": "XMP Chunk",
                        "value": format!("{} bytes", len)
                    }));
                }
                let Some(next) = payload_end.checked_add(len & 1) else {
                    break;
                };
                pos = next;
            }
        }
        _ => {}
    }

    (items, strippable_segments)
}

/// Extracts EXIF/XMP/text metadata from JPEG, PNG, or WebP entirely inside WebAssembly.
#[wasm_bindgen]
pub fn extract_metadata(bytes: &[u8], filename_hint: Option<String>) -> Result<String, JsValue> {
    if bytes.is_empty() {
        return Err(JsValue::from_str(&RepairError::EmptyFile.to_string()));
    }
    let format = detect_format(bytes, filename_hint.as_deref());
    let (items, strippable_segments) = collect_metadata_items(format, bytes);
    let has_gps = items.iter().any(|i| i["group"] == "GPS");
    let payload = serde_json::json!({
        "detectedFormat": format,
        "sizeBytes": bytes.len(),
        "hasMetadata": !items.is_empty() || strippable_segments > 0,
        "hasGps": has_gps,
        "strippableSegments": strippable_segments,
        "items": items,
    });
    Ok(payload.to_string())
}

fn strip_metadata_bytes(format: FileFormat, bytes: &[u8]) -> Result<(Vec<u8>, usize), &'static str> {
    let mut out = Vec::with_capacity(bytes.len());
    let mut removed = 0usize;

    match format {
        FileFormat::Jpeg => {
            if !bytes.starts_with(&[0xFF, 0xD8]) {
                return Err("Not a valid JPEG file");
            }
            out.extend_from_slice(&[0xFF, 0xD8]);
            let mut pos = 2usize;
            while pos + 2 <= bytes.len() {
                if bytes[pos] != 0xFF {
                    out.extend_from_slice(&bytes[pos..]);
                    break;
                }
                while pos + 1 < bytes.len() && bytes[pos + 1] == 0xFF {
                    pos += 1;
                }
                if pos + 2 > bytes.len() {
                    out.extend_from_slice(&bytes[pos..]);
                    break;
                }
                let marker = bytes[pos + 1];
                if marker == 0xDA || marker == 0xD9 {
                    out.extend_from_slice(&bytes[pos..]);
                    break;
                }
                if (0xD0..=0xD7).contains(&marker) || marker == 0x01 || marker == 0x00 {
                    out.extend_from_slice(&bytes[pos..pos + 2]);
                    pos += 2;
                    continue;
                }
                if pos + 4 > bytes.len() {
                    out.extend_from_slice(&bytes[pos..]);
                    break;
                }
                let seg_len = u16::from_be_bytes([bytes[pos + 2], bytes[pos + 3]]) as usize;
                if seg_len < 2 {
                    out.extend_from_slice(&bytes[pos..]);
                    break;
                }
                let end = pos.saturating_add(2).saturating_add(seg_len).min(bytes.len());
                if marker == 0xE1 || marker == 0xED || marker == 0xFE {
                    removed += 1;
                } else {
                    out.extend_from_slice(&bytes[pos..end]);
                }
                pos = end;
            }
        }
        FileFormat::Png => {
            if !bytes.starts_with(&[0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]) {
                return Err("Not a valid PNG file");
            }
            out.extend_from_slice(&bytes[..8]);
            let mut pos = 8usize;
            while pos.checked_add(12).is_some_and(|e| e <= bytes.len()) {
                let len = u32::from_be_bytes([bytes[pos], bytes[pos + 1], bytes[pos + 2], bytes[pos + 3]]) as usize;
                let ctype = &bytes[pos + 4..pos + 8];
                let end = pos
                    .checked_add(12)
                    .and_then(|v| v.checked_add(len))
                    .map(|v| v.min(bytes.len()))
                    .unwrap_or(bytes.len());
                if ctype == b"tEXt" || ctype == b"zTXt" || ctype == b"iTXt" || ctype == b"eXIf" || ctype == b"tIME" {
                    removed += 1;
                } else {
                    out.extend_from_slice(&bytes[pos..end]);
                }
                pos = end;
                if ctype == b"IEND" {
                    break;
                }
            }
        }
        FileFormat::Webp => {
            if bytes.len() < 12 || &bytes[0..4] != b"RIFF" || &bytes[8..12] != b"WEBP" {
                return Err("Not a valid WebP file");
            }
            out.extend_from_slice(&bytes[..12]);
            let mut vp8x_flags_out_pos: Option<usize> = None;
            let mut stripped_exif = false;
            let mut stripped_xmp = false;
            let mut pos = 12usize;
            while pos.checked_add(8).is_some_and(|e| e <= bytes.len()) {
                let id = &bytes[pos..pos + 4];
                let len = u32::from_le_bytes([bytes[pos + 4], bytes[pos + 5], bytes[pos + 6], bytes[pos + 7]]) as usize;
                let end = len
                    .checked_add(len & 1)
                    .and_then(|p| pos.checked_add(8).and_then(|v| v.checked_add(p)))
                    .map(|v| v.min(bytes.len()))
                    .unwrap_or(bytes.len());
                if id == b"EXIF" {
                    removed += 1;
                    stripped_exif = true;
                } else if id == b"XMP " {
                    removed += 1;
                    stripped_xmp = true;
                } else {
                    if id == b"VP8X" && end >= pos + 18 {
                        vp8x_flags_out_pos = Some(out.len() + 8);
                    }
                    out.extend_from_slice(&bytes[pos..end]);
                }
                pos = end;
            }
            if let Some(flags_pos) = vp8x_flags_out_pos {
                if flags_pos < out.len() {
                    if stripped_exif {
                        out[flags_pos] &= !0x08;
                    }
                    if stripped_xmp {
                        out[flags_pos] &= !0x04;
                    }
                }
            }
            if out.len() >= 8 {
                let riff_size = (out.len() - 8) as u32;
                out[4..8].copy_from_slice(&riff_size.to_le_bytes());
            }
        }
        _ => {
            return Err("Metadata stripping supports JPEG, PNG, and WebP");
        }
    }

    Ok((out, removed))
}

/// Strips EXIF, XMP, and text metadata chunks from JPEG, PNG, or WebP without re-encoding pixels.
#[wasm_bindgen]
pub fn strip_metadata(bytes: &[u8], filename_hint: Option<String>) -> Result<WasmRepairResult, JsValue> {
    if bytes.is_empty() {
        return Err(JsValue::from_str(&RepairError::EmptyFile.to_string()));
    }
    let format = detect_format(bytes, filename_hint.as_deref());
    let (out, removed) = strip_metadata_bytes(format, bytes).map_err(JsValue::from_str)?;

    let report_json = serde_json::json!({
        "format": format,
        "removedSegments": removed,
        "originalSize": bytes.len(),
        "strippedSize": out.len(),
    })
    .to_string();

    Ok(WasmRepairResult {
        report_json,
        data: out,
    })
}

/// Scans a ZIP/XLSX/DOCX/PPTX for local PK\x03\x04 entries so healthy files can be extracted individually.
#[wasm_bindgen]
pub fn list_zip_entries(bytes: &[u8]) -> Result<String, JsValue> {
    if bytes.is_empty() {
        return Err(JsValue::from_str(&RepairError::EmptyFile.to_string()));
    }
    let has_central_directory = bytes.windows(4).any(|w| w == b"PK\x01\x02");
    let mut entries = Vec::new();
    let mut pos = 0usize;
    let mut idx = 0usize;

    while pos + 30 <= bytes.len() && entries.len() < 512 {
        if &bytes[pos..pos + 4] == b"PK\x03\x04" {
            let flags = u16::from_le_bytes([bytes[pos + 6], bytes[pos + 7]]);
            let method = u16::from_le_bytes([bytes[pos + 8], bytes[pos + 9]]);
            let crc_expected = u32::from_le_bytes([bytes[pos + 14], bytes[pos + 15], bytes[pos + 16], bytes[pos + 17]]);
            let comp_size = u32::from_le_bytes([bytes[pos + 18], bytes[pos + 19], bytes[pos + 20], bytes[pos + 21]]) as usize;
            let uncomp_size = u32::from_le_bytes([bytes[pos + 22], bytes[pos + 23], bytes[pos + 24], bytes[pos + 25]]) as usize;
            let name_len = u16::from_le_bytes([bytes[pos + 26], bytes[pos + 27]]) as usize;
            let extra_len = u16::from_le_bytes([bytes[pos + 28], bytes[pos + 29]]) as usize;
            let data_offset = pos + 30 + name_len + extra_len;

            if data_offset <= bytes.len() {
                let name = String::from_utf8_lossy(&bytes[pos + 30..pos + 30 + name_len]).to_string();
                let mut data_len = comp_size;
                if data_len == 0 && (flags & 0x0008) != 0 {
                    // Find next PK signature as bounded payload end for bit-3 data descriptor
                    let search = &bytes[data_offset..];
                    if let Some(rel) = search.windows(4).position(|w| w == b"PK\x07\x08" || w == b"PK\x03\x04" || w == b"PK\x01\x02") {
                        data_len = rel;
                    }
                }
                let in_bounds = data_offset.saturating_add(data_len) <= bytes.len();
                let extractable = in_bounds && (method == 0 || method == 8) && !name.ends_with('/') && (flags & 0x0001) == 0;
                let crc_valid = if in_bounds && method == 0 && crc_expected != 0 {
                    Some(crc32fast::hash(&bytes[data_offset..data_offset + data_len]) == crc_expected)
                } else {
                    None
                };
                entries.push(serde_json::json!({
                    "index": idx,
                    "name": name,
                    "method": method,
                    "encrypted": (flags & 0x0001) != 0,
                    "crc32Hex": format!("{crc_expected:08x}"),
                    "compressedSize": data_len,
                    "uncompressedSize": uncomp_size,
                    "headerOffset": pos,
                    "dataOffset": data_offset,
                    "dataLength": if in_bounds { data_len } else { bytes.len().saturating_sub(data_offset) },
                    "extractable": extractable,
                    "crcValid": crc_valid,
                }));
                idx += 1;
                pos = if in_bounds && data_len > 0 {
                    data_offset + data_len
                } else {
                    data_offset.max(pos + 4)
                };
                continue;
            }
        }
        pos += 1;
    }

    let payload = serde_json::json!({
        "hasCentralDirectory": has_central_directory,
        "entryCount": entries.len(),
        "entries": entries,
    });
    Ok(payload.to_string())
}

fn hex_slice(slice: &[u8]) -> String {
    slice.iter().map(|b| format!("{b:02X}")).collect::<Vec<_>>().join(" ")
}

fn ascii_slice(slice: &[u8]) -> String {
    slice
        .iter()
        .map(|&b| if (0x20..=0x7E).contains(&b) { b as char } else { '.' })
        .collect()
}

/// Runs repair in-memory and returns byte-level diff hunks between original and repaired bytes.
#[wasm_bindgen]
pub fn diff_repair_bytes(bytes: &[u8], filename_hint: Option<String>) -> Result<String, JsValue> {
    if bytes.is_empty() {
        return Err(JsValue::from_str(&RepairError::EmptyFile.to_string()));
    }
    let format = detect_format(bytes, filename_hint.as_deref());
    let outcome = dispatch_repair(format, bytes).map_err(|e| JsValue::from_str(&e.to_string()))?;
    let repaired = &outcome.data;

    let min_len = bytes.len().min(repaired.len());
    let mut hunks = Vec::new();
    let mut i = 0usize;
    while i < min_len && hunks.len() < 48 {
        if bytes[i] != repaired[i] {
            let start = i;
            while i < min_len && (i - start) < 16 && (bytes[i] != repaired[i] || (i + 1 < min_len && bytes[i + 1] != repaired[i + 1])) {
                i += 1;
            }
            let b_slice = &bytes[start..i];
            let a_slice = &repaired[start..i];
            hunks.push(serde_json::json!({
                "offset": start,
                "kind": "modified",
                "beforeHex": hex_slice(b_slice),
                "afterHex": hex_slice(a_slice),
                "asciiBefore": ascii_slice(b_slice),
                "asciiAfter": ascii_slice(a_slice),
            }));
        } else {
            i += 1;
        }
    }

    if repaired.len() > min_len && hunks.len() < 48 {
        let tail_start = min_len;
        let tail_end = (tail_start + 32).min(repaired.len());
        let a_slice = &repaired[tail_start..tail_end];
        hunks.push(serde_json::json!({
            "offset": tail_start,
            "kind": "inserted",
            "beforeHex": "",
            "afterHex": hex_slice(a_slice),
            "asciiBefore": "",
            "asciiAfter": ascii_slice(a_slice),
            "totalTailBytes": repaired.len() - min_len,
        }));
    } else if bytes.len() > min_len && hunks.len() < 48 {
        let tail_start = min_len;
        let tail_end = (tail_start + 32).min(bytes.len());
        let b_slice = &bytes[tail_start..tail_end];
        hunks.push(serde_json::json!({
            "offset": tail_start,
            "kind": "removed",
            "beforeHex": hex_slice(b_slice),
            "afterHex": "",
            "asciiBefore": ascii_slice(b_slice),
            "asciiAfter": "",
            "totalTrimmedBytes": bytes.len() - min_len,
        }));
    }

    let payload = serde_json::json!({
        "detectedFormat": format,
        "status": outcome.report.status,
        "plainSummary": outcome.report.plain_summary,
        "originalSize": bytes.len(),
        "repairedSize": repaired.len(),
        "hunks": hunks,
    });
    Ok(payload.to_string())
}

#[cfg(test)]
mod negative_regressions;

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

    #[test]
    fn inspects_png_chunks_without_modifying_bytes() {
        let mut png = vec![0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];
        png.extend_from_slice(&13u32.to_be_bytes());
        png.extend_from_slice(b"IHDR");
        png.extend_from_slice(&[0u8; 17]);
        let entries = inspect_entries(FileFormat::Png, &png);
        assert_eq!(entries.len(), 2);
        assert_eq!(entries[1]["kind"], "IHDR");
    }

    #[test]
    fn extracts_and_strips_png_text_metadata() {
        let mut png = vec![0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];
        png.extend_from_slice(&13u32.to_be_bytes());
        png.extend_from_slice(b"IHDR");
        png.extend_from_slice(&[0u8; 17]);
        let text_payload = b"Author\0TestUser";
        png.extend_from_slice(&(text_payload.len() as u32).to_be_bytes());
        png.extend_from_slice(b"tEXt");
        png.extend_from_slice(text_payload);
        png.extend_from_slice(&[0u8; 4]);
        png.extend_from_slice(&0u32.to_be_bytes());
        png.extend_from_slice(b"IEND");
        png.extend_from_slice(&[0xAE, 0x42, 0x60, 0x82]);

        let (items, count) = collect_metadata_items(FileFormat::Png, &png);
        assert_eq!(count, 1);
        assert_eq!(items[0]["tag"], "Author");
        assert_eq!(items[0]["value"], "TestUser");
    }

    #[test]
    fn stream_patch_repairs_mp4_zeroed_mdat_with_trailing_moov() {
        let mut head = Vec::new();
        head.extend_from_slice(&20u32.to_be_bytes());
        head.extend_from_slice(b"ftypisom");
        head.extend_from_slice(&[0u8; 8]);
        // mdat at offset 20 with zeroed size
        head.extend_from_slice(&0u32.to_be_bytes());
        head.extend_from_slice(b"mdat");
        head.extend_from_slice(&[0xAAu8; 32]);

        let mut tail = vec![0xBBu8; 16];
        // moov atom starts at offset 16 within tail
        tail.extend_from_slice(&16u32.to_be_bytes());
        tail.extend_from_slice(b"moov");
        tail.extend_from_slice(&[0u8; 8]);

        let total_size = 1000usize;
        let patch = compute_stream_patch(FileFormat::Mp4, &head, &tail, total_size).unwrap();
        assert_eq!(patch.report.status, RepairStatus::Repaired);
        // tail_start = 1000 - 32 = 968; moov at 968 + 16 = 984; mdat starts at 20 -> expected = 964
        let patched_mdat = u32::from_be_bytes(patch.head[20..24].try_into().unwrap());
        assert_eq!(patched_mdat, 964);
    }

    #[test]
    fn stream_patch_flags_mp4_missing_moov() {
        let mut head = Vec::new();
        head.extend_from_slice(&20u32.to_be_bytes());
        head.extend_from_slice(b"ftypisom");
        head.extend_from_slice(&[0u8; 8]);
        head.extend_from_slice(&0u32.to_be_bytes());
        head.extend_from_slice(b"mdat");
        head.extend_from_slice(&[0xAAu8; 32]);
        let tail = vec![0xBBu8; 32];

        let patch = compute_stream_patch(FileFormat::Mp4, &head, &tail, 1000).unwrap();
        assert_eq!(patch.report.status, RepairStatus::Unrecoverable);
    }

    #[test]
    fn stream_patch_ignores_false_positive_moov_bytes_in_tail() {
        let mut head = Vec::new();
        head.extend_from_slice(&20u32.to_be_bytes());
        head.extend_from_slice(b"ftypisom");
        head.extend_from_slice(&[0u8; 8]);
        head.extend_from_slice(&0u32.to_be_bytes());
        head.extend_from_slice(b"mdat");
        head.extend_from_slice(&[0xAAu8; 32]);

        // Raw "moov" bytes inside media payload with an invalid box size (9999 > remaining tail)
        let mut tail = vec![0xBBu8; 16];
        tail.extend_from_slice(&9999u32.to_be_bytes());
        tail.extend_from_slice(b"moov");
        tail.extend_from_slice(&[0xCCu8; 12]);

        let patch = compute_stream_patch(FileFormat::Mp4, &head, &tail, 1000).unwrap();
        assert_eq!(patch.report.status, RepairStatus::Unrecoverable);
        // mdat header must remain untouched (0)
        assert_eq!(u32::from_be_bytes(patch.head[20..24].try_into().unwrap()), 0);
    }

    #[test]
    fn stream_patch_treats_size_zero_mdat_with_head_moov_as_healthy() {
        let mut head = Vec::new();
        head.extend_from_slice(&20u32.to_be_bytes());
        head.extend_from_slice(b"ftypisom");
        head.extend_from_slice(&[0u8; 8]);
        // leading moov (faststart)
        head.extend_from_slice(&16u32.to_be_bytes());
        head.extend_from_slice(b"moov");
        head.extend_from_slice(&[0u8; 8]);
        // legal size-0 mdat meaning "extends to EOF"
        head.extend_from_slice(&0u32.to_be_bytes());
        head.extend_from_slice(b"mdat");
        head.extend_from_slice(&[0xAAu8; 16]);

        let patch = compute_stream_patch(FileFormat::Mp4, &head, &[], 5000).unwrap();
        assert_eq!(patch.report.status, RepairStatus::Healthy);
        assert_eq!(u32::from_be_bytes(patch.head[36..40].try_into().unwrap()), 0);
    }

    #[test]
    fn stream_patch_preserves_valid_mdat_followed_by_other_boxes() {
        let mut head = Vec::new();
        head.extend_from_slice(&20u32.to_be_bytes());
        head.extend_from_slice(b"ftypisom");
        head.extend_from_slice(&[0u8; 8]);
        // leading moov (faststart)
        head.extend_from_slice(&16u32.to_be_bytes());
        head.extend_from_slice(b"moov");
        head.extend_from_slice(&[0u8; 8]);
        // valid mdat ending before trailing udta/free box (4000 < 5000 - 36)
        head.extend_from_slice(&4000u32.to_be_bytes());
        head.extend_from_slice(b"mdat");
        head.extend_from_slice(&[0xAAu8; 16]);

        let patch = compute_stream_patch(FileFormat::Mp4, &head, &[], 5000).unwrap();
        assert_eq!(patch.report.status, RepairStatus::Healthy);
        assert_eq!(
            u32::from_be_bytes(patch.head[36..40].try_into().unwrap()),
            4000
        );
    }

    #[test]
    fn stream_patch_extreme_total_size_does_not_overflow() {
        let gif = b"GIF89a\x01\x00\x01\x00\x00\x00\x00";
        let patch = compute_stream_patch(FileFormat::Gif, gif, &[], usize::MAX).unwrap();
        assert_eq!(patch.report.repaired_size, usize::MAX);

        let pdf = b"%PDF-1.7\n1 0 obj\n<<>>\nendobj\n";
        let patch = compute_stream_patch(FileFormat::Pdf, pdf, &[], usize::MAX).unwrap();
        assert_eq!(patch.report.repaired_size, usize::MAX);
    }

    #[test]
    fn exif_ifd_expansion_bomb_is_capped() {
        // Construct a TIFF with IFD0 pointing 64 times to IFD1 (same offset) and IFD1 containing Make="X"
        let mut tiff = Vec::new();
        tiff.extend_from_slice(b"II*\0");
        tiff.extend_from_slice(&8u32.to_le_bytes()); // IFD0 at offset 8
        let ifd0_count = 64u16;
        let ifd1_off = 8 + 2 + (ifd0_count as usize) * 12 + 4;
        tiff.extend_from_slice(&ifd0_count.to_le_bytes());
        for _ in 0..ifd0_count {
            tiff.extend_from_slice(&0x8769u16.to_le_bytes()); // ExifIFDPointer
            tiff.extend_from_slice(&4u16.to_le_bytes()); // LONG
            tiff.extend_from_slice(&1u32.to_le_bytes());
            tiff.extend_from_slice(&(ifd1_off as u32).to_le_bytes());
        }
        tiff.extend_from_slice(&0u32.to_le_bytes()); // next IFD
        assert_eq!(tiff.len(), ifd1_off);
        tiff.extend_from_slice(&1u16.to_le_bytes()); // 1 entry
        tiff.extend_from_slice(&0x010Fu16.to_le_bytes()); // Make
        tiff.extend_from_slice(&2u16.to_le_bytes()); // ASCII
        tiff.extend_from_slice(&2u32.to_le_bytes());
        tiff.extend_from_slice(b"X\0\0\0");
        tiff.extend_from_slice(&0u32.to_le_bytes());

        let mut items = Vec::new();
        let mut visited = std::collections::HashSet::new();
        parse_exif_ifd(&tiff, 8, true, "Camera", false, &mut items, &mut visited, 0);
        assert_eq!(items.len(), 1, "visited-set should prevent duplicate IFD expansion");
    }

    #[test]
    fn jpeg_fill_bytes_do_not_bypass_metadata_detection_or_stripping() {
        let mut tiff = Vec::new();
        // Little-endian TIFF header with IFD0 at offset 8
        tiff.extend_from_slice(b"II");
        tiff.extend_from_slice(&42u16.to_le_bytes());
        tiff.extend_from_slice(&8u32.to_le_bytes());
        // IFD0: 1 entry (Make tag 0x010F, ASCII type 2, count 4, value "Acme")
        tiff.extend_from_slice(&1u16.to_le_bytes());
        tiff.extend_from_slice(&0x010Fu16.to_le_bytes());
        tiff.extend_from_slice(&2u16.to_le_bytes());
        tiff.extend_from_slice(&4u32.to_le_bytes());
        tiff.extend_from_slice(b"Acm\0");
        // Next IFD offset = 0
        tiff.extend_from_slice(&0u32.to_le_bytes());

        let mut app1_payload = Vec::new();
        app1_payload.extend_from_slice(b"Exif\0\0");
        app1_payload.extend_from_slice(&tiff);
        let seg_len = (app1_payload.len() + 2) as u16;

        let mut jpeg = Vec::new();
        jpeg.extend_from_slice(&[0xFF, 0xD8]); // SOI
        jpeg.extend_from_slice(&[0xFF, 0xFF, 0xE1]); // Fill byte before APP1
        jpeg.extend_from_slice(&seg_len.to_be_bytes());
        jpeg.extend_from_slice(&app1_payload);
        jpeg.extend_from_slice(&[0xFF, 0xD9]); // EOI

        let (items, strippable) = collect_metadata_items(FileFormat::Jpeg, &jpeg);
        assert_eq!(strippable, 1);
        assert!(!items.is_empty(), "expected parsed EXIF Make item");

        let (stripped, removed) = strip_metadata_bytes(FileFormat::Jpeg, &jpeg).unwrap();
        assert_eq!(removed, 1);
        assert!(!stripped.windows(4).any(|w| w == b"Exif"));
        assert!(stripped.starts_with(&[0xFF, 0xD8]));
        assert!(stripped.ends_with(&[0xFF, 0xD9]));
    }

    #[test]
    fn jpeg_seg_len_under_two_stops_safely() {
        for bad_len in [0u16, 1u16] {
            let mut jpeg = vec![0xFF, 0xD8, 0xFF, 0xE1];
            jpeg.extend_from_slice(&bad_len.to_be_bytes());
            jpeg.extend_from_slice(&[0x00; 8]);

            let (items, strippable) = collect_metadata_items(FileFormat::Jpeg, &jpeg);
            assert_eq!(strippable, 0);
            assert!(items.is_empty());

            let (stripped, removed) = strip_metadata_bytes(FileFormat::Jpeg, &jpeg).unwrap();
            assert_eq!(removed, 0);
            assert_eq!(stripped, jpeg);
        }
    }

    #[test]
    fn webp_strip_metadata_clears_vp8x_flags() {
        let mut body = Vec::new();
        // VP8X chunk: flags = 0x0C (EXIF 0x08 | XMP 0x04)
        body.extend_from_slice(b"VP8X");
        body.extend_from_slice(&10u32.to_le_bytes());
        body.extend_from_slice(&[0x0C, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
        // EXIF chunk (odd length 5 -> padded with 1 byte)
        body.extend_from_slice(b"EXIF");
        body.extend_from_slice(&5u32.to_le_bytes());
        body.extend_from_slice(b"hello\0");
        // XMP chunk
        body.extend_from_slice(b"XMP ");
        body.extend_from_slice(&4u32.to_le_bytes());
        body.extend_from_slice(b"<x/>");
        // Dummy VP8 chunk
        body.extend_from_slice(b"VP8 ");
        body.extend_from_slice(&4u32.to_le_bytes());
        body.extend_from_slice(&[1, 2, 3, 4]);

        let mut webp = Vec::new();
        webp.extend_from_slice(b"RIFF");
        webp.extend_from_slice(&((body.len() + 4) as u32).to_le_bytes());
        webp.extend_from_slice(b"WEBP");
        webp.extend_from_slice(&body);

        let (stripped, removed) = strip_metadata_bytes(FileFormat::Webp, &webp).unwrap();
        assert_eq!(removed, 2);
        assert_eq!(stripped[20] & 0x0C, 0x00, "EXIF and XMP VP8X bits must be cleared");
        assert!(!stripped.windows(4).any(|w| w == b"EXIF"));
        assert!(!stripped.windows(4).any(|w| w == b"XMP "));
        assert!(stripped.windows(4).any(|w| w == b"VP8 "));
        let riff_size = u32::from_le_bytes(stripped[4..8].try_into().unwrap()) as usize;
        assert_eq!(riff_size, stripped.len() - 8);
    }

    #[test]
    fn stream_patch_does_not_match_startxref_as_xref() {
        let head = b"%PDF-1.7\n1 0 obj\n<<>>\nendobj\n";
        let tail = b"startxref\n12345\n%%EOF\n";
        let patch = compute_stream_patch(FileFormat::Pdf, head, tail, 5000).unwrap();
        assert_eq!(patch.report.status, RepairStatus::PartiallyRepaired);
    }

    #[test]
    fn stream_patch_rejects_short_webp_and_bmp_headers() {
        assert_eq!(
            compute_stream_patch(FileFormat::Webp, b"RIFF", &[], 100)
                .unwrap()
                .report
                .status,
            RepairStatus::Unrecoverable
        );
        assert_eq!(
            compute_stream_patch(FileFormat::Bmp, b"BM1234", &[], 100)
                .unwrap()
                .report
                .status,
            RepairStatus::Unrecoverable
        );
    }

    #[test]
    fn stream_patch_ignores_zero_size_moov_bytes_in_tail() {
        let mut head = Vec::new();
        head.extend_from_slice(&20u32.to_be_bytes());
        head.extend_from_slice(b"ftypisom");
        head.extend_from_slice(&[0u8; 8]);
        head.extend_from_slice(&0u32.to_be_bytes());
        head.extend_from_slice(b"mdat");
        head.extend_from_slice(&[0xAAu8; 32]);

        let mut tail = vec![0xBBu8; 16];
        tail.extend_from_slice(&0u32.to_be_bytes());
        tail.extend_from_slice(b"moov");
        tail.extend_from_slice(&[0u8; 12]);

        let patch = compute_stream_patch(FileFormat::Mp4, &head, &tail, 1000).unwrap();
        assert_eq!(patch.report.status, RepairStatus::Unrecoverable);
        assert_eq!(u32::from_be_bytes(patch.head[20..24].try_into().unwrap()), 0);
    }
}
