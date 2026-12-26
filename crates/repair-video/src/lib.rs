use repair_core::{
    riff, FileFormat, RepairOutcome, RepairReport, RepairStatus, VerificationStatus,
};

fn build_box(tag: &[u8; 4], payload: &[u8]) -> Vec<u8> {
    let total = (8 + payload.len()) as u32;
    let mut out = Vec::with_capacity(8 + payload.len());
    out.extend_from_slice(&total.to_be_bytes());
    out.extend_from_slice(tag);
    out.extend_from_slice(payload);
    out
}

fn find_child_box<'a>(data: &'a [u8], target: &[u8; 4]) -> Option<&'a [u8]> {
    let mut pos = 0usize;
    while pos.checked_add(8).is_some_and(|e| e <= data.len()) {
        let size = u32::from_be_bytes([data[pos], data[pos + 1], data[pos + 2], data[pos + 3]]) as usize;
        let tag = &data[pos + 4..pos + 8];
        let Some(end) = pos.checked_add(size) else {
            break;
        };
        if size < 8 || end > data.len() {
            break;
        }
        if tag == target {
            return Some(&data[pos..end]);
        }
        pos = end;
    }
    None
}

fn find_all_child_boxes<'a>(data: &'a [u8], target: &[u8; 4]) -> Vec<&'a [u8]> {
    let mut out = Vec::new();
    let mut pos = 0usize;
    while pos.checked_add(8).is_some_and(|e| e <= data.len()) {
        let size = u32::from_be_bytes([data[pos], data[pos + 1], data[pos + 2], data[pos + 3]]) as usize;
        let tag = &data[pos + 4..pos + 8];
        let Some(end) = pos.checked_add(size) else {
            break;
        };
        if size < 8 || end > data.len() {
            break;
        }
        if tag == target {
            out.push(&data[pos..end]);
        }
        pos = end;
    }
    out
}

fn default_ftyp(format: FileFormat) -> Vec<u8> {
    let mut payload = Vec::with_capacity(16);
    if format == FileFormat::Mov {
        payload.extend_from_slice(b"qt  ");
        payload.extend_from_slice(&0x00000200u32.to_be_bytes());
        payload.extend_from_slice(b"qt  ");
    } else if format == FileFormat::M4a {
        payload.extend_from_slice(b"M4A ");
        payload.extend_from_slice(&0x00000200u32.to_be_bytes());
        payload.extend_from_slice(b"M4A isommp42");
    } else {
        payload.extend_from_slice(b"isom");
        payload.extend_from_slice(&0x00000200u32.to_be_bytes());
        payload.extend_from_slice(b"isomiso2avc1mp41");
    }
    build_box(b"ftyp", &payload)
}

/// A RIFF FourCC is four printable ASCII characters (letters, digits, or space).
fn is_valid_fourcc(tag: &[u8; 4]) -> bool {
    tag.iter().all(|b| b.is_ascii_alphanumeric() || *b == b' ')
}

/// Repair an AVI (RIFF/"AVI ") container by validating header/movi sizes and rebuilding `idx1`.
/// Safely refuses OpenDML (`AVIX` / > 2 GiB) files instead of writing truncated 32-bit offsets.
fn repair_avi(bytes: &[u8]) -> RepairOutcome {
    const TWO_GIB: usize = 2 * 1024 * 1024 * 1024;
    if bytes.len() < 12 {
        return RepairOutcome {
            report: RepairReport {
                detected_format: FileFormat::Avi,
                status: RepairStatus::Unrecoverable,
                verification_status: VerificationStatus::Unreadable,
                plain_summary: "AVI file is too small to contain a valid RIFF header.".to_string(),
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: vec!["AVI file is too small (< 12 bytes)".to_string()],
                actions_taken: Vec::new(),
                notes: vec!["A valid AVI file requires at least a 12-byte RIFF/AVI header.".to_string()],
                recovered_percentage: None,
            },
            data: bytes.to_vec(),
        };
    }

    if bytes.len() > TWO_GIB
        || bytes.windows(12).any(|w| &w[0..4] == b"RIFF" && &w[8..12] == b"AVIX")
    {
        return RepairOutcome {
            report: RepairReport {
                detected_format: FileFormat::Avi,
                status: RepairStatus::Unrecoverable,
                verification_status: VerificationStatus::ContainerOnly,
                plain_summary:
                    "OpenDML (AVIX / >2 GB) AVI detected — refusing safe repair to avoid corrupting 64-bit offsets."
                        .to_string(),
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: vec![
                    "OpenDML multi-RIFF (`AVIX`) or >2 GB AVI container is not safely rewriteable with 32-bit `idx1` offsets.".to_string(),
                ],
                actions_taken: Vec::new(),
                notes: vec![
                    "Use FFmpeg (`ffmpeg -i input.avi -c copy output.avi`) or VirtualDub2 on desktop to rebuild OpenDML indexes safely.".to_string(),
                ],
                recovered_percentage: None,
            },
            data: bytes.to_vec(),
        };
    }

    let mut out = bytes.to_vec();
    let (mut issues, mut actions) = riff::validate_and_fix_header(&mut out, b"AVI ", "AVI");

    // Locate the `LIST ... movi` chunk.
    let mut movi_list_pos: Option<usize> = None;
    let mut movi_type_pos: Option<usize> = None;
    let mut pos = 12usize;
    while pos + 12 <= out.len() {
        let id = &out[pos..pos + 4];
        let size = riff::read_u32_le(&out, pos + 4).unwrap_or(0) as usize;
        if id == b"LIST" && &out[pos + 8..pos + 12] == b"movi" {
            movi_list_pos = Some(pos);
            movi_type_pos = Some(pos + 8);
            break;
        }
        let Some(next) = riff::next_chunk_offset(pos + 8, size as u32) else {
            break;
        };
        if next <= pos || next > out.len() {
            break;
        }
        pos = next;
    }

    let (Some(list_pos), Some(type_pos)) = (movi_list_pos, movi_type_pos) else {
        issues.push("Missing `LIST movi` chunk inside AVI container".to_string());
        return RepairOutcome {
            report: RepairReport {
                detected_format: FileFormat::Avi,
                status: RepairStatus::Unrecoverable,
                verification_status: VerificationStatus::Unreadable,
                plain_summary: "No `LIST movi` media stream chunk was found in this AVI file.".to_string(),
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: issues,
                actions_taken: Vec::new(),
                notes: vec!["Without a `movi` stream chunk, video/audio frames cannot be indexed.".to_string()],
                recovered_percentage: None,
            },
            data: bytes.to_vec(),
        };
    };

    // Declared `movi` bounds. When the declared size fits inside the file it is trusted
    // and never shrunk, so unknown-but-valid chunks (`ix##`, `##pc`, `##tx`) cannot
    // cause a healthy file to be cut short.
    let current_movi_size = riff::read_u32_le(&out, list_pos + 4).unwrap_or(0) as usize;
    let declared_movi_end = (list_pos + 8).saturating_add(current_movi_size);
    let declared_ok = current_movi_size >= 4 && declared_movi_end <= out.len();

    // Walk movi child chunks starting after the "movi" tag and index media chunks.
    let mut idx_entries: Vec<[u8; 16]> = Vec::new();
    let mut scan = type_pos + 4;
    let mut valid_movi_end = type_pos + 4;
    let mut idx1_pos: Option<usize> = None;

    while scan + 8 <= out.len() {
        if declared_ok && scan >= declared_movi_end {
            break;
        }
        let tag = [out[scan], out[scan + 1], out[scan + 2], out[scan + 3]];
        if &tag == b"idx1" {
            idx1_pos = Some(scan);
            break;
        }
        if !is_valid_fourcc(&tag) {
            break;
        }
        let size = riff::read_u32_le(&out, scan + 4).unwrap_or(0);
        let Some(next) = riff::next_chunk_offset(scan + 8, size) else {
            break;
        };
        if next > out.len() || (declared_ok && next > declared_movi_end + 1) {
            break;
        }
        let is_media_chunk = tag[0].is_ascii_digit()
            && tag[1].is_ascii_digit()
            && matches!(&tag[2..4], b"dc" | b"db" | b"wb");
        if is_media_chunk {
            let rel_offset = (scan - type_pos) as u32;
            // AVIIF_KEYFRAME = 0x10 for the first video chunk (safe default when rebuilding).
            let flags: u32 = if &tag[2..4] == b"dc" && idx_entries.is_empty() {
                0x10
            } else {
                0x00
            };
            let mut entry = [0u8; 16];
            entry[0..4].copy_from_slice(&tag);
            entry[4..8].copy_from_slice(&flags.to_le_bytes());
            entry[8..12].copy_from_slice(&rel_offset.to_le_bytes());
            entry[12..16].copy_from_slice(&size.to_le_bytes());
            idx_entries.push(entry);
        }
        valid_movi_end = next;
        scan = next;
    }

    if declared_ok {
        // Trust the declared movi size; look for a top-level `idx1` after it.
        valid_movi_end = valid_movi_end.max(declared_movi_end).min(out.len());
        if idx1_pos.is_none() {
            let mut pos = declared_movi_end;
            while pos + 8 <= out.len() {
                let tag = [out[pos], out[pos + 1], out[pos + 2], out[pos + 3]];
                if &tag == b"idx1" {
                    idx1_pos = Some(pos);
                    break;
                }
                if !is_valid_fourcc(&tag) {
                    break;
                }
                let size = riff::read_u32_le(&out, pos + 4).unwrap_or(0);
                match riff::next_chunk_offset(pos + 8, size) {
                    Some(next) if next > pos && next <= out.len() => pos = next,
                    _ => break,
                }
            }
        }
    } else {
        // Declared size is missing or overruns the file: recalculate from the walk.
        let expected_movi_size = (valid_movi_end - (list_pos + 8)) as u32;
        riff::write_u32_le(&mut out, list_pos + 4, expected_movi_size);
        issues.push(format!(
            "`movi` LIST size mismatch (header={current_movi_size}, actual={expected_movi_size})"
        ));
        actions.push("Recalculated `movi` LIST chunk size".to_string());
    }

    // Validate existing `idx1` or rebuild if missing / truncated / corrupted.
    let expected_idx_payload = idx_entries.len() * 16;
    let movi_payload_len = valid_movi_end.saturating_sub(type_pos);
    let mut idx1_corrupt = false;
    let needs_idx_rebuild = if let Some(ipos) = idx1_pos {
        let declared_idx_size = riff::read_u32_le(&out, ipos + 4).unwrap_or(0) as usize;
        let actual_avail = out.len().saturating_sub(ipos + 8);
        if declared_idx_size < expected_idx_payload || actual_avail < declared_idx_size {
            true
        } else {
            let entry_count = declared_idx_size / 16;
            let sample_count = entry_count.min(32);
            for s in 0..sample_count {
                let eoff = ipos + 8 + s * 16;
                if eoff + 16 > out.len() {
                    idx1_corrupt = true;
                    break;
                }
                let eid = &out[eoff..eoff + 4];
                let valid_id = eid[0].is_ascii_digit()
                    && eid[1].is_ascii_digit()
                    && eid[2].is_ascii_alphabetic()
                    && eid[3].is_ascii_alphabetic();
                let entry_offset = riff::read_u32_le(&out, eoff + 8).unwrap_or(0) as usize;
                let entry_size = riff::read_u32_le(&out, eoff + 12).unwrap_or(0) as usize;
                let valid_rel = entry_offset.saturating_add(entry_size) <= movi_payload_len + 8;
                let valid_abs = entry_offset >= type_pos
                    && entry_offset.saturating_add(entry_size) <= valid_movi_end + 8;
                if !valid_id || (!valid_rel && !valid_abs) {
                    idx1_corrupt = true;
                    break;
                }
            }
            idx1_corrupt
        }
    } else {
        !idx_entries.is_empty()
    };

    if needs_idx_rebuild && !idx_entries.is_empty() {
        let had_idx = idx1_pos.is_some();
        out.truncate(valid_movi_end);
        out.extend_from_slice(b"idx1");
        out.extend_from_slice(&(expected_idx_payload as u32).to_le_bytes());
        for entry in &idx_entries {
            out.extend_from_slice(entry);
        }
        issues.push(if idx1_corrupt {
            "Corrupted `idx1` frame index entries (invalid chunk ID or out-of-bounds offset)".to_string()
        } else if had_idx {
            "Truncated or incomplete `idx1` frame index".to_string()
        } else {
            "Missing `idx1` frame index chunk".to_string()
        });
        actions.push(format!(
            "Rebuilt `idx1` index with {} media chunk entries",
            idx_entries.len()
        ));
    }

    // Re-sync top-level RIFF size if rebuilding idx1 changed total byte length.
    let final_riff_size = (out.len() - 8) as u32;
    if riff::read_u32_le(&out, 4) != Some(final_riff_size) {
        riff::write_u32_le(&mut out, 4, final_riff_size);
    }

    let status = if issues.is_empty() {
        RepairStatus::Healthy
    } else {
        RepairStatus::Repaired
    };
    let summary = if issues.is_empty() {
        format!(
            "AVI RIFF header, `movi` size, and `idx1` index ({} entries) are already valid.",
            idx_entries.len()
        )
    } else {
        let fix_word = if actions.len() == 1 { "fix" } else { "fixes" };
        format!(
            "Repaired AVI container ({} {fix_word}; {} indexed chunks).",
            actions.len(),
            idx_entries.len()
        )
    };
    if actions.is_empty() {
        actions.push("Verified AVI RIFF header, `movi` list, and `idx1` index".to_string());
    }

    RepairOutcome {
        report: RepairReport {
            detected_format: FileFormat::Avi,
            status,
            verification_status: VerificationStatus::ContainerOnly,
            plain_summary: summary,
            original_size: bytes.len(),
            repaired_size: out.len(),
            issues_found: issues,
            actions_taken: actions,
            notes: vec![
                "AVI containers are structurally repaired (RIFF/movi sizes and `idx1` index). Download and test playback in VLC or your desktop player.".to_string(),
            ],
            recovered_percentage: if idx_entries.is_empty() { None } else { Some(100.0) },
        },
        data: out,
    }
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
                valid_chain = true;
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

/// Finds the next structurally valid top-level box (`moov`, `mdat`, `free`, `wide`, `udta`, or `meta`)
/// whose box chain lands cleanly at `tail.len()`.
fn find_next_valid_top_level_box(tail: &[u8]) -> Option<usize> {
    const KNOWN_BOXES: &[[u8; 4]] = &[*b"moov", *b"mdat", *b"free", *b"wide", *b"udta", *b"meta"];
    let mut best: Option<usize> = None;
    for target in KNOWN_BOXES {
        let mut search = 0usize;
        while search + 8 <= tail.len() {
            let Some(rel) = tail[search + 4..].windows(4).position(|w| w == target) else {
                break;
            };
            let off = search + rel;
            search = off + 4;
            if best.is_some_and(|b| off >= b) {
                continue;
            }
            let mut cursor = off;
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
                    valid_chain = true;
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
                best = Some(off);
                break;
            }
        }
    }
    best
}

/// Scans forward for a valid `ftyp` box (size >= 16, printable ASCII brand) or `mdat`/`moov` box.
fn find_isobmff_start(bytes: &[u8]) -> Option<usize> {
    let mut i = 0usize;
    while i + 12 <= bytes.len() {
        let tag = &bytes[i + 4..i + 8];
        if tag == b"ftyp" && i + 16 <= bytes.len() {
            let size = u32::from_be_bytes([bytes[i], bytes[i + 1], bytes[i + 2], bytes[i + 3]]) as usize;
            let brand = &bytes[i + 8..i + 12];
            if size >= 16
                && i.saturating_add(size) <= bytes.len()
                && brand.iter().all(|b| b.is_ascii_graphic() || *b == b' ')
            {
                return Some(i);
            }
        }
        i += 1;
    }
    find_next_valid_top_level_box(bytes)
}

/// Box tags that indicate DRM / Common Encryption protected media.
const DRM_BOX_TAGS: [&str; 4] = ["encv", "enca", "sinf", "pssh"];

/// Scans a `moov` (or any box payload) for DRM/encryption boxes. Sample entries nest child
/// boxes after fixed fields, so this is a size-checked byte scan rather than a strict walk.
fn find_drm_box(data: &[u8]) -> Option<&'static str> {
    if data.len() < 8 {
        return None;
    }
    for i in 4..=data.len() - 4 {
        let tag = &data[i..i + 4];
        if let Some(found) = DRM_BOX_TAGS.iter().find(|t| t.as_bytes() == tag) {
            let size = u32::from_be_bytes([data[i - 4], data[i - 3], data[i - 2], data[i - 1]]) as usize;
            if size >= 8 && (i - 4).checked_add(size).is_some_and(|e| e <= data.len()) {
                return Some(found);
            }
        }
    }
    None
}

/// Top-level ISOBMFF boxes as `(tag, header_len, start, end)`, honouring 64-bit and to-EOF sizes.
fn top_level_boxes(data: &[u8]) -> Vec<([u8; 4], usize, usize, usize)> {
    let mut out = Vec::new();
    let mut pos = 0usize;
    while pos + 8 <= data.len() {
        let size32 = u32::from_be_bytes([data[pos], data[pos + 1], data[pos + 2], data[pos + 3]]) as usize;
        let tag = [data[pos + 4], data[pos + 5], data[pos + 6], data[pos + 7]];
        let (hdr, size) = match size32 {
            0 => (8, data.len() - pos),
            1 if pos + 16 <= data.len() => {
                let s = u64::from_be_bytes(data[pos + 8..pos + 16].try_into().unwrap_or([0; 8]));
                (16, usize::try_from(s).unwrap_or(usize::MAX))
            }
            s => (8, s),
        };
        if size < hdr || pos.saturating_add(size) > data.len() {
            break;
        }
        out.push((tag, hdr, pos, pos + size));
        pos += size;
    }
    out
}

enum SampleTableCheck {
    /// At least one track has samples and every chunk offset lands inside `mdat`.
    Verified { tracks: usize, samples: u64 },
    /// `moov` has no track with a non-zero sample count.
    NoSamples,
    /// Sample tables are present but point outside the media data.
    Inconsistent(String),
}

fn read_be_u32(b: &[u8], off: usize) -> Option<u32> {
    let s = b.get(off..off.checked_add(4)?)?;
    Some(u32::from_be_bytes([s[0], s[1], s[2], s[3]]))
}

/// Verifies `stsz`/`stz2` sample counts and `stco`/`co64` chunk offsets against `mdat` ranges.
fn verify_sample_tables(data: &[u8]) -> SampleTableCheck {
    let boxes = top_level_boxes(data);
    let mdat_ranges: Vec<(usize, usize)> = boxes
        .iter()
        .filter(|(t, ..)| t == b"mdat")
        .map(|&(_, hdr, start, end)| (start + hdr, end))
        .collect();
    let mdat_bytes: u64 = mdat_ranges.iter().map(|(s, e)| (e - s) as u64).sum();
    let Some(&(_, hdr, start, end)) = boxes.iter().find(|(t, ..)| t == b"moov") else {
        return SampleTableCheck::NoSamples;
    };
    let moov_body = &data[start + hdr..end];
    let mut tracks_with_samples = 0usize;
    let mut total_samples = 0u64;
    let mut total_sample_bytes = 0u64;
    for trak in find_all_child_boxes(moov_body, b"trak") {
        let Some(stbl) = find_child_box(&trak[8..], b"mdia")
            .and_then(|m| find_child_box(&m[8..], b"minf"))
            .and_then(|m| find_child_box(&m[8..], b"stbl"))
        else {
            continue;
        };
        let stbl = &stbl[8..];
        let (count, bytes) = if let Some(stsz) = find_child_box(stbl, b"stsz") {
            let (Some(uniform), Some(count)) = (read_be_u32(stsz, 12), read_be_u32(stsz, 16)) else {
                return SampleTableCheck::Inconsistent("truncated `stsz` box".to_string());
            };
            let bytes = if uniform != 0 {
                (uniform as u64).saturating_mul(count as u64)
            } else {
                let Some(needed) = (count as usize).checked_mul(4).and_then(|v| v.checked_add(20)) else {
                    return SampleTableCheck::Inconsistent("`stsz` sample count exceeds its table".to_string());
                };
                if stsz.len() < needed {
                    return SampleTableCheck::Inconsistent("`stsz` sample count exceeds its table".to_string());
                }
                (0..count as usize)
                    .fold(0u64, |acc, i| acc.saturating_add(read_be_u32(stsz, 20 + i * 4).unwrap_or(0) as u64))
            };
            (count, bytes)
        } else if let Some(stz2) = find_child_box(stbl, b"stz2") {
            let Some(count) = read_be_u32(stz2, 16) else {
                return SampleTableCheck::Inconsistent("truncated `stz2` box".to_string());
            };
            (count, 0)
        } else {
            (0, 0)
        };
        if count == 0 {
            continue;
        }
        let mut offsets: Vec<u64> = Vec::new();
        if let Some(stco) = find_child_box(stbl, b"stco") {
            let n = read_be_u32(stco, 12).unwrap_or(0) as usize;
            let Some(needed) = n.checked_mul(4).and_then(|v| v.checked_add(16)) else {
                return SampleTableCheck::Inconsistent("`stco` entry count exceeds its table".to_string());
            };
            if stco.len() < needed {
                return SampleTableCheck::Inconsistent("`stco` entry count exceeds its table".to_string());
            }
            offsets.extend((0..n).map(|i| read_be_u32(stco, 16 + i * 4).unwrap_or(0) as u64));
        } else if let Some(co64) = find_child_box(stbl, b"co64") {
            let n = read_be_u32(co64, 12).unwrap_or(0) as usize;
            let Some(needed) = n.checked_mul(8).and_then(|v| v.checked_add(16)) else {
                return SampleTableCheck::Inconsistent("`co64` entry count exceeds its table".to_string());
            };
            if co64.len() < needed {
                return SampleTableCheck::Inconsistent("`co64` entry count exceeds its table".to_string());
            }
            offsets.extend((0..n).map(|i| {
                let o = 16 + i * 8;
                u64::from_be_bytes(co64[o..o + 8].try_into().unwrap_or([0; 8]))
            }));
        }
        if offsets.is_empty() {
            return SampleTableCheck::Inconsistent("track has samples but no `stco`/`co64` chunk offsets".to_string());
        }
        if let Some(bad) = offsets.iter().find(|&&o| {
            !mdat_ranges
                .iter()
                .any(|&(s, e)| o >= s as u64 && o < e as u64)
        }) {
            return SampleTableCheck::Inconsistent(format!(
                "chunk offset {bad} lies outside the `mdat` media data (file is {} bytes)",
                data.len()
            ));
        }
        tracks_with_samples += 1;
        total_samples = total_samples.saturating_add(count as u64);
        total_sample_bytes = total_sample_bytes.saturating_add(bytes);
    }
    if tracks_with_samples == 0 {
        return SampleTableCheck::NoSamples;
    }
    if total_sample_bytes > mdat_bytes {
        return SampleTableCheck::Inconsistent(format!(
            "sample tables reference {total_sample_bytes} bytes but `mdat` holds only {mdat_bytes}"
        ));
    }
    SampleTableCheck::Verified {
        tracks: tracks_with_samples,
        samples: total_samples,
    }
}

fn drm_outcome(format: FileFormat, bytes: &[u8], tag: &str) -> RepairOutcome {
    RepairOutcome {
        report: RepairReport {
            detected_format: format,
            status: RepairStatus::Unrecoverable,
            verification_status: VerificationStatus::Unreadable,
            plain_summary: "This media is DRM-protected (encrypted); it was not modified.".to_string(),
            original_size: bytes.len(),
            repaired_size: bytes.len(),
            issues_found: vec![format!(
                "DRM / Common Encryption box `{tag}` found in the media index"
            )],
            actions_taken: Vec::new(),
            notes: vec!["DRM-protected (encrypted) tracks cannot be verified or repaired without the content license. Play it in the app or store it was purchased from.".to_string()],
            recovered_percentage: None,
        },
        data: bytes.to_vec(),
    }
}

/// Repair an MP4, MOV, M4A (ISO Base Media File Format), or AVI (RIFF) container.
pub fn repair_video(format: FileFormat, bytes: &[u8]) -> RepairOutcome {
    let mut outcome = repair_video_structure(format, bytes);
    if format == FileFormat::Avi || outcome.report.status == RepairStatus::Unrecoverable {
        return outcome;
    }
    let moov = top_level_boxes(&outcome.data)
        .into_iter()
        .find(|(t, ..)| t == b"moov")
        .map(|(_, hdr, s, e)| (s + hdr, e));
    if let Some(tag) = moov.and_then(|(s, e)| find_drm_box(&outcome.data[s..e])) {
        return drm_outcome(format, bytes, tag);
    }
    let fragmented = top_level_boxes(&outcome.data).iter().any(|(t, ..)| t == b"moof");
    if moov.is_none() || fragmented {
        return outcome;
    }
    let report = &mut outcome.report;
    match verify_sample_tables(&outcome.data) {
        SampleTableCheck::Verified { tracks, samples } => {
            if matches!(report.status, RepairStatus::Healthy | RepairStatus::Repaired) {
                report.verification_status = VerificationStatus::VerifiedDecodable;
                report.actions_taken.push(format!(
                    "Verified {tracks} track(s) / {samples} sample(s): `stsz` counts are non-zero and every `stco`/`co64` chunk offset lies inside `mdat`"
                ));
            }
        }
        SampleTableCheck::NoSamples => {
            report.issues_found.push("`moov` index has no track with samples (`stsz` count is 0 or missing)".to_string());
            report.notes.push(if format == FileFormat::M4a {
                "The index lists no playable samples. Upload a working reference M4A recording from the same device or app to rebuild `moov`.".to_string()
            } else {
                "The index lists no playable samples. Upload a working reference video from the same camera/app to rebuild `moov`.".to_string()
            });
            report.status = RepairStatus::PartiallyRepaired;
            report.verification_status = VerificationStatus::ContainerOnly;
            report.recovered_percentage = None;
            report.plain_summary = "Container atoms were checked, but the `moov` index lists no playable samples.".to_string();
        }
        SampleTableCheck::Inconsistent(reason) => {
            report.issues_found.push(format!("Sample table check failed: {reason}"));
            report.notes.push("The media index points outside the stored media data (often a truncated recording); playback may stop early or fail.".to_string());
            report.status = RepairStatus::PartiallyRepaired;
            report.verification_status = VerificationStatus::ContainerOnly;
            report.recovered_percentage = None;
            report.plain_summary = "Container atoms were repaired, but the sample index does not match the media data.".to_string();
        }
    }
    outcome
}

fn repair_video_structure(format: FileFormat, bytes: &[u8]) -> RepairOutcome {
    if format == FileFormat::Avi {
        return repair_avi(bytes);
    }
    if !matches!(format, FileFormat::Mp4 | FileFormat::Mov | FileFormat::M4a) {
        return RepairOutcome {
            report: RepairReport {
                detected_format: format,
                status: RepairStatus::Unrecoverable,
                verification_status: VerificationStatus::Unreadable,
                plain_summary: "This file is not a supported video/audio container format.".to_string(),
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: vec!["Not a supported video/audio container format".to_string()],
                actions_taken: Vec::new(),
                notes: vec!["Supported container formats: MP4, MOV, M4A, AVI.".to_string()],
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
    let mut out = {
        let starts_with_known = bytes.len() >= 8
            && matches!(
                &bytes[4..8],
                b"ftyp" | b"mdat" | b"moov" | b"moof" | b"free" | b"wide" | b"skip" | b"styp" | b"pdin"
            );
        if starts_with_known {
            bytes.to_vec()
        } else if let Some(box_off) = find_isobmff_start(bytes) {
            if box_off > 0 {
                issues.push(format!(
                    "Found {box_off} leading garbage byte(s) before container header"
                ));
                actions.push(format!(
                    "Stripped {box_off} leading garbage byte(s) before ISOBMFF header"
                ));
            }
            bytes[box_off..].to_vec()
        } else {
            bytes.to_vec()
        }
    };

    let mut pos = 0usize;
    let mut has_ftyp = false;
    let mut has_moov = false;
    let mut has_moof = false;
    let mut has_mdat = false;

    while pos + 8 <= out.len() {
        let size32 = u32::from_be_bytes([out[pos], out[pos + 1], out[pos + 2], out[pos + 3]]) as usize;
        let atom_type = [out[pos + 4], out[pos + 5], out[pos + 6], out[pos + 7]];

        if &atom_type == b"ftyp" {
            has_ftyp = true;
        } else if &atom_type == b"moov" {
            has_moov = true;
        } else if &atom_type == b"moof" {
            has_moof = true;
        } else if &atom_type == b"mdat" {
            has_mdat = true;
            let remaining = out.len() - pos;
            if size32 == 0 || pos.saturating_add(size32) > out.len() {
                if let Some(rel_moov) = find_trailing_moov_box(&out[pos + 8..]) {
                    let moff = pos + 8 + rel_moov;
                    let fixed_size = (moff - pos) as u32;
                    out[pos..pos + 4].copy_from_slice(&fixed_size.to_be_bytes());
                    issues.push(format!(
                        "Truncated, zeroed, or oversized `mdat` media atom size (header={size32}, actual={fixed_size} before `moov` at byte {moff})"
                    ));
                    actions.push(format!(
                        "Updated `mdat` atom size to {fixed_size} bytes so it ends before `moov`"
                    ));
                    pos = moff;
                    continue;
                }
                if let Some(rel_next) = find_next_valid_top_level_box(&out[pos + 8..]) {
                    let noff = pos + 8 + rel_next;
                    let fixed_size = (noff - pos) as u32;
                    out[pos..pos + 4].copy_from_slice(&fixed_size.to_be_bytes());
                    issues.push(format!(
                        "Oversized or zeroed `mdat` media atom size (header={size32}, actual={fixed_size} before next top-level box at byte {noff})"
                    ));
                    actions.push(format!(
                        "Updated `mdat` atom size to {fixed_size} bytes to expose trailing container boxes"
                    ));
                    pos = noff;
                    continue;
                }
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
            if let Some(rel_next) = find_next_valid_top_level_box(&out[pos + 8..]) {
                let noff = pos + 8 + rel_next;
                let fixed_size = (noff - pos) as u32;
                out[pos..pos + 4].copy_from_slice(&fixed_size.to_be_bytes());
                issues.push(format!(
                    "Zeroed `{}` box size before trailing container boxes",
                    String::from_utf8_lossy(&atom_type)
                ));
                actions.push(format!(
                    "Updated `{}` box size to {fixed_size} bytes",
                    String::from_utf8_lossy(&atom_type)
                ));
                pos = noff;
                continue;
            }
            break;
        }
        let step = if size32 == 1 && pos + 16 <= out.len() {
            let large = u64::from_be_bytes([
                out[pos + 8],
                out[pos + 9],
                out[pos + 10],
                out[pos + 11],
                out[pos + 12],
                out[pos + 13],
                out[pos + 14],
                out[pos + 15],
            ]);
            usize::try_from(large).unwrap_or(usize::MAX)
        } else {
            size32
        };
        if step < 8 || pos.saturating_add(step) > out.len() {
            if let Some(rel_next) = find_next_valid_top_level_box(&out[pos + 8..]) {
                let noff = pos + 8 + rel_next;
                let fixed_size = (noff - pos) as u32;
                out[pos..pos + 4].copy_from_slice(&fixed_size.to_be_bytes());
                issues.push(format!(
                    "Oversized `{}` box size (header={size32}, actual={fixed_size})",
                    String::from_utf8_lossy(&atom_type)
                ));
                actions.push(format!(
                    "Patched `{}` box size to {fixed_size} bytes before next top-level box",
                    String::from_utf8_lossy(&atom_type)
                ));
                pos = noff;
                continue;
            }
            break;
        }
        pos += step;
    }

    let container_label = if format == FileFormat::M4a {
        "M4A"
    } else {
        "MP4/MOV"
    };

    if !has_ftyp && (has_mdat || has_moov || has_moof) {
        issues.push("Missing `ftyp` file-type atom".to_string());
        if has_mdat && !has_moov {
            let ftyp = default_ftyp(format);
            let mut with_ftyp = Vec::with_capacity(ftyp.len() + out.len());
            with_ftyp.extend_from_slice(&ftyp);
            with_ftyp.extend_from_slice(&out);
            out = with_ftyp;
            actions.push("Restored default `ftyp` container header".to_string());
        }
    }
    if !has_moov && (has_mdat || has_moof) {
        issues.push("Missing `moov` index atom (common on interrupted recordings)".to_string());
        if format == FileFormat::M4a {
            notes.push("Without a `moov` atom, players do not know audio codec parameters, sample rate, or timestamps. Upload a working reference M4A recording from the same device or app below to rebuild `moov` locally.".to_string());
        } else {
            notes.push("Without a `moov` atom, players do not know video dimensions, codec parameters, or frame timestamps. Upload a working reference video from the same camera/app below to rebuild `moov` locally.".to_string());
        }
    }

    let status = if !has_mdat && !has_moov && !has_moof {
        issues.push("No `mdat`, `moov`, or `moof` media atoms found".to_string());
        notes.push("File only contains a container header stub with no playable media or index atoms.".to_string());
        RepairStatus::Unrecoverable
    } else if !has_moov && !has_moof {
        RepairStatus::PartiallyRepaired
    } else if issues.is_empty() {
        actions.push(format!("Verified {container_label} `ftyp`, `mdat`, and `moov` atoms"));
        notes.push(if format == FileFormat::M4a {
            "Audio container atoms are intact.".to_string()
        } else {
            "Video container atoms are intact.".to_string()
        });
        RepairStatus::Healthy
    } else {
        RepairStatus::Repaired
    };

    let (verification_status, plain_summary, recovered_percentage) = match status {
        RepairStatus::Unrecoverable => (
            VerificationStatus::Unreadable,
            format!("No valid {container_label} container atoms were found."),
            None,
        ),
        RepairStatus::PartiallyRepaired => (
            VerificationStatus::ContainerOnly,
            "Repaired media atom sizes, but the `moov` index atom is missing.".to_string(),
            None,
        ),
        RepairStatus::Healthy => (
            VerificationStatus::ContainerOnly,
            format!("{container_label} container atoms are already valid."),
            Some(100.0),
        ),
        RepairStatus::Repaired => (
            VerificationStatus::ContainerOnly,
            format!("Repaired {container_label} container atom sizes."),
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

struct ReferenceVideoTemplate<'a> {
    ftyp_box: Vec<u8>,
    mvhd_timescale: u32,
    mdhd_timescale: u32,
    tkhd_box: &'a [u8],
    hdlr_box: &'a [u8],
    vmhd_box: Option<&'a [u8]>,
    dinf_box: Option<&'a [u8]>,
    stsd_box: &'a [u8],
}

fn extract_reference_template<'a>(
    format: FileFormat,
    ref_bytes: &'a [u8],
) -> Result<ReferenceVideoTemplate<'a>, &'static str> {
    let ftyp_box = find_child_box(ref_bytes, b"ftyp")
        .map(|b| b.to_vec())
        .unwrap_or_else(|| default_ftyp(format));

    let moov = find_child_box(ref_bytes, b"moov")
        .ok_or("Reference file does not contain a valid `moov` atom.")?;
    let moov_body = &moov[8..];

    let mvhd_timescale = find_child_box(moov_body, b"mvhd")
        .and_then(|mvhd| {
            let body = &mvhd[8..];
            if body.is_empty() {
                return None;
            }
            let version = body[0];
            if version == 0 && body.len() >= 16 {
                Some(u32::from_be_bytes([body[12], body[13], body[14], body[15]]))
            } else if version == 1 && body.len() >= 24 {
                Some(u32::from_be_bytes([body[20], body[21], body[22], body[23]]))
            } else {
                None
            }
        })
        .filter(|&t| t > 0)
        .unwrap_or(1000);

    let traks = find_all_child_boxes(moov_body, b"trak");
    for trak in traks {
        let trak_body = &trak[8..];
        let Some(tkhd_box) = find_child_box(trak_body, b"tkhd") else {
            continue;
        };
        let Some(mdia) = find_child_box(trak_body, b"mdia") else {
            continue;
        };
        let mdia_body = &mdia[8..];
        let Some(hdlr_box) = find_child_box(mdia_body, b"hdlr") else {
            continue;
        };
        if hdlr_box.len() < 20 || &hdlr_box[16..20] != b"vide" {
            continue;
        }
        let mdhd_timescale = find_child_box(mdia_body, b"mdhd")
            .and_then(|mdhd| {
                let body = &mdhd[8..];
                if body.is_empty() {
                    return None;
                }
                let version = body[0];
                if version == 0 && body.len() >= 16 {
                    Some(u32::from_be_bytes([body[12], body[13], body[14], body[15]]))
                } else if version == 1 && body.len() >= 24 {
                    Some(u32::from_be_bytes([body[20], body[21], body[22], body[23]]))
                } else {
                    None
                }
            })
            .filter(|&t| t > 0)
            .unwrap_or(30_000);

        let Some(minf) = find_child_box(mdia_body, b"minf") else {
            continue;
        };
        let minf_body = &minf[8..];
        let Some(stbl) = find_child_box(minf_body, b"stbl") else {
            continue;
        };
        let Some(stsd_box) = find_child_box(&stbl[8..], b"stsd") else {
            continue;
        };

        return Ok(ReferenceVideoTemplate {
            ftyp_box,
            mvhd_timescale,
            mdhd_timescale,
            tkhd_box,
            hdlr_box,
            vmhd_box: find_child_box(minf_body, b"vmhd"),
            dinf_box: find_child_box(minf_body, b"dinf"),
            stsd_box,
        });
    }

    Err("Reference file does not contain a readable video track (`vide` + `stsd`).")
}

struct ScannedFrame {
    size: u32,
    is_keyframe: bool,
}

fn scan_avc_mdat_frames(payload: &[u8]) -> (usize, Vec<ScannedFrame>) {
    // Scan length-prefixed NAL units (4-byte BE length + NAL header)
    let mut cursor = 0usize;
    let mut first_offset = None;
    let mut frames = Vec::new();
    let mut pending_prefix_bytes = 0usize;
    let mut pending_keyframe = false;

    while cursor + 5 <= payload.len() {
        let nal_len = u32::from_be_bytes([
            payload[cursor],
            payload[cursor + 1],
            payload[cursor + 2],
            payload[cursor + 3],
        ]) as usize;
        if nal_len == 0 || nal_len > 16 * 1024 * 1024 || cursor + 4 + nal_len > payload.len() {
            break;
        }
        if first_offset.is_none() {
            first_offset = Some(cursor);
        }
        let nal_type = payload[cursor + 4] & 0x1F;
        let unit_total = 4 + nal_len;
        if matches!(nal_type, 1 | 5) {
            frames.push(ScannedFrame {
                size: (pending_prefix_bytes + unit_total) as u32,
                is_keyframe: pending_keyframe || nal_type == 5,
            });
            pending_prefix_bytes = 0;
            pending_keyframe = false;
        } else {
            pending_prefix_bytes += unit_total;
            if nal_type == 5 {
                pending_keyframe = true;
            }
        }
        cursor += unit_total;
    }

    if pending_prefix_bytes > 0 {
        if let Some(last) = frames.last_mut() {
            last.size += pending_prefix_bytes as u32;
        } else {
            frames.push(ScannedFrame {
                size: pending_prefix_bytes as u32,
                is_keyframe: true,
            });
        }
    }

    (first_offset.unwrap_or(0), frames)
}

fn find_mdat_payload(broken_bytes: &[u8]) -> Option<&[u8]> {
    let mut pos = 0usize;
    while pos.checked_add(8).is_some_and(|e| e <= broken_bytes.len()) {
        let size32 = u32::from_be_bytes([
            broken_bytes[pos],
            broken_bytes[pos + 1],
            broken_bytes[pos + 2],
            broken_bytes[pos + 3],
        ]) as usize;
        let tag = &broken_bytes[pos + 4..pos + 8];
        if tag == b"mdat" {
            let end = if size32 == 0 {
                broken_bytes.len()
            } else {
                pos.checked_add(size32)
                    .filter(|&e| e <= broken_bytes.len())
                    .unwrap_or(broken_bytes.len())
            };
            return Some(&broken_bytes[pos + 8..end]);
        }
        let Some(next) = pos.checked_add(size32) else {
            break;
        };
        if size32 < 8 || next > broken_bytes.len() {
            break;
        }
        pos = next;
    }
    None
}

fn build_mvhd(timescale: u32, duration: u32) -> Vec<u8> {
    let mut p = vec![0u8; 100];
    p[12..16].copy_from_slice(&timescale.to_be_bytes());
    p[16..20].copy_from_slice(&duration.to_be_bytes());
    p[20..24].copy_from_slice(&0x00010000u32.to_be_bytes()); // rate 1.0
    p[24..26].copy_from_slice(&0x0100u16.to_be_bytes()); // volume 1.0
    // Identity matrix
    p[36..40].copy_from_slice(&0x00010000u32.to_be_bytes());
    p[52..56].copy_from_slice(&0x00010000u32.to_be_bytes());
    p[68..72].copy_from_slice(&0x40000000u32.to_be_bytes());
    p[96..100].copy_from_slice(&2u32.to_be_bytes()); // next_track_ID
    build_box(b"mvhd", &p)
}

fn build_default_dinf() -> Vec<u8> {
    let url = build_box(b"url ", &[0, 0, 0, 1]);
    let mut dref_payload = Vec::with_capacity(8 + url.len());
    dref_payload.extend_from_slice(&[0, 0, 0, 0]);
    dref_payload.extend_from_slice(&1u32.to_be_bytes());
    dref_payload.extend_from_slice(&url);
    let dref = build_box(b"dref", &dref_payload);
    build_box(b"dinf", &dref)
}

/// Reconstructs a missing `moov` atom for a broken MP4/MOV using a healthy reference video from the same camera/app.
pub fn repair_video_with_reference(
    format: FileFormat,
    broken_bytes: &[u8],
    reference_bytes: &[u8],
) -> RepairOutcome {
    if let Some(tag) = find_child_box(reference_bytes, b"moov").and_then(|m| find_drm_box(&m[8..])) {
        let mut out = drm_outcome(format, broken_bytes, tag);
        out.report.issues_found[0] = format!("Reference video is DRM-protected (`{tag}` box); its codec setup cannot be reused");
        return out;
    }
    if let Some(tag) = find_child_box(broken_bytes, b"moov").and_then(|m| find_drm_box(&m[8..])) {
        return drm_outcome(format, broken_bytes, tag);
    }
    let template = match extract_reference_template(format, reference_bytes) {
        Ok(t) => t,
        Err(err_msg) => {
            return RepairOutcome {
                report: RepairReport {
                    detected_format: format,
                    status: RepairStatus::Unrecoverable,
                    verification_status: VerificationStatus::Unreadable,
                    plain_summary: err_msg.to_string(),
                    original_size: broken_bytes.len(),
                    repaired_size: broken_bytes.len(),
                    issues_found: vec![err_msg.to_string()],
                    actions_taken: Vec::new(),
                    notes: vec!["Please provide an intact MP4/MOV recorded with the same camera or OBS profile.".to_string()],
                    recovered_percentage: None,
                },
                data: broken_bytes.to_vec(),
            };
        }
    };

    let mdat_payload = match find_mdat_payload(broken_bytes) {
        Some(p) if !p.is_empty() => p,
        _ => {
            return RepairOutcome {
                report: RepairReport {
                    detected_format: format,
                    status: RepairStatus::Unrecoverable,
                    verification_status: VerificationStatus::Unreadable,
                    plain_summary: "No `mdat` media payload was found in the broken video.".to_string(),
                    original_size: broken_bytes.len(),
                    repaired_size: broken_bytes.len(),
                    issues_found: vec!["Missing `mdat` media payload".to_string()],
                    actions_taken: Vec::new(),
                    notes: Vec::new(),
                    recovered_percentage: None,
                },
                data: broken_bytes.to_vec(),
            };
        }
    };

    let (first_offset, frames) = scan_avc_mdat_frames(mdat_payload);
    if frames.is_empty() {
        return RepairOutcome {
            report: RepairReport {
                detected_format: format,
                status: RepairStatus::Unrecoverable,
                verification_status: VerificationStatus::Unreadable,
                plain_summary: "Could not locate valid video frame NAL units inside `mdat`.".to_string(),
                original_size: broken_bytes.len(),
                repaired_size: broken_bytes.len(),
                issues_found: vec!["No valid length-prefixed NAL frames found in `mdat`".to_string()],
                actions_taken: Vec::new(),
                notes: vec!["The media payload may be encrypted, zeroed, or not an H.264/AVC stream.".to_string()],
                recovered_percentage: None,
            },
            data: broken_bytes.to_vec(),
        };
    }

    let sample_count = frames.len() as u32;
    let sample_delta = (template.mdhd_timescale / 30).max(1);
    let mdhd_duration = sample_count.saturating_mul(sample_delta);
    let mvhd_duration = ((mdhd_duration as u64 * template.mvhd_timescale as u64)
        / template.mdhd_timescale as u64)
        .max(1) as u32;

    let mdat_box = build_box(b"mdat", mdat_payload);
    let chunk_offset = template.ftyp_box.len() + 8 + first_offset;

    // stts
    let mut stts_payload = Vec::with_capacity(16);
    stts_payload.extend_from_slice(&[0u8; 4]);
    stts_payload.extend_from_slice(&1u32.to_be_bytes());
    stts_payload.extend_from_slice(&sample_count.to_be_bytes());
    stts_payload.extend_from_slice(&sample_delta.to_be_bytes());
    let stts = build_box(b"stts", &stts_payload);

    // stss (keyframes)
    let keyframes: Vec<u32> = frames
        .iter()
        .enumerate()
        .filter_map(|(i, f)| if f.is_keyframe { Some((i + 1) as u32) } else { None })
        .collect();
    let stss = if !keyframes.is_empty() {
        let mut p = Vec::with_capacity(8 + keyframes.len() * 4);
        p.extend_from_slice(&[0u8; 4]);
        p.extend_from_slice(&(keyframes.len() as u32).to_be_bytes());
        for kf in keyframes {
            p.extend_from_slice(&kf.to_be_bytes());
        }
        Some(build_box(b"stss", &p))
    } else {
        None
    };

    // stsc (single chunk containing all samples)
    let mut stsc_payload = Vec::with_capacity(20);
    stsc_payload.extend_from_slice(&[0u8; 4]);
    stsc_payload.extend_from_slice(&1u32.to_be_bytes());
    stsc_payload.extend_from_slice(&1u32.to_be_bytes());
    stsc_payload.extend_from_slice(&sample_count.to_be_bytes());
    stsc_payload.extend_from_slice(&1u32.to_be_bytes());
    let stsc = build_box(b"stsc", &stsc_payload);

    // stsz
    let mut stsz_payload = Vec::with_capacity(12 + frames.len() * 4);
    stsz_payload.extend_from_slice(&[0u8; 4]);
    stsz_payload.extend_from_slice(&0u32.to_be_bytes());
    stsz_payload.extend_from_slice(&sample_count.to_be_bytes());
    for f in &frames {
        stsz_payload.extend_from_slice(&f.size.to_be_bytes());
    }
    let stsz = build_box(b"stsz", &stsz_payload);

    // stco / co64
    let stco = if chunk_offset <= u32::MAX as usize {
        let mut p = Vec::with_capacity(12);
        p.extend_from_slice(&[0u8; 4]);
        p.extend_from_slice(&1u32.to_be_bytes());
        p.extend_from_slice(&(chunk_offset as u32).to_be_bytes());
        build_box(b"stco", &p)
    } else {
        let mut p = Vec::with_capacity(16);
        p.extend_from_slice(&[0u8; 4]);
        p.extend_from_slice(&1u32.to_be_bytes());
        p.extend_from_slice(&(chunk_offset as u64).to_be_bytes());
        build_box(b"co64", &p)
    };

    let mut stbl_payload = Vec::new();
    stbl_payload.extend_from_slice(template.stsd_box);
    stbl_payload.extend_from_slice(&stts);
    if let Some(stss_box) = stss {
        stbl_payload.extend_from_slice(&stss_box);
    }
    stbl_payload.extend_from_slice(&stsc);
    stbl_payload.extend_from_slice(&stsz);
    stbl_payload.extend_from_slice(&stco);
    let stbl = build_box(b"stbl", &stbl_payload);

    let vmhd = template
        .vmhd_box
        .map(|b| b.to_vec())
        .unwrap_or_else(|| build_box(b"vmhd", &[0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0]));
    let dinf = template
        .dinf_box
        .map(|b| b.to_vec())
        .unwrap_or_else(build_default_dinf);

    let mut minf_payload = Vec::new();
    minf_payload.extend_from_slice(&vmhd);
    minf_payload.extend_from_slice(&dinf);
    minf_payload.extend_from_slice(&stbl);
    let minf = build_box(b"minf", &minf_payload);

    let mut mdhd_payload = vec![0u8; 24];
    mdhd_payload[12..16].copy_from_slice(&template.mdhd_timescale.to_be_bytes());
    mdhd_payload[16..20].copy_from_slice(&mdhd_duration.to_be_bytes());
    mdhd_payload[20..22].copy_from_slice(&0x55C4u16.to_be_bytes()); // "und"
    let mdhd = build_box(b"mdhd", &mdhd_payload);

    let mut mdia_payload = Vec::new();
    mdia_payload.extend_from_slice(&mdhd);
    mdia_payload.extend_from_slice(template.hdlr_box);
    mdia_payload.extend_from_slice(&minf);
    let mdia = build_box(b"mdia", &mdia_payload);

    let mut tkhd = template.tkhd_box.to_vec();
    if tkhd.len() >= 32 && tkhd[8] == 0 {
        tkhd[28..32].copy_from_slice(&mvhd_duration.to_be_bytes());
    }

    let mut trak_payload = Vec::new();
    trak_payload.extend_from_slice(&tkhd);
    trak_payload.extend_from_slice(&mdia);
    let trak = build_box(b"trak", &trak_payload);

    let mvhd = build_mvhd(template.mvhd_timescale, mvhd_duration);
    let mut moov_payload = Vec::new();
    moov_payload.extend_from_slice(&mvhd);
    moov_payload.extend_from_slice(&trak);
    let moov = build_box(b"moov", &moov_payload);

    let mut out = Vec::with_capacity(template.ftyp_box.len() + mdat_box.len() + moov.len());
    out.extend_from_slice(&template.ftyp_box);
    out.extend_from_slice(&mdat_box);
    out.extend_from_slice(&moov);

    let (status, verification_status, mut extra_issues) = match verify_sample_tables(&out) {
        SampleTableCheck::Verified { .. } => (RepairStatus::Repaired, VerificationStatus::VerifiedDecodable, Vec::new()),
        SampleTableCheck::NoSamples => (
            RepairStatus::PartiallyRepaired,
            VerificationStatus::ContainerOnly,
            vec!["Rebuilt `moov` has no samples".to_string()],
        ),
        SampleTableCheck::Inconsistent(reason) => (
            RepairStatus::PartiallyRepaired,
            VerificationStatus::ContainerOnly,
            vec![format!("Rebuilt sample table check failed: {reason}")],
        ),
    };
    let mut issues_found = vec!["Missing `moov` index atom".to_string()];
    issues_found.append(&mut extra_issues);

    RepairOutcome {
        report: RepairReport {
            detected_format: format,
            status,
            verification_status,
            plain_summary: format!(
                "Rebuilt `moov` index atom ({sample_count} video frames) using your reference video."
            ),
            original_size: broken_bytes.len(),
            repaired_size: out.len(),
            issues_found,
            actions_taken: vec![
                "Extracted codec description (`stsd`) from reference video".to_string(),
                format!("Scanned {sample_count} video frame(s) in `mdat`"),
                "Rebuilt `moov` (`mvhd`, `trak`, `stts`, `stsz`, `stsc`, `stco`)".to_string(),
            ],
            notes: vec!["Video track rebuilt locally. Browser playback check will verify decoding.".to_string()],
            recovered_percentage: Some(100.0),
        },
        data: out,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// `moov` with one track whose single chunk starts at `chunk_offset` and holds `sizes` samples.
    fn sample_moov(chunk_offset: u32, sizes: &[u32]) -> Vec<u8> {
        let full = |payload: &[u8]| {
            let mut v = vec![0u8; 4];
            v.extend_from_slice(payload);
            v
        };
        let stsd = build_box(b"stsd", &[0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 8, b'm', b'p', b'4', b'a']);
        let mut stsz_p = 0u32.to_be_bytes().to_vec();
        stsz_p.extend_from_slice(&(sizes.len() as u32).to_be_bytes());
        for sz in sizes {
            stsz_p.extend_from_slice(&sz.to_be_bytes());
        }
        let stsz = build_box(b"stsz", &full(&stsz_p));
        let mut stco_p = 1u32.to_be_bytes().to_vec();
        stco_p.extend_from_slice(&chunk_offset.to_be_bytes());
        let stco = build_box(b"stco", &full(&stco_p));
        let mut stbl_p = stsd;
        stbl_p.extend_from_slice(&stsz);
        stbl_p.extend_from_slice(&stco);
        let minf = build_box(b"minf", &build_box(b"stbl", &stbl_p));
        let mdia = build_box(b"mdia", &minf);
        let trak = build_box(b"trak", &mdia);
        let mut moov_p = build_mvhd(1000, 1000);
        moov_p.extend_from_slice(&trak);
        build_box(b"moov", &moov_p)
    }

    #[test]
    fn repairs_mp4_zeroed_mdat_size_with_moov() {
        let mut mp4 = Vec::new();
        mp4.extend_from_slice(&16u32.to_be_bytes());
        mp4.extend_from_slice(b"ftypisom");
        mp4.extend_from_slice(&[0u8; 4]);
        let moov_len = sample_moov(0, &[4]).len();
        let mdat_off = 16 + moov_len;
        mp4.extend_from_slice(&sample_moov((mdat_off + 8) as u32, &[4]));
        mp4.extend_from_slice(&0u32.to_be_bytes());
        mp4.extend_from_slice(b"mdat");
        mp4.extend_from_slice(&[1, 2, 3, 4]);

        let outcome = repair_video(FileFormat::Mp4, &mp4);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert_eq!(outcome.report.verification_status, VerificationStatus::VerifiedDecodable);
        let fixed_mdat = u32::from_be_bytes(outcome.data[mdat_off..mdat_off + 4].try_into().unwrap());
        assert_eq!(fixed_mdat, 12);
    }

    #[test]
    fn reconstructs_moov_from_reference_video() {
        // Build a minimal valid reference MP4 (ftyp + mdat + moov with vide/stsd)
        let ftyp = default_ftyp(FileFormat::Mp4);
        // Two synthetic H.264 NAL frames (IDR keyframe + P-frame)
        let mut mdat_payload = Vec::new();
        mdat_payload.extend_from_slice(&4u32.to_be_bytes());
        mdat_payload.extend_from_slice(&[0x65, 0x88, 0x84, 0x21]); // NAL type 5 (IDR)
        mdat_payload.extend_from_slice(&4u32.to_be_bytes());
        mdat_payload.extend_from_slice(&[0x41, 0x9A, 0x22, 0x11]); // NAL type 1 (slice)
        let mdat = build_box(b"mdat", &mdat_payload);

        let stsd = build_box(b"stsd", &[0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 8, b'a', b'v', b'c', b'1']);
        let stbl = build_box(b"stbl", &stsd);
        let minf = build_box(b"minf", &stbl);
        let mut hdlr_p = vec![0u8; 24];
        hdlr_p[8..12].copy_from_slice(b"vide");
        let hdlr = build_box(b"hdlr", &hdlr_p);
        let mut mdhd_p = vec![0u8; 24];
        mdhd_p[12..16].copy_from_slice(&30000u32.to_be_bytes());
        let mdhd = build_box(b"mdhd", &mdhd_p);
        let mut mdia_p = Vec::new();
        mdia_p.extend_from_slice(&mdhd);
        mdia_p.extend_from_slice(&hdlr);
        mdia_p.extend_from_slice(&minf);
        let mdia = build_box(b"mdia", &mdia_p);
        let tkhd = build_box(b"tkhd", &[0u8; 84]);
        let mut trak_p = Vec::new();
        trak_p.extend_from_slice(&tkhd);
        trak_p.extend_from_slice(&mdia);
        let trak = build_box(b"trak", &trak_p);
        let mvhd = build_mvhd(1000, 1000);
        let mut moov_p = Vec::new();
        moov_p.extend_from_slice(&mvhd);
        moov_p.extend_from_slice(&trak);
        let moov = build_box(b"moov", &moov_p);

        let mut reference = Vec::new();
        reference.extend_from_slice(&ftyp);
        reference.extend_from_slice(&mdat);
        reference.extend_from_slice(&moov);

        // Broken MP4: ftyp + truncated/zeroed mdat (no moov!)
        let mut broken = Vec::new();
        broken.extend_from_slice(&ftyp);
        broken.extend_from_slice(&0u32.to_be_bytes());
        broken.extend_from_slice(b"mdat");
        broken.extend_from_slice(&mdat_payload);

        let outcome = repair_video_with_reference(FileFormat::Mp4, &broken, &reference);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert_eq!(outcome.report.verification_status, VerificationStatus::VerifiedDecodable);

        // A DRM-protected reference must be refused rather than reused.
        let mut drm_reference = reference.clone();
        let pos = drm_reference.windows(4).rposition(|w| w == b"avc1").unwrap(); // stsd entry, not the ftyp brand
        drm_reference[pos..pos + 4].copy_from_slice(b"encv");
        let refused = repair_video_with_reference(FileFormat::Mp4, &broken, &drm_reference);
        assert_eq!(refused.report.status, RepairStatus::Unrecoverable);
        assert!(find_child_box(&outcome.data, b"moov").is_some());
        assert!(outcome.report.plain_summary.contains("2 video frames"));
    }

    fn build_sample_avi(include_idx1: bool) -> Vec<u8> {
        let mut movi_body = Vec::new();
        movi_body.extend_from_slice(b"movi");
        // Video chunk 00dc (4 bytes)
        movi_body.extend_from_slice(b"00dc");
        movi_body.extend_from_slice(&4u32.to_le_bytes());
        movi_body.extend_from_slice(&[0x11, 0x22, 0x33, 0x44]);
        // Audio chunk 01wb (3 bytes -> padded to 4 bytes!)
        movi_body.extend_from_slice(b"01wb");
        movi_body.extend_from_slice(&3u32.to_le_bytes());
        movi_body.extend_from_slice(&[0xAA, 0xBB, 0xCC, 0x00]);

        let mut avi = Vec::new();
        avi.extend_from_slice(b"RIFF");
        avi.extend_from_slice(&0u32.to_le_bytes()); // patched below
        avi.extend_from_slice(b"AVI ");
        avi.extend_from_slice(b"LIST");
        avi.extend_from_slice(&(movi_body.len() as u32).to_le_bytes());
        avi.extend_from_slice(&movi_body);
        if include_idx1 {
            avi.extend_from_slice(b"idx1");
            avi.extend_from_slice(&32u32.to_le_bytes());
            // entry 1: 00dc
            avi.extend_from_slice(b"00dc");
            avi.extend_from_slice(&0x10u32.to_le_bytes());
            avi.extend_from_slice(&4u32.to_le_bytes());
            avi.extend_from_slice(&4u32.to_le_bytes());
            // entry 2: 01wb
            avi.extend_from_slice(b"01wb");
            avi.extend_from_slice(&0u32.to_le_bytes());
            avi.extend_from_slice(&16u32.to_le_bytes());
            avi.extend_from_slice(&3u32.to_le_bytes());
        }
        let sz = (avi.len() - 8) as u32;
        avi[4..8].copy_from_slice(&sz.to_le_bytes());
        avi
    }

    #[test]
    fn healthy_avi_stays_unchanged() {
        let healthy = build_sample_avi(true);
        let outcome = repair_video(FileFormat::Avi, &healthy);
        assert_eq!(outcome.report.status, RepairStatus::Healthy);
        assert_eq!(outcome.data, healthy);
    }

    #[test]
    fn repairs_avi_missing_idx1_and_wrong_sizes() {
        let mut broken = build_sample_avi(false);
        broken[4..8].copy_from_slice(&0u32.to_le_bytes()); // wrong RIFF size
        broken[16..20].copy_from_slice(&999u32.to_le_bytes()); // wrong movi size
        let outcome = repair_video(FileFormat::Avi, &broken);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert!(outcome.data.windows(4).any(|w| w == b"idx1"));
        assert_eq!(
            riff::read_u32_le(&outcome.data, 4).unwrap() as usize,
            outcome.data.len() - 8
        );
    }

    fn build_avi_with_extra_chunks(include_idx1: bool) -> Vec<u8> {
        let mut movi = Vec::new();
        movi.extend_from_slice(b"movi");
        // OpenDML standard index chunk inside movi (common in FFmpeg/camera output).
        movi.extend_from_slice(b"ix00");
        movi.extend_from_slice(&8u32.to_le_bytes());
        movi.extend_from_slice(&[0u8; 8]);
        for _ in 0..3 {
            movi.extend_from_slice(b"00dc");
            movi.extend_from_slice(&4u32.to_le_bytes());
            movi.extend_from_slice(&[1, 2, 3, 4]);
        }
        // Subtitle/text chunk.
        movi.extend_from_slice(b"02tx");
        movi.extend_from_slice(&2u32.to_le_bytes());
        movi.extend_from_slice(b"hi");

        let mut avi = Vec::new();
        avi.extend_from_slice(b"RIFF");
        avi.extend_from_slice(&0u32.to_le_bytes());
        avi.extend_from_slice(b"AVI ");
        avi.extend_from_slice(b"LIST");
        avi.extend_from_slice(&(movi.len() as u32).to_le_bytes());
        avi.extend_from_slice(&movi);
        if include_idx1 {
            avi.extend_from_slice(b"idx1");
            avi.extend_from_slice(&48u32.to_le_bytes());
            for i in 0..3u32 {
                avi.extend_from_slice(b"00dc");
                avi.extend_from_slice(&0x10u32.to_le_bytes());
                avi.extend_from_slice(&(20 + i * 12).to_le_bytes());
                avi.extend_from_slice(&4u32.to_le_bytes());
            }
        }
        let sz = (avi.len() - 8) as u32;
        avi[4..8].copy_from_slice(&sz.to_le_bytes());
        avi
    }

    #[test]
    fn healthy_avi_with_ix00_and_text_chunks_stays_byte_identical() {
        let healthy = build_avi_with_extra_chunks(true);
        let outcome = repair_video(FileFormat::Avi, &healthy);
        assert_eq!(outcome.report.status, RepairStatus::Healthy);
        assert_eq!(outcome.data, healthy);
    }

    #[test]
    fn rebuilds_idx1_without_shrinking_movi_with_ix00() {
        let broken = build_avi_with_extra_chunks(false);
        let movi_size_before = riff::read_u32_le(&broken, 16).unwrap();
        let outcome = repair_video(FileFormat::Avi, &broken);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert_eq!(riff::read_u32_le(&outcome.data, 16).unwrap(), movi_size_before);
        // movi payload is untouched; only idx1 (3 video entries) is appended.
        assert_eq!(&outcome.data[..broken.len()], &{
            let mut b = broken.clone();
            let sz = (b.len() + 8 + 48 - 8) as u32;
            b[4..8].copy_from_slice(&sz.to_le_bytes());
            b
        }[..]);
        assert_eq!(outcome.data.len(), broken.len() + 8 + 48);
    }

    #[test]
    fn refuses_opendml_avix_safely() {
        let mut avix = build_sample_avi(true);
        avix.extend_from_slice(b"RIFF\x04\x00\x00\x00AVIX");
        let outcome = repair_video(FileFormat::Avi, &avix);
        assert_eq!(outcome.report.status, RepairStatus::Unrecoverable);
        assert_eq!(outcome.data, avix);
    }

    #[test]
    fn healthy_and_damaged_m4a_repair() {
        let ftyp = default_ftyp(FileFormat::M4a);
        let mdat = build_box(b"mdat", &[1, 2, 3, 4, 5, 6, 7, 8]);
        let moov_len = sample_moov(0, &[8]).len();
        let moov = sample_moov((ftyp.len() + moov_len + 8) as u32, &[8]);
        let mut healthy = Vec::new();
        healthy.extend_from_slice(&ftyp);
        healthy.extend_from_slice(&moov);
        healthy.extend_from_slice(&mdat);
        let ok = repair_video(FileFormat::M4a, &healthy);
        assert_eq!(ok.report.status, RepairStatus::Healthy);
        assert_eq!(ok.data, healthy);

        let mut bad = Vec::new();
        bad.extend_from_slice(&ftyp);
        bad.extend_from_slice(&moov);
        bad.extend_from_slice(&0u32.to_be_bytes()); // zeroed mdat size
        bad.extend_from_slice(b"mdat");
        bad.extend_from_slice(&[1, 2, 3, 4, 5, 6, 7, 8]);
        let fixed = repair_video(FileFormat::M4a, &bad);
        assert_eq!(fixed.report.detected_format, FileFormat::M4a);
        assert_eq!(fixed.report.status, RepairStatus::Repaired);

        let mut missing_moov = Vec::new();
        missing_moov.extend_from_slice(&ftyp);
        missing_moov.extend_from_slice(&mdat);
        let fixed2 = repair_video(FileFormat::M4a, &missing_moov);
        assert_eq!(fixed2.report.detected_format, FileFormat::M4a);
        assert_eq!(fixed2.report.status, RepairStatus::PartiallyRepaired);
        assert!(fixed2.report.notes.iter().any(|n| n.contains("reference M4A")));
        assert!(!fixed2.report.notes.iter().any(|n| n.contains("video dimensions")));
    }

    #[test]
    fn zeroed_mdat_before_trailing_moov_does_not_swallow_moov() {
        for format in [FileFormat::Mp4, FileFormat::M4a] {
            let ftyp = default_ftyp(format);
            let mut payload = vec![0xAAu8; 32];
            // Embed fake "moov" bytes inside mdat payload to make sure we don't get fooled.
            payload[10..14].copy_from_slice(b"moov");
            let mut data = Vec::new();
            data.extend_from_slice(&ftyp);
            let mdat_offset = data.len();
            data.extend_from_slice(&0u32.to_be_bytes()); // zeroed mdat size
            data.extend_from_slice(b"mdat");
            data.extend_from_slice(&payload);
            let moov_offset = data.len();
            let moov = sample_moov((mdat_offset + 8) as u32, &[32]);
            data.extend_from_slice(&moov);

            let outcome = repair_video(format, &data);
            assert_eq!(outcome.report.status, RepairStatus::Repaired);
            assert!(!outcome.report.issues_found.iter().any(|i| i.contains("Missing `moov`")));
            let patched_mdat_size = u32::from_be_bytes([
                outcome.data[mdat_offset],
                outcome.data[mdat_offset + 1],
                outcome.data[mdat_offset + 2],
                outcome.data[mdat_offset + 3],
            ]) as usize;
            assert_eq!(patched_mdat_size, moov_offset - mdat_offset);
            assert_eq!(&outcome.data[moov_offset + 4..moov_offset + 8], b"moov");
        }
    }

    #[test]
    fn rejects_mp4_ftyp_only_stub_as_unrecoverable() {
        let ftyp = default_ftyp(FileFormat::Mp4);
        let outcome = repair_video(FileFormat::Mp4, &ftyp);
        assert_eq!(outcome.report.status, RepairStatus::Unrecoverable);
    }

    #[test]
    fn strips_leading_garbage_and_patches_oversized_mdat_before_moov() {
        let ftyp = default_ftyp(FileFormat::Mp4);
        let payload = vec![0x55u8; 24];
        // Chunk offsets refer to the repaired file, after the leading garbage is stripped.
        let moov = sample_moov((ftyp.len() + 8) as u32, &[24]);
        let mut data = b"UNALIGNED_GARBAGE_BYTES".to_vec();
        data.extend_from_slice(&ftyp);
        let mdat_rel_off = ftyp.len();
        data.extend_from_slice(&0xFFFFFFFFu32.to_be_bytes()); // oversized mdat size
        data.extend_from_slice(b"mdat");
        data.extend_from_slice(&payload);
        data.extend_from_slice(&moov);

        let outcome = repair_video(FileFormat::Mp4, &data);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert_eq!(&outcome.data[4..8], b"ftyp");
        let patched_mdat = u32::from_be_bytes(
            outcome.data[mdat_rel_off..mdat_rel_off + 4].try_into().unwrap(),
        ) as usize;
        assert_eq!(patched_mdat, 8 + payload.len());
    }

    #[test]
    fn rebuilds_avi_with_corrupted_idx1_entries() {
        let mut avi = build_sample_avi(true);
        // Corrupt the first idx1 entry chunk ID and offset
        let ipos = avi.windows(4).rposition(|w| w == b"idx1").unwrap();
        avi[ipos + 8..ipos + 12].copy_from_slice(b"XXXX");
        avi[ipos + 16..ipos + 20].copy_from_slice(&0x7FFF_FFFFu32.to_le_bytes());

        let outcome = repair_video(FileFormat::Avi, &avi);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert!(outcome.report.issues_found.iter().any(|i| i.contains("Corrupted `idx1`")));
        let new_ipos = outcome.data.windows(4).rposition(|w| w == b"idx1").unwrap();
        assert_eq!(&outcome.data[new_ipos + 8..new_ipos + 12], b"00dc");
    }

    #[test]
    fn rejects_noise_and_zeros_for_all_video_formats() {
        let zeros = vec![0u8; 4096];
        let mut state = 0x9E37_79B9_7F4A_7C15u64;
        let noise: Vec<u8> = (0..4096)
            .map(|_| {
                state ^= state << 13;
                state ^= state >> 7;
                state ^= state << 17;
                (state & 0xFF) as u8
            })
            .collect();

        for fmt in [
            FileFormat::Mp4,
            FileFormat::Mov,
            FileFormat::M4a,
            FileFormat::Avi,
        ] {
            for (label, input) in [("zeros", &zeros), ("noise", &noise)] {
                let outcome = repair_video(fmt, input);
                assert_eq!(
                    outcome.report.status,
                    RepairStatus::Unrecoverable,
                    "expected Unrecoverable for {fmt:?} on 4 KB {label}, got {:?}",
                    outcome.report.status
                );
            }
        }
    }

    #[test]
    fn mp4_index_without_samples_or_with_out_of_range_offsets_is_not_repaired() {
        let ftyp = default_ftyp(FileFormat::Mp4);
        // moov with only mvhd (no track): index lists nothing playable.
        let mut no_samples = ftyp.clone();
        no_samples.extend_from_slice(&build_box(b"moov", &build_mvhd(1000, 1000)));
        no_samples.extend_from_slice(&build_box(b"mdat", &[1, 2, 3, 4]));
        assert_eq!(repair_video(FileFormat::Mp4, &no_samples).report.status, RepairStatus::PartiallyRepaired);

        // Chunk offset pointing far past the end of the file (truncated recording).
        let mut out_of_range = ftyp.clone();
        out_of_range.extend_from_slice(&sample_moov(1_000_000, &[4]));
        out_of_range.extend_from_slice(&build_box(b"mdat", &[1, 2, 3, 4]));
        let out = repair_video(FileFormat::Mp4, &out_of_range);
        assert_eq!(out.report.status, RepairStatus::PartiallyRepaired);
        assert!(out.report.issues_found.iter().any(|i| i.contains("outside")));
    }

    #[test]
    fn drm_protected_mp4_is_flagged_not_repaired() {
        let ftyp = default_ftyp(FileFormat::Mp4);
        let moov_len = sample_moov(0, &[4]).len();
        let mut moov = sample_moov((ftyp.len() + moov_len + 8) as u32, &[4]);
        // Swap the sample entry fourcc to `encv` (protected video) and add a `pssh` box.
        let pos = moov.windows(4).position(|w| w == b"mp4a").unwrap();
        moov[pos..pos + 4].copy_from_slice(b"encv");
        let mut healthy = ftyp.clone();
        healthy.extend_from_slice(&moov);
        healthy.extend_from_slice(&build_box(b"mdat", &[1, 2, 3, 4]));
        let out = repair_video(FileFormat::Mp4, &healthy);
        assert_eq!(out.report.status, RepairStatus::Unrecoverable);
        assert!(out.report.notes.iter().any(|n| n.contains("DRM")));
        assert_eq!(out.data, healthy);

        // A zeroed mdat size (normally Repaired) must still not be claimed repaired.
        let mut damaged = ftyp.clone();
        damaged.extend_from_slice(&moov);
        damaged.extend_from_slice(&0u32.to_be_bytes());
        damaged.extend_from_slice(b"mdat");
        damaged.extend_from_slice(&[1, 2, 3, 4]);
        assert_eq!(repair_video(FileFormat::Mp4, &damaged).report.status, RepairStatus::Unrecoverable);
    }
}
