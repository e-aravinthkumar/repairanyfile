use repair_core::{
    FileFormat, RepairOutcome, RepairReport, RepairStatus, VerificationStatus,
    is_high_entropy_sample,
};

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

/// Parse and repair an HEIC/HEIF (ISOBMFF) image container without treating it as MP4 `moov`.
/// Validates `ftyp` + top-level/meta boxes (`meta`, `hdlr`, `pitm`, `iinf`, `iloc`, `idat`, `mdat`),
/// repairs bad box sizes, clamps out-of-bounds `iloc` offsets, and strips trailing garbage.
fn repair_heic(bytes: &[u8]) -> RepairOutcome {
    if bytes.len() < 12 || &bytes[4..8] != b"ftyp" {
        return RepairOutcome {
            report: RepairReport {
                detected_format: FileFormat::Heic,
                status: RepairStatus::Unrecoverable,
                verification_status: VerificationStatus::Unreadable,
                plain_summary: "HEIC file is missing a valid ISOBMFF `ftyp` header.".to_string(),
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: vec!["Missing or corrupted HEIC `ftyp` box header".to_string()],
                actions_taken: Vec::new(),
                notes: vec![
                    "HEIC/HEIF files must start with an `ftyp` box (`heic`, `heix`, `mif1`, or `msf1`).".to_string(),
                ],
                recovered_percentage: None,
            },
            data: bytes.to_vec(),
        };
    }

    let mut out = bytes.to_vec();
    let mut issues = Vec::new();
    let mut actions = Vec::new();
    let mut found_meta = false;
    let mut found_mdat_or_idat = false;
    let mut meta_children: Vec<String> = Vec::new();
    // Bytes the `iloc` extents declare vs. bytes actually present in the file.
    let mut iloc_declared: u64 = 0;
    let mut iloc_present: u64 = 0;
    let mut extents_clamped = 0usize;
    // `mdat` bytes declared by its header vs. bytes present after truncation.
    let mut mdat_declared: u64 = 0;
    let mut mdat_present: u64 = 0;

    let is_known_top = |tag: &[u8]| {
        matches!(
            tag,
            b"ftyp" | b"meta" | b"mdat" | b"free" | b"skip" | b"uuid" | b"jumb" | b"moov"
        )
    };

    let mut pos = 0usize;
    let mut last_valid_end = 0usize;
    while pos + 8 <= out.len() {
        let raw_size = u32::from_be_bytes([out[pos], out[pos + 1], out[pos + 2], out[pos + 3]]) as usize;
        let tag = [out[pos + 4], out[pos + 5], out[pos + 6], out[pos + 7]];
        if !is_known_top(&tag) {
            break;
        }

        let box_size = if raw_size == 1 && pos + 16 <= out.len() {
            let large = u64::from_be_bytes([
                out[pos + 8], out[pos + 9], out[pos + 10], out[pos + 11],
                out[pos + 12], out[pos + 13], out[pos + 14], out[pos + 15],
            ]);
            let rem = (out.len() - pos) as u64;
            if large < 16 || large > rem {
                if &tag == b"mdat" && large > rem {
                    mdat_declared += large;
                    mdat_present += rem;
                }
                out[pos + 8..pos + 16].copy_from_slice(&rem.to_be_bytes());
                let tag_str = String::from_utf8_lossy(&tag);
                issues.push(format!(
                    "Invalid 64-bit `{tag_str}` box largesize (header={large}, clamped={rem})"
                ));
                actions.push(format!("Repaired 64-bit `{tag_str}` box size to {rem} bytes"));
                out.len() - pos
            } else {
                large as usize
            }
        } else if raw_size == 0 || raw_size < 8 || pos.saturating_add(raw_size) > out.len() {
            let fixed = out.len() - pos;
            if &tag == b"mdat" && raw_size >= 8 && pos.saturating_add(raw_size) > out.len() {
                // The header promised more media data than the file holds: it was cut off.
                mdat_declared += raw_size as u64;
                mdat_present += fixed as u64;
            }
            out[pos..pos + 4].copy_from_slice(&(fixed as u32).to_be_bytes());
            let tag_str = String::from_utf8_lossy(&tag);
            issues.push(format!(
                "Invalid `{tag_str}` box size (header={raw_size}, clamped={fixed})"
            ));
            actions.push(format!("Repaired `{tag_str}` box size to {fixed} bytes"));
            fixed
        } else {
            raw_size
        };

        if &tag == b"meta" {
            found_meta = true;
            // FullBox: 8-byte header + 4-byte version/flags, then child boxes.
            let mut mpos = pos + 12;
            let meta_end = pos + box_size;
            while mpos + 8 <= meta_end {
                let mraw = u32::from_be_bytes([
                    out[mpos],
                    out[mpos + 1],
                    out[mpos + 2],
                    out[mpos + 3],
                ]) as usize;
                let mtag = [out[mpos + 4], out[mpos + 5], out[mpos + 6], out[mpos + 7]];
                let msize = if mraw == 1 && mpos + 16 <= meta_end {
                    let mlarge = u64::from_be_bytes([
                        out[mpos + 8], out[mpos + 9], out[mpos + 10], out[mpos + 11],
                        out[mpos + 12], out[mpos + 13], out[mpos + 14], out[mpos + 15],
                    ]);
                    let mrem = (meta_end - mpos) as u64;
                    if mlarge < 16 || mlarge > mrem {
                        out[mpos + 8..mpos + 16].copy_from_slice(&mrem.to_be_bytes());
                        let t = String::from_utf8_lossy(&mtag);
                        issues.push(format!("Invalid 64-bit meta child `{t}` box size ({mlarge} -> {mrem})"));
                        actions.push(format!("Repaired 64-bit `{t}` box size inside `meta`"));
                        meta_end - mpos
                    } else {
                        mlarge as usize
                    }
                } else if mraw == 0 || mraw < 8 || mpos.saturating_add(mraw) > meta_end {
                    let fixed = meta_end - mpos;
                    out[mpos..mpos + 4].copy_from_slice(&(fixed as u32).to_be_bytes());
                    let t = String::from_utf8_lossy(&mtag);
                    issues.push(format!("Invalid meta child `{t}` box size ({mraw} -> {fixed})"));
                    actions.push(format!("Repaired `{t}` box size inside `meta`"));
                    fixed
                } else {
                    mraw
                };
                if matches!(&mtag, b"hdlr" | b"pitm" | b"iinf" | b"iloc" | b"idat" | b"iprp") {
                    meta_children.push(String::from_utf8_lossy(&mtag).to_string());
                }
                if &mtag == b"idat" {
                    found_mdat_or_idat = true;
                }
                if &mtag == b"iloc" && msize >= 16 {
                    let version = out[mpos + 8];
                    let sizes_byte0 = out[mpos + 12];
                    let sizes_byte1 = out[mpos + 13];
                    let offset_size = ((sizes_byte0 >> 4) & 0x0F) as usize;
                    let length_size = (sizes_byte0 & 0x0F) as usize;
                    let base_offset_size = ((sizes_byte1 >> 4) & 0x0F) as usize;
                    let index_size = if version == 1 || version == 2 {
                        (sizes_byte1 & 0x0F) as usize
                    } else {
                        0
                    };
                    let (item_count, mut cur) = if version < 2 {
                        (
                            u16::from_be_bytes([out[mpos + 14], out[mpos + 15]]) as usize,
                            mpos + 16,
                        )
                    } else if msize >= 18 {
                        (
                            u32::from_be_bytes([
                                out[mpos + 14],
                                out[mpos + 15],
                                out[mpos + 16],
                                out[mpos + 17],
                            ]) as usize,
                            mpos + 18,
                        )
                    } else {
                        (0, meta_end)
                    };
                    let file_len = out.len() as u64;
                    let iloc_end = mpos + msize;
                    let extent_step = index_size.saturating_add(offset_size).saturating_add(length_size);
                    let mut clamped = 0usize;
                    let id_bytes = if version < 2 { 2 } else { 4 };
                    let min_item_bytes = id_bytes
                        + if version == 1 || version == 2 { 2 } else { 0 }
                        + 2
                        + base_offset_size
                        + 2;
                    let max_possible_items = iloc_end.saturating_sub(cur) / min_item_bytes.max(1);
                    let bounded_items = item_count.min(max_possible_items);
                    for _ in 0..bounded_items {
                        if cur + id_bytes > iloc_end {
                            break;
                        }
                        cur += id_bytes;
                        if version == 1 || version == 2 {
                            if cur + 2 > iloc_end {
                                break;
                            }
                            cur += 2; // construction_method
                        }
                        if cur + 2 + base_offset_size + 2 > iloc_end {
                            break;
                        }
                        cur += 2; // data_reference_index
                        let base_off_pos = cur;
                        let base_offset = match base_offset_size {
                            4 => u32::from_be_bytes([
                                out[base_off_pos],
                                out[base_off_pos + 1],
                                out[base_off_pos + 2],
                                out[base_off_pos + 3],
                            ]) as u64,
                            _ => 0,
                        };
                        cur += base_offset_size;
                        let extent_count = u16::from_be_bytes([out[cur], out[cur + 1]]) as usize;
                        cur += 2;
                        if extent_step == 0 {
                            continue;
                        }
                        let max_possible_extents = iloc_end.saturating_sub(cur) / extent_step;
                        let bounded_extents = extent_count.min(max_possible_extents);
                        for _ in 0..bounded_extents {
                            cur += index_size;
                            if cur + offset_size + length_size > iloc_end {
                                break;
                            }
                            let orig_off = if offset_size == 4 {
                                u32::from_be_bytes([
                                    out[cur],
                                    out[cur + 1],
                                    out[cur + 2],
                                    out[cur + 3],
                                ]) as u64
                            } else {
                                0
                            };
                            if offset_size == 4 {
                                let ext_off = u32::from_be_bytes([
                                    out[cur],
                                    out[cur + 1],
                                    out[cur + 2],
                                    out[cur + 3],
                                ]) as u64;
                                if base_offset.saturating_add(ext_off) > file_len {
                                    let safe_off = file_len.saturating_sub(base_offset) as u32;
                                    out[cur..cur + 4].copy_from_slice(&safe_off.to_be_bytes());
                                    clamped += 1;
                                }
                            }
                            let eff_off = if offset_size == 4 {
                                u32::from_be_bytes([
                                    out[cur],
                                    out[cur + 1],
                                    out[cur + 2],
                                    out[cur + 3],
                                ]) as u64
                            } else {
                                0
                            };
                            cur += offset_size;
                            if length_size == 4 {
                                let ext_len = u32::from_be_bytes([
                                    out[cur],
                                    out[cur + 1],
                                    out[cur + 2],
                                    out[cur + 3],
                                ]) as u64;
                                let start = base_offset.saturating_add(eff_off);
                                let orig_start = base_offset.saturating_add(orig_off);
                                if ext_len > 0 {
                                    iloc_declared += ext_len;
                                    iloc_present += file_len
                                        .saturating_sub(orig_start.min(file_len))
                                        .min(ext_len);
                                }
                                if start.saturating_add(ext_len) > file_len {
                                    let safe_len = file_len.saturating_sub(start) as u32;
                                    out[cur..cur + 4].copy_from_slice(&safe_len.to_be_bytes());
                                    clamped += 1;
                                }
                            }
                            cur += length_size;
                        }
                    }
                    extents_clamped += clamped;
                    if clamped > 0 {
                        issues.push(format!(
                            "Found {clamped} out-of-bounds `iloc` offset/length value(s)"
                        ));
                        actions.push(format!(
                            "Clamped {clamped} `iloc` extent value(s) to container bounds"
                        ));
                    }
                }
                mpos += msize;
            }
        } else if &tag == b"mdat" {
            found_mdat_or_idat = true;
        }

        pos += box_size;
        last_valid_end = pos;
    }

    if last_valid_end > 0 && last_valid_end < out.len() {
        let trailing = out.len() - last_valid_end;
        out.truncate(last_valid_end);
        issues.push(format!("Removed {trailing} trailing garbage byte(s) after last ISOBMFF box"));
        actions.push(format!("Stripped {trailing} trailing byte(s)"));
    }

    if !found_meta {
        issues.push("Missing `meta` metadata box in HEIC container".to_string());
    }
    if !found_mdat_or_idat {
        issues.push("Missing `mdat` or `idat` image data box in HEIC container".to_string());
    }

    // How much of the image data is really there. Prefer the `iloc` accounting (it names
    // exactly the bytes each image item needs); fall back to the `mdat` header otherwise.
    let data_missing = extents_clamped > 0 || mdat_present < mdat_declared;
    let present_pct: Option<f32> = if iloc_declared > 0 && iloc_present < iloc_declared {
        Some((iloc_present as f64 / iloc_declared as f64 * 100.0) as f32)
    } else if mdat_declared > 0 && mdat_present < mdat_declared {
        Some((mdat_present as f64 / mdat_declared as f64 * 100.0) as f32)
    } else if data_missing {
        Some(0.0)
    } else {
        None
    };
    let mut notes = Vec::new();
    if data_missing {
        if mdat_present < mdat_declared {
            issues.push(format!(
                "`mdat` media box is truncated ({mdat_present} of {mdat_declared} declared bytes present)"
            ));
        }
        if iloc_declared > 0 && iloc_present < iloc_declared {
            issues.push(format!(
                "Image items reference {iloc_declared} bytes but only {iloc_present} are present in the file"
            ));
        }
        notes.push("The file was cut off inside the image data. Missing compressed tiles cannot be reconstructed, so the photo may open with grey or missing areas, or some viewers may refuse it.".to_string());
    }

    let status = if issues.is_empty() {
        RepairStatus::Healthy
    } else if data_missing {
        RepairStatus::PartiallyRepaired
    } else if found_meta && found_mdat_or_idat {
        RepairStatus::Repaired
    } else {
        RepairStatus::PartiallyRepaired
    };

    if actions.is_empty() {
        actions.push(format!(
            "Verified HEIC `ftyp` and `meta` boxes ({})",
            if meta_children.is_empty() {
                "none".to_string()
            } else {
                meta_children.join(", ")
            }
        ));
    }

    let plain_summary = if status == RepairStatus::Healthy {
        "HEIC container structure verified (`ftyp`, `meta`, and image data boxes are intact). Download to open in Apple Photos or the Windows HEIF extension.".to_string()
    } else if data_missing {
        let pct = present_pct.unwrap_or(0.0);
        format!(
            "Rebuilt the HEIC container structure, but the file is incomplete: only {pct:.0}% of the declared image data is present, so part of the photo is missing."
        )
    } else if status == RepairStatus::Repaired {
        let fix_word = if actions.len() == 1 { "fix" } else { "fixes" };
        format!(
            "Repaired HEIC container ({} {fix_word}). Container verified—download to open in Apple Photos or the Windows HEIF extension.",
            actions.len()
        )
    } else {
        "HEIC container checked with missing required boxes (`meta` or `mdat`/`idat`).".to_string()
    };

    RepairOutcome {
        report: RepairReport {
            detected_format: FileFormat::Heic,
            status,
            verification_status: VerificationStatus::ContainerOnly,
            plain_summary,
            original_size: bytes.len(),
            repaired_size: out.len(),
            issues_found: issues,
            actions_taken: actions,
            notes: {
                notes.push("Chrome and Firefox cannot display HEIC inside `<img>` tags. Download the repaired file to verify in Apple Photos, Preview, or the Windows HEIF Image Extension.".to_string());
                notes
            },
            recovered_percentage: if let Some(pct) = present_pct {
                Some(pct)
            } else if found_meta && found_mdat_or_idat {
                Some(100.0)
            } else {
                None
            },
        },
        data: out,
    }
}

fn has_dng_version_tag(bytes: &[u8]) -> bool {
    if bytes.len() < 8 {
        return false;
    }
    let little = match &bytes[0..2] {
        b"II" => true,
        b"MM" => false,
        _ => return false,
    };
    let read_u16 = |off: usize| -> Option<u16> {
        let s = bytes.get(off..off.checked_add(2)?)?;
        Some(if little {
            u16::from_le_bytes([s[0], s[1]])
        } else {
            u16::from_be_bytes([s[0], s[1]])
        })
    };
    let read_u32 = |off: usize| -> Option<u32> {
        let s = bytes.get(off..off.checked_add(4)?)?;
        Some(if little {
            u32::from_le_bytes([s[0], s[1], s[2], s[3]])
        } else {
            u32::from_be_bytes([s[0], s[1], s[2], s[3]])
        })
    };
    let Some(ifd0) = read_u32(4).map(|v| v as usize) else {
        return false;
    };
    let Some(count) = read_u16(ifd0).map(|v| v as usize) else {
        return false;
    };
    for i in 0..count.min(256) {
        let entry_off = ifd0 + 2 + i * 12;
        if read_u16(entry_off) == Some(0xC612) {
            return true;
        }
    }
    false
}

fn repair_dng(bytes: &[u8]) -> RepairOutcome {
    let mut outcome = repair_tiff(bytes);
    outcome.report.detected_format = FileFormat::Dng;
    outcome.report.verification_status = VerificationStatus::ContainerOnly;
    if has_dng_version_tag(&outcome.data) {
        outcome.report.actions_taken.push(
            "Verified TIFF/EP DNGVersion tag (0xC612) in IFD0".to_string(),
        );
    } else if outcome.report.status != RepairStatus::Unrecoverable {
        outcome.report.notes.push(
            "DNGVersion tag (0xC612) was not found in IFD0; the file may be a standard TIFF renamed to .dng or have a damaged IFD0 table."
                .to_string(),
        );
    }
    outcome.report.notes.push(
        "DNG (Adobe Digital Negative) uses a TIFF/EP container. Download and open in Lightroom, Camera Raw, Darktable, or Photos to verify RAW rendering."
            .to_string(),
    );
    outcome
}

/// Validate and repair an Adobe Photoshop PSD (`version=1`) or PSB (`version=2`) container.
/// Checks the 26-byte `8BPS` header, reserved bytes, dimensions/depth/color mode, and clamps
/// the 3 length-prefixed sections (Color Mode Data, Image Resources, Layer & Mask Info).
fn repair_psd(bytes: &[u8]) -> RepairOutcome {
    if bytes.len() < 26 {
        return RepairOutcome {
            report: RepairReport {
                detected_format: FileFormat::Psd,
                status: RepairStatus::Unrecoverable,
                verification_status: VerificationStatus::Unreadable,
                plain_summary: "PSD/PSB file is too small to contain the 26-byte `8BPS` header."
                    .to_string(),
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: vec!["File is smaller than 26 bytes".to_string()],
                actions_taken: Vec::new(),
                notes: vec![
                    "A valid Photoshop PSD/PSB requires a 26-byte `8BPS` header.".to_string(),
                ],
                recovered_percentage: None,
            },
            data: bytes.to_vec(),
        };
    }

    let mut out = bytes.to_vec();
    let mut issues = Vec::new();
    let mut actions = Vec::new();

    if &out[0..4] != b"8BPS" {
        out[0..4].copy_from_slice(b"8BPS");
        issues.push("Corrupted `8BPS` Photoshop signature".to_string());
        actions.push("Restored `8BPS` signature".to_string());
    }

    let version = u16::from_be_bytes([out[4], out[5]]);
    let is_psb = version == 2;
    if version != 1 && version != 2 {
        out[4..6].copy_from_slice(&1u16.to_be_bytes());
        issues.push(format!("Invalid PSD version ({version}); expected 1 (PSD) or 2 (PSB)"));
        actions.push("Reset PSD version field to 1".to_string());
    }

    if out[6..12].iter().any(|&b| b != 0) {
        out[6..12].fill(0);
        issues.push("Non-zero reserved bytes in PSD header (offsets 6–11)".to_string());
        actions.push("Zeroed reserved header bytes".to_string());
    }

    let channels = u16::from_be_bytes([out[12], out[13]]);
    let height = u32::from_be_bytes([out[14], out[15], out[16], out[17]]);
    let width = u32::from_be_bytes([out[18], out[19], out[20], out[21]]);
    let depth = u16::from_be_bytes([out[22], out[23]]);
    let color_mode = u16::from_be_bytes([out[24], out[25]]);

    let max_dim = if is_psb { 300_000 } else { 30_000 };
    if channels == 0 || channels > 56 || height == 0 || height > max_dim || width == 0 || width > max_dim {
        return RepairOutcome {
            report: RepairReport {
                detected_format: FileFormat::Psd,
                status: RepairStatus::Unrecoverable,
                verification_status: VerificationStatus::Unreadable,
                plain_summary:
                    "PSD header dimensions or channel count are invalid and cannot be safely invented."
                        .to_string(),
                original_size: bytes.len(),
                repaired_size: out.len(),
                issues_found: vec![format!(
                    "Invalid PSD geometry (channels={channels}, width={width}, height={height})"
                )],
                actions_taken: actions,
                notes: vec![
                    "Without valid width, height, and channel count, Photoshop cannot decode image data."
                        .to_string(),
                ],
                recovered_percentage: None,
            },
            data: out,
        };
    }

    if !matches!(depth, 1 | 8 | 16 | 32) {
        issues.push(format!("Unusual PSD bit depth ({depth})"));
    }
    if !matches!(color_mode, 0 | 1 | 2 | 3 | 4 | 7 | 8 | 9) {
        issues.push(format!("Unknown PSD color mode ({color_mode})"));
    }

    // Walk the 3 length-prefixed sections after offset 26.
    let mut pos = 26usize;
    let section_names = [
        "Color Mode Data",
        "Image Resources",
        "Layer and Mask Information",
    ];
    for (idx, name) in section_names.iter().enumerate() {
        let len_size = if is_psb && idx == 2 { 8 } else { 4 };
        if pos + len_size > out.len() {
            issues.push(format!("Truncated before `{name}` section length"));
            break;
        }
        let avail = out.len() - (pos + len_size);
        let declared_u64 = if len_size == 8 {
            u64::from_be_bytes([
                out[pos],
                out[pos + 1],
                out[pos + 2],
                out[pos + 3],
                out[pos + 4],
                out[pos + 5],
                out[pos + 6],
                out[pos + 7],
            ])
        } else {
            u32::from_be_bytes([out[pos], out[pos + 1], out[pos + 2], out[pos + 3]]) as u64
        };
        if declared_u64 > avail as u64 {
            if len_size == 8 {
                out[pos..pos + 8].copy_from_slice(&(avail as u64).to_be_bytes());
            } else {
                out[pos..pos + 4].copy_from_slice(&(avail as u32).to_be_bytes());
            }
            issues.push(format!(
                "`{name}` section length overflow (header={declared_u64}, available={avail})"
            ));
            actions.push(format!("Clamped `{name}` length to {avail} bytes"));
            pos = out.len();
        } else {
            pos += len_size + (declared_u64 as usize);
        }
    }

    if pos >= out.len() {
        issues.push("Missing trailing Image Data section after Layer & Mask Info".to_string());
    }

    let status = if issues.is_empty() {
        RepairStatus::Healthy
    } else if !actions.is_empty() {
        RepairStatus::Repaired
    } else {
        RepairStatus::PartiallyRepaired
    };

    if actions.is_empty() {
        actions.push(format!(
            "Verified PSD `8BPS` header ({width}×{height}, {channels} ch, {depth}-bit) and section bounds"
        ));
    }

    let plain_summary = if status == RepairStatus::Healthy {
        format!(
            "PSD container verified ({width}×{height}, {channels} channels, {depth}-bit). Download to open in Photoshop, Photopea, or GIMP."
        )
    } else {
        let fix_word = if actions.len() == 1 { "fix" } else { "fixes" };
        format!(
            "Repaired PSD container ({} {fix_word}; {width}×{height}). Download to open in Photoshop, Photopea, or GIMP.",
            actions.len()
        )
    };

    RepairOutcome {
        report: RepairReport {
            detected_format: FileFormat::Psd,
            status,
            verification_status: VerificationStatus::ContainerOnly,
            plain_summary,
            original_size: bytes.len(),
            repaired_size: out.len(),
            issues_found: issues,
            actions_taken: actions,
            notes: vec![
                "Browsers cannot render PSD/PSB files natively inside `<img>` tags. Download the repaired file and test in Photoshop, Photopea, or GIMP.".to_string(),
            ],
            recovered_percentage: Some(100.0),
        },
        data: out,
    }
}

/// Repair a JPEG, PNG, WebP, GIF, BMP, TIFF, ICO, HEIC, PSD, or DNG byte buffer.
pub fn repair_image(format: FileFormat, bytes: &[u8]) -> RepairOutcome {
    match format {
        FileFormat::Jpeg => repair_jpeg(bytes),
        FileFormat::Png => repair_png(bytes),
        FileFormat::Webp => repair_webp(bytes),
        FileFormat::Gif => repair_gif(bytes),
        FileFormat::Bmp => repair_bmp(bytes),
        FileFormat::Tiff => repair_tiff(bytes),
        FileFormat::Ico => repair_ico(bytes),
        FileFormat::Heic => repair_heic(bytes),
        FileFormat::Psd => repair_psd(bytes),
        FileFormat::Dng => repair_dng(bytes),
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
    let mut entropy_bytes = 0usize;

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
                    } else if next == 0xFF {
                        // Fill byte: emit one 0xFF and keep the second 0xFF for the next marker check (e.g. FF FF D9).
                        out.push(0xFF);
                        i += 1;
                        continue;
                    } else if next == 0x00 || (0xD0..=0xD7).contains(&next) {
                        out.push(0xFF);
                        out.push(next);
                        if next == 0x00 {
                            entropy_bytes += 1;
                        }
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
                    entropy_bytes += 1;
                    i += 1;
                    continue;
                }
                if bytes[i] == 0xFF && i + 1 == bytes.len() {
                    issues.push("Dangling 0xFF byte at truncated JPEG scan EOF".to_string());
                    actions.push("Trimmed dangling 0xFF byte before EOI".to_string());
                    break;
                }
                out.push(bytes[i]);
                entropy_bytes += 1;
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

    if has_sos && entropy_bytes == 0 {
        issues.push("JPEG Start-of-Scan (SOS) has no entropy-coded image data before EOI".to_string());
        notes.push("The file contains JPEG headers but no compressed pixel data.".to_string());
    }
    if !has_sos {
        issues.push("Missing JPEG Start-of-Scan (SOS) marker".to_string());
    }

    let status = if !has_sof || !has_dqt || !has_sos || entropy_bytes == 0 {
        notes.push("Critical JPEG structural headers are missing; container repair alone cannot make this file decodable.".to_string());
        RepairStatus::Unrecoverable
    } else if issues.is_empty() {
        actions.push("Verified JPEG SOI, DQT, SOF, DHT, SOS, scan stuffing, and EOI".to_string());
        notes.push("All JPEG container headers and markers are already intact, so no structural repair was needed. If the image still shows gray blocks, color shifts, or distortion, the corruption is inside the compressed pixel bitstream itself and cannot be reconstructed without the original data.".to_string());
        RepairStatus::Healthy
    } else if !has_eoi {
        notes.push("The image data ended before the EOI marker, so the bottom portion of the image may be missing or grey.".to_string());
        RepairStatus::PartiallyRepaired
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
        RepairStatus::PartiallyRepaired => (
            VerificationStatus::ContainerOnly,
            "Appended missing JPEG end marker (EOI), but the scan data was cut off early so part of the image may appear grey or missing.".to_string(),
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

const PNG_MAX_DIMENSION: u32 = 1 << 20;
const PNG_MAX_PIXELS: u64 = 1 << 30;
/// Largest inflated PNG pixel stream verified in memory (keeps WASM memory bounded).
const PNG_MAX_VERIFY_BYTES: usize = 64 * 1024 * 1024;

#[derive(Debug, Clone, Copy)]
struct PngIhdr {
    width: u32,
    height: u32,
    bit_depth: u8,
    color_type: u8,
    interlaced: bool,
}

impl PngIhdr {
    fn bits_per_pixel(&self) -> Option<u64> {
        let channels = match self.color_type {
            0 | 3 => 1,
            2 => 3,
            4 => 2,
            6 => 4,
            _ => return None,
        };
        if !matches!(self.bit_depth, 1 | 2 | 4 | 8 | 16) {
            return None;
        }
        Some(channels * self.bit_depth as u64)
    }

    /// Bytes per scanline including the leading filter byte.
    fn row_bytes(&self, width: u64) -> Option<u64> {
        let bpp = self.bits_per_pixel()?;
        Some((width * bpp).div_ceil(8) + 1)
    }

    /// Adam7 pass sub-image sizes (or the single full image when not interlaced).
    fn passes(&self) -> Vec<(u64, u64)> {
        let (w, h) = (self.width as u64, self.height as u64);
        if !self.interlaced {
            return vec![(w, h)];
        }
        const ADAM7: [(u64, u64, u64, u64); 7] = [
            (0, 0, 8, 8),
            (4, 0, 8, 8),
            (0, 4, 4, 8),
            (2, 0, 4, 4),
            (0, 2, 2, 4),
            (1, 0, 2, 2),
            (0, 1, 1, 2),
        ];
        ADAM7
            .iter()
            .map(|&(x0, y0, dx, dy)| {
                let pw = if w > x0 { (w - x0).div_ceil(dx) } else { 0 };
                let ph = if h > y0 { (h - y0).div_ceil(dy) } else { 0 };
                (pw, ph)
            })
            .collect()
    }

    /// Number of inflated bytes a valid PNG pixel stream must contain (filter byte + scanline
    /// per row, summed over the seven Adam7 passes when interlaced).
    fn expected_raw_len(&self) -> Option<usize> {
        let mut total = 0u64;
        for (pw, ph) in self.passes() {
            if pw == 0 || ph == 0 {
                continue;
            }
            total = total.checked_add(self.row_bytes(pw)?.checked_mul(ph)?)?;
        }
        // Guard against absurd IHDR values; 1 GiB of raw scanlines is far beyond any real upload.
        if total == 0 || total > (1u64 << 30) {
            return None;
        }
        usize::try_from(total).ok()
    }

    /// Number of fully decoded rows and the recovered percentage.
    fn recovered_rows(&self, decoded: usize, expected: usize) -> (u32, f32) {
        if !self.interlaced {
            let row = self.row_bytes(self.width as u64).unwrap_or(1).max(1);
            let rows = ((decoded as u64) / row).min(self.height as u64) as u32;
            let pct = rows as f32 / self.height as f32 * 100.0;
            return (rows, pct);
        }
        // Interlaced rows are spread across seven passes, so approximate by byte share.
        let frac = decoded as f64 / expected.max(1) as f64;
        let rows = (frac * self.height as f64).floor() as u32;
        (rows.min(self.height), (frac * 100.0) as f32)
    }
}

enum PngPixelCheck {
    /// Stream inflates cleanly (zlib header, Adler-32) to exactly the IHDR-implied length.
    Verified,
    /// Too large to verify in memory, or more data than IHDR implies.
    Skipped,
    /// The stream ends or breaks before the IHDR-implied length: `decoded` of `expected`
    /// raw scanline bytes survived (truncated file or mid-stream damage).
    Short {
        decoded: usize,
        expected: usize,
        reason: String,
    },
    /// Structurally invalid stream (bad zlib header, Adler-32 mismatch at full length,
    /// invalid filter bytes).
    Failed(String),
}

/// Single inflate pass over the concatenated IDAT stream: validates the zlib header,
/// Adler-32 and scanline filter bytes, and measures how much pixel data actually decodes.
fn verify_png_pixels(info: &PngIhdr, idat: &[u8]) -> PngPixelCheck {
    if idat.len() < 2 {
        return PngPixelCheck::Failed("IDAT stream too short for a zlib header".to_string());
    }
    let (cmf, flg) = (idat[0], idat[1]);
    if (cmf & 0x0F) != 8 || (cmf >> 4) > 7 || !((cmf as u16) * 256 + flg as u16).is_multiple_of(31) {
        return PngPixelCheck::Failed("invalid zlib CMF/FLG header".to_string());
    }
    if flg & 0x20 != 0 {
        return PngPixelCheck::Failed("zlib preset dictionary is not allowed in PNG".to_string());
    }
    let Some(expected) = info.expected_raw_len() else {
        return PngPixelCheck::Skipped;
    };
    if expected > PNG_MAX_VERIFY_BYTES {
        return PngPixelCheck::Skipped;
    }
    let (status, raw) = png_inflate(idat, expected);
    use miniz_oxide::inflate::TINFLStatus;
    if raw.len() > expected || status == TINFLStatus::HasMoreOutput {
        // More data than IHDR implies: most decoders ignore the excess, so do not fail it,
        // but it is not strictly verified either.
        return PngPixelCheck::Skipped;
    }
    if raw.len() < expected {
        let reason = if status == TINFLStatus::Done {
            "zlib stream ended cleanly but holds fewer scanlines than IHDR implies".to_string()
        } else {
            format!("zlib stream does not inflate cleanly ({status:?})")
        };
        return PngPixelCheck::Short {
            decoded: raw.len(),
            expected,
            reason,
        };
    }
    if status != TINFLStatus::Done {
        return PngPixelCheck::Failed(format!(
            "zlib stream does not inflate cleanly ({status:?}; {} of {expected} bytes recovered)",
            raw.len()
        ));
    }
    if !info.interlaced {
        let stride = info
            .row_bytes(info.width as u64)
            .and_then(|s| usize::try_from(s).ok())
            .unwrap_or(1)
            .max(1);
        if raw.chunks(stride).any(|row| row[0] > 4) {
            return PngPixelCheck::Failed("invalid scanline filter type byte".to_string());
        }
    }
    PngPixelCheck::Verified
}

/// Inflate a PNG zlib stream (concatenated IDAT payloads) in one pass, with Adler-32 checked.
/// Returns the final inflate status and the bytes decoded before the stream ended or broke,
/// capped at `expected + 1` (one extra byte reveals a stream longer than IHDR implies).
fn png_inflate(stream: &[u8], expected: usize) -> (miniz_oxide::inflate::TINFLStatus, Vec<u8>) {
    use miniz_oxide::inflate::core::{decompress, inflate_flags, DecompressorOxide};
    use miniz_oxide::inflate::TINFLStatus;

    let mut decomp = Box::<DecompressorOxide>::default();
    let mut out = vec![0u8; expected.saturating_add(1)];
    let mut in_pos = 0usize;
    let mut out_pos = 0usize;
    let flags = inflate_flags::TINFL_FLAG_PARSE_ZLIB_HEADER
        | inflate_flags::TINFL_FLAG_USING_NON_WRAPPING_OUTPUT_BUF;
    let status = loop {
        let (status, consumed, written) =
            decompress(&mut decomp, &stream[in_pos..], &mut out, out_pos, flags);
        in_pos += consumed;
        out_pos += written;
        match status {
            TINFLStatus::NeedsMoreInput if in_pos < stream.len() && (consumed > 0 || written > 0) => {}
            other => break other,
        }
    };
    out.truncate(out_pos);
    (status, out)
}

fn repair_png(bytes: &[u8]) -> RepairOutcome {
    let mut issues = Vec::new();
    let mut actions = Vec::new();
    let mut out = Vec::with_capacity(bytes.len() + 32);

    let mut trimmed_prefix = 0usize;
    let source = if bytes.starts_with(&PNG_SIG) {
        bytes
    } else if let Some(sig_off) = bytes
        .windows(PNG_SIG.len() + 8)
        .position(|w| {
            w[..8] == PNG_SIG
                && u32::from_be_bytes([w[8], w[9], w[10], w[11]]) == 13
                && &w[12..16] == b"IHDR"
        })
    {
        trimmed_prefix = sig_off;
        issues.push(format!(
            "Found {sig_off} leading garbage byte(s) before PNG signature"
        ));
        actions.push(format!(
            "Stripped {sig_off} leading garbage byte(s) before PNG header"
        ));
        &bytes[sig_off..]
    } else {
        bytes
    };

    out.extend_from_slice(&PNG_SIG);
    let mut pos = if source.starts_with(&PNG_SIG) {
        8
    } else {
        if trimmed_prefix == 0 {
            issues.push("Missing or corrupted 8-byte PNG signature".to_string());
            actions.push("Restored 8-byte PNG signature".to_string());
        }
        // Locate IHDR chunk if signature bytes were dropped or shifted
        if let Some(ihdr_pos) = source[..source.len().min(32)]
            .windows(4)
            .position(|w| w == b"IHDR")
            .filter(|&p| p >= 4)
        {
            ihdr_pos - 4
        } else {
            source.len().min(8)
        }
    };
    let bytes = source;

    let mut has_ihdr = false;
    let mut valid_ihdr_dims = false;
    let mut ihdr_info: Option<PngIhdr> = None;
    let mut idat_stream: Vec<u8> = Vec::new();
    let mut has_idat = false;
    let mut fixed_zlib_header = false;
    let mut has_iend = false;
    let mut crc_fixed = 0usize;
    let mut clamped_chunk = false;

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
            clamped_chunk = true;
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
                let bit_depth = raw_chunk_data.get(8).copied().unwrap_or(0);
                let color_type = raw_chunk_data.get(9).copied().unwrap_or(0xFF);
                let interlace = raw_chunk_data.get(12).copied().unwrap_or(0xFF);
                let depth_ok = match color_type {
                    0 => matches!(bit_depth, 1 | 2 | 4 | 8 | 16),
                    3 => matches!(bit_depth, 1 | 2 | 4 | 8),
                    2 | 4 | 6 => matches!(bit_depth, 8 | 16),
                    _ => false,
                };
                if width == 0 || height == 0 {
                    issues.push(format!("Invalid PNG IHDR dimensions ({width}x{height})"));
                } else if width > PNG_MAX_DIMENSION
                    || height > PNG_MAX_DIMENSION
                    || (width as u64) * (height as u64) > PNG_MAX_PIXELS
                {
                    issues.push(format!(
                        "Implausible PNG IHDR dimensions ({width}x{height}) exceed sane limits"
                    ));
                } else if actual_len < 13 || !depth_ok || interlace > 1 {
                    issues.push(format!(
                        "Invalid PNG IHDR fields (bit depth {bit_depth}, color type {color_type}, interlace {interlace})"
                    ));
                } else {
                    valid_ihdr_dims = true;
                    ihdr_info = Some(PngIhdr {
                        width,
                        height,
                        bit_depth,
                        color_type,
                        interlaced: interlace == 1,
                    });
                }
            } else {
                issues.push("Truncated PNG IHDR chunk".to_string());
            }
        }

        if chunk_type == b"IDAT" {
            if !has_idat && actual_len >= 2 {
                let cmf = raw_chunk_data[0];
                let flg = raw_chunk_data[1];
                if (cmf & 0x0F) != 8 || !((cmf as u16) * 256 + (flg as u16)).is_multiple_of(31) {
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
        if chunk_type == b"IDAT" {
            idat_stream.extend_from_slice(chunk_data);
        }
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
            crc_fixed += 1;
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

    if has_idat && idat_stream.is_empty() {
        has_idat = false;
        issues.push("PNG IDAT chunks are empty (no compressed pixel data)".to_string());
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

    // Strict pixel-stream check, one inflate pass: verifies the zlib header and Adler-32,
    // compares against the scanline length implied by IHDR, and measures how many rows
    // survive when the stream ends early (a clamped IDAT or missing IEND usually means the
    // file was cut off mid-stream).
    let mut pixel_check = PngPixelCheck::Skipped;
    let mut partial_rows: Option<(u32, u32, f32)> = None;
    if let (Some(info), true) = (ihdr_info.as_ref(), has_ihdr && valid_ihdr_dims && has_idat) {
        pixel_check = verify_png_pixels(info, &idat_stream);
        match &pixel_check {
            PngPixelCheck::Short {
                decoded,
                expected,
                reason,
            } => {
                let (rows, pct) = info.recovered_rows(*decoded, *expected);
                partial_rows = Some((rows, info.height, pct));
                issues.push(format!(
                    "PNG pixel data ends early: decoded {decoded} of {expected} expected scanline bytes ({reason})"
                ));
                notes.push(format!(
                    "The compressed pixel data ended early, so only {rows} of {} image rows could be recovered. The bottom of the image will be blank (transparent or black, depending on the viewer).",
                    info.height
                ));
            }
            PngPixelCheck::Failed(reason) => {
                issues.push(format!("PNG pixel data failed strict decode check: {reason}"));
                notes.push("The compressed pixel stream (IDAT) is damaged; part or all of the image may not render.".to_string());
            }
            PngPixelCheck::Verified | PngPixelCheck::Skipped => {}
        }
    }
    let pixel_failed = matches!(
        pixel_check,
        PngPixelCheck::Failed(_) | PngPixelCheck::Short { .. }
    );
    let truncated = clamped_chunk || !has_iend;

    let status = if !has_ihdr || !valid_ihdr_dims || !has_idat {
        RepairStatus::Unrecoverable
    } else if pixel_failed {
        RepairStatus::PartiallyRepaired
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
            if matches!(pixel_check, PngPixelCheck::Verified) {
                VerificationStatus::VerifiedDecodable
            } else {
                VerificationStatus::ContainerOnly
            },
            "All PNG chunks and checksums are already valid; no structural changes were needed.".to_string(),
        ),
        RepairStatus::PartiallyRepaired => (
            VerificationStatus::ContainerOnly,
            if let Some((rows, height, _)) = partial_rows {
                let cause = if truncated {
                    "the file was cut off inside the pixel data"
                } else {
                    "the compressed pixel data stops early"
                };
                format!(
                    "Rebuilt the PNG container ({}), but {cause}: only {rows} of {height} rows survive and the bottom of the image will be blank.",
                    actions.join("; ")
                )
            } else {
                "Repaired PNG chunk structure, but the compressed pixel data is damaged and may not fully render.".to_string()
            },
        ),
        _ => (
            if matches!(pixel_check, PngPixelCheck::Verified) {
                VerificationStatus::VerifiedDecodable
            } else {
                VerificationStatus::ContainerOnly
            },
            if actions.is_empty() {
                "Repaired PNG container metadata.".to_string()
            } else {
                format!("{}.", actions.join("; "))
            },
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
            recovered_percentage: partial_rows.map(|(_, _, pct)| pct),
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
            } else if next_pos < bytes.len()
                && !matches!(
                    bytes.get(next_pos..next_pos + 4),
                    Some(
                        b"VP8 "
                            | b"VP8L"
                            | b"VP8X"
                            | b"ALPH"
                            | b"ANIM"
                            | b"ANMF"
                            | b"ICCP"
                            | b"EXIF"
                            | b"XMP "
                    )
                )
            {
                // Non-zero pad byte present: consume and normalize it to 0x00 so the next FourCC stays aligned.
                out.push(0x00);
                next_pos += 1;
                issues.push("Non-zero RIFF padding byte after odd-sized WebP chunk".to_string());
                actions.push("Normalized non-zero RIFF pad byte to 0x00".to_string());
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

    if !has_image_chunk {
        let has_riff_webp = &bytes[0..4] == b"RIFF" && &bytes[8..12] == b"WEBP";
        let mut notes = vec!["A valid WebP image requires a VP8, VP8L, or ANMF bitstream chunk.".to_string()];
        let plain_summary = if has_riff_webp {
            issues.push("No valid WebP image chunk found after RIFF header".to_string());
            "No valid WebP image chunks (VP8, VP8L, VP8X, or ANMF) were found.".to_string()
        } else {
            if is_high_entropy_sample(bytes) {
                notes.push(
                    "The data looks encrypted or random, so there is no structure left to repair."
                        .to_string(),
                );
            }
            "No RIFF/WEBP signature found. This file does not look like a WebP image.".to_string()
        };
        return RepairOutcome {
            report: RepairReport {
                detected_format: FileFormat::Webp,
                status: RepairStatus::Unrecoverable,
                verification_status: VerificationStatus::Unreadable,
                plain_summary,
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: issues,
                actions_taken: Vec::new(),
                notes,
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
    let mut out = if bytes.starts_with(b"GIF87a") || bytes.starts_with(b"GIF89a") {
        bytes.to_vec()
    } else if let Some(gif_off) = bytes.windows(13).position(|w| {
        (&w[0..6] == b"GIF87a" || &w[0..6] == b"GIF89a")
            && u16::from_le_bytes([w[6], w[7]]) > 0
            && u16::from_le_bytes([w[8], w[9]]) > 0
    }) {
        issues.push(format!(
            "Found {gif_off} leading garbage byte(s) before GIF header"
        ));
        actions.push(format!(
            "Stripped {gif_off} leading garbage byte(s) before GIF header"
        ));
        bytes[gif_off..].to_vec()
    } else {
        bytes.to_vec()
    };

    let has_gif_magic = out.starts_with(b"GIF87a") || out.starts_with(b"GIF89a");
    let width = u16::from_le_bytes([out[6], out[7]]);
    let height = u16::from_le_bytes([out[8], out[9]]);
    let has_gct = (out[10] & 0x80) != 0;
    let gct_len = if has_gct {
        3usize * (1usize << ((out[10] & 0x07) + 1))
    } else {
        0
    };
    let block_off = 13 + gct_len;
    let next_block = out.get(block_off).copied();
    let has_gif_structure = (1..=16_384).contains(&width)
        && (1..=16_384).contains(&height)
        && match next_block {
            Some(0x2C) => {
                // Valid Image Descriptor: 10 bytes (0x2C, left:u16, top:u16, w:u16, h:u16, packed:u8)
                out.len() >= block_off + 10 && {
                    let left = u16::from_le_bytes([out[block_off + 1], out[block_off + 2]]);
                    let top = u16::from_le_bytes([out[block_off + 3], out[block_off + 4]]);
                    let iw = u16::from_le_bytes([out[block_off + 5], out[block_off + 6]]);
                    let ih = u16::from_le_bytes([out[block_off + 7], out[block_off + 8]]);
                    iw > 0
                        && ih > 0
                        && left.saturating_add(iw) <= width
                        && top.saturating_add(ih) <= height
                }
            }
            Some(0x21) => {
                // Valid GIF extension introducer + known label and block size
                match (out.get(block_off + 1).copied(), out.get(block_off + 2).copied()) {
                    (Some(0xF9), Some(4)) => true,  // Graphic Control Extension
                    (Some(0xFF), Some(11)) => true, // Application Extension (NETSCAPE2.0, etc.)
                    (Some(0x01), Some(12)) => true, // Plain Text Extension
                    _ => false,
                }
            }
            _ => false,
        };

    if !has_gif_magic && !has_gif_structure {
        return RepairOutcome {
            report: RepairReport {
                detected_format: FileFormat::Gif,
                status: RepairStatus::Unrecoverable,
                verification_status: VerificationStatus::Unreadable,
                plain_summary: "No valid GIF header or logical screen structure was found.".to_string(),
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: vec!["Missing GIF87a/GIF89a signature and valid GIF screen/block structure".to_string()],
                actions_taken: Vec::new(),
                notes: vec!["This file does not appear to contain recoverable GIF image data.".to_string()],
                recovered_percentage: None,
            },
            data: bytes.to_vec(),
        };
    }

    if !has_gif_magic {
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

/// Recompute `bfOffBits` for a BITMAPINFOHEADER-family DIB (>= 40 bytes): file header +
/// DIB header + bitfield masks + palette. Returns it only when the uncompressed pixel
/// payload it implies (or the declared `biSizeImage`) fits inside the file.
fn bmp_infer_pixel_offset(bytes: &[u8], dib_size: u32) -> Option<usize> {
    if dib_size < 40 || bytes.len() < 54 {
        return None;
    }
    let width = i32::from_le_bytes([bytes[18], bytes[19], bytes[20], bytes[21]]).unsigned_abs() as u64;
    let height = i32::from_le_bytes([bytes[22], bytes[23], bytes[24], bytes[25]]).unsigned_abs() as u64;
    let bpp = u16::from_le_bytes([bytes[28], bytes[29]]) as u64;
    let compression = u32::from_le_bytes([bytes[30], bytes[31], bytes[32], bytes[33]]);
    let size_image = u32::from_le_bytes([bytes[34], bytes[35], bytes[36], bytes[37]]) as u64;
    let clr_used = u32::from_le_bytes([bytes[46], bytes[47], bytes[48], bytes[49]]) as u64;
    if !matches!(bpp, 1 | 4 | 8 | 16 | 24 | 32) {
        return None;
    }
    let masks = match (dib_size, compression) {
        (40, 3) => 12,
        (40, 6) => 16,
        _ => 0,
    };
    let palette_entries = if clr_used > 0 {
        clr_used
    } else if bpp <= 8 {
        1 << bpp
    } else {
        0
    };
    if palette_entries > 256 {
        return None;
    }
    let offset = 14u64
        .checked_add(dib_size as u64)?
        .checked_add(masks)?
        .checked_add(palette_entries.checked_mul(4)?)?;
    let payload = match compression {
        0 | 3 | 6 => {
            let row_bits = width.checked_mul(bpp)?;
            let row_bytes = row_bits.div_ceil(32).checked_mul(4)?;
            row_bytes.checked_mul(height)?
        }
        _ if size_image > 0 => size_image,
        _ => return None,
    };
    if payload == 0 || offset.checked_add(payload)? > bytes.len() as u64 {
        return None;
    }
    usize::try_from(offset).ok()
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

    let dib_size = u32::from_le_bytes([bytes[14], bytes[15], bytes[16], bytes[17]]);
    let data_offset = u32::from_le_bytes([bytes[10], bytes[11], bytes[12], bytes[13]]) as usize;
    let valid_dib_size = matches!(dib_size, 12 | 40 | 52 | 56 | 108 | 124);
    let min_header_end = 14usize.saturating_add(dib_size as usize);
    let stored_offset_ok =
        valid_dib_size && data_offset >= min_header_end && data_offset < bytes.len();
    let valid_planes = if dib_size >= 40 && bytes.len() >= 28 {
        u16::from_le_bytes([bytes[26], bytes[27]]) == 1
    } else {
        true
    };
    let valid_dims = if dib_size >= 40 && bytes.len() >= 26 {
        i32::from_le_bytes([bytes[18], bytes[19], bytes[20], bytes[21]]) != 0
            && i32::from_le_bytes([bytes[22], bytes[23], bytes[24], bytes[25]]) != 0
    } else {
        true
    };
    // A zeroed/out-of-range bfOffBits on an otherwise valid BITMAPINFOHEADER can be
    // recomputed from the DIB header, palette and bitfield masks, but only when the pixel
    // payload that offset implies is actually present.
    let inferred_offset = if !stored_offset_ok && valid_dib_size && valid_planes && valid_dims {
        bmp_infer_pixel_offset(bytes, dib_size)
    } else {
        None
    };
    let data_offset = inferred_offset.unwrap_or(data_offset);
    let valid_offset = stored_offset_ok || inferred_offset.is_some();

    if !valid_dib_size || !valid_offset || !valid_planes || !valid_dims {
        return RepairOutcome {
            report: RepairReport {
                detected_format: FileFormat::Bmp,
                status: RepairStatus::Unrecoverable,
                verification_status: VerificationStatus::Unreadable,
                plain_summary: "No valid BMP DIB header structure was found.".to_string(),
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: vec!["Invalid BMP DIB header size, pixel data offset, or dimensions".to_string()],
                actions_taken: Vec::new(),
                notes: vec!["This file does not appear to contain a recoverable BMP bitmap header.".to_string()],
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

    if let Some(offset) = inferred_offset {
        let stored = u32::from_le_bytes([out[10], out[11], out[12], out[13]]);
        out[10..14].copy_from_slice(&(offset as u32).to_le_bytes());
        issues.push(format!("Invalid BMP pixel data offset (bfOffBits={stored})"));
        actions.push(format!(
            "Recalculated BMP `bfOffBits` to {offset} from the DIB header and palette size"
        ));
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
    if ifd_offset < 8 || ifd_offset.checked_add(6).is_none_or(|e| e > out.len()) {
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
    if next_ifd_pos.checked_add(4).is_some_and(|e| e <= out.len()) {
        let next_ifd = read_u32(&out[next_ifd_pos..next_ifd_pos + 4]) as usize;
        if next_ifd != 0 && (next_ifd < 8 || next_ifd.checked_add(6).is_none_or(|e| e > out.len())) {
            write_u32(&mut out[next_ifd_pos..next_ifd_pos + 4], 0);
            issues.push("TIFF next-IFD pointer pointed past EOF".to_string());
            actions.push("Terminated IFD chain with 0x00000000".to_string());
        }
    }

    let mut notes = Vec::new();
    let mut has_truncated_data = false;

    let read_tiff_tag_values = |buf: &[u8], tag_type: u16, count: usize, val_field: &[u8]| -> Option<Vec<usize>> {
        let elem_size = match tag_type {
            3 => 2usize, // SHORT
            4 => 4usize, // LONG
            _ => return None,
        };
        let total_bytes = count.checked_mul(elem_size)?;
        let data_slice = if total_bytes <= 4 {
            &val_field[..total_bytes]
        } else {
            let offset = read_u32(val_field) as usize;
            let end = offset.checked_add(total_bytes)?;
            if end > buf.len() {
                return None;
            }
            &buf[offset..end]
        };
        let mut vals = Vec::with_capacity(count);
        for i in 0..count {
            let start = i * elem_size;
            let v = if elem_size == 2 {
                read_u16(&data_slice[start..start + 2]) as usize
            } else {
                read_u32(&data_slice[start..start + 4]) as usize
            };
            vals.push(v);
        }
        Some(vals)
    };

    let mut strip_offsets: Option<Vec<usize>> = None;
    let mut strip_counts: Option<Vec<usize>> = None;
    let mut tile_offsets: Option<Vec<usize>> = None;
    let mut tile_counts: Option<Vec<usize>> = None;

    for i in 0..entry_count {
        let entry_pos = ifd_offset + 2 + i * 12;
        if entry_pos + 12 > out.len() {
            break;
        }
        let tag = read_u16(&out[entry_pos..entry_pos + 2]);
        let tag_type = read_u16(&out[entry_pos + 2..entry_pos + 4]);
        let count = read_u32(&out[entry_pos + 4..entry_pos + 8]) as usize;
        let val_field = &out[entry_pos + 8..entry_pos + 12];

        match tag {
            0x0111 | 0x0117 | 0x0144 | 0x0145 => {
                let parsed = read_tiff_tag_values(&out, tag_type, count, val_field);
                if parsed.is_none() && matches!(tag_type, 3 | 4) {
                    has_truncated_data = true;
                    issues.push(format!(
                        "TIFF/DNG tag 0x{tag:04X} value array ({count} entries) extends past end of file ({} bytes)",
                        out.len()
                    ));
                    notes.push(
                        "Strip/tile offset metadata is truncated past EOF; image pixel data cannot be verified or reconstructed."
                            .to_string(),
                    );
                }
                match tag {
                    0x0111 => strip_offsets = parsed,
                    0x0117 => strip_counts = parsed,
                    0x0144 => tile_offsets = parsed,
                    0x0145 => tile_counts = parsed,
                    _ => {}
                }
            }
            _ => {}
        }
    }

    let mut check_extents = |label: &str, offsets: &[usize], counts: Option<&[usize]>| {
        let mut oob = 0usize;
        let mut max_end = 0usize;
        for (idx, &off) in offsets.iter().enumerate() {
            let len = counts.and_then(|c| c.get(idx).copied()).unwrap_or(0);
            let end = off.saturating_add(len);
            if off >= out.len() || end > out.len() {
                oob += 1;
                if end > max_end {
                    max_end = end;
                }
            }
        }
        if oob > 0 {
            has_truncated_data = true;
            issues.push(format!(
                "{oob} TIFF/DNG {label}(s) extend past end of file (expected at least {max_end} bytes, file is {} bytes)",
                out.len()
            ));
            notes.push(format!(
                "Image {label} data is truncated past EOF. The file header is intact, but missing pixel data cannot be reconstructed."
            ));
        }
    };

    if let Some(ref offs) = strip_offsets {
        check_extents("strip", offs, strip_counts.as_deref());
    }
    if let Some(ref offs) = tile_offsets {
        check_extents("tile", offs, tile_counts.as_deref());
    }

    let status = if has_truncated_data {
        RepairStatus::PartiallyRepaired
    } else if issues.is_empty() {
        actions.push("Verified TIFF header, magic 42, and IFD0 table".to_string());
        RepairStatus::Healthy
    } else {
        RepairStatus::Repaired
    };

    let plain_summary = match status {
        RepairStatus::Healthy => {
            "TIFF header and IFD0 directory are valid; no structural changes were needed.".to_string()
        }
        RepairStatus::PartiallyRepaired => {
            "TIFF/DNG header and IFD0 are intact, but image strip/tile data extends past the end of the file (truncated).".to_string()
        }
        _ => "Repaired TIFF header or Image File Directory (IFD0) pointers.".to_string(),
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
            notes,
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
    let has_ico_header = reserved == 0 && (ico_type == 1 || ico_type == 2);
    if !has_ico_header {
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

    let dir_end = 6 + count * 16;
    let mut valid_entries = 0usize;
    let mut valid_entry_indices: Vec<usize> = Vec::new();
    let mut has_recognized_payload = false;
    for idx in 0..count {
        let entry_off = 6 + idx * 16;
        let entry_reserved = out[entry_off + 3];
        let bit_count = u16::from_le_bytes([out[entry_off + 6], out[entry_off + 7]]);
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

        let valid_bpp = matches!(bit_count, 0 | 1 | 2 | 4 | 8 | 16 | 24 | 32);
        if entry_reserved != 0 || !valid_bpp || img_offset < dir_end || img_offset >= out.len() {
            continue;
        }
        let payload = &out[img_offset..];
        let is_png = payload.len() >= 8
            && payload[..8] == [0x89, b'P', b'N', b'G', 0x0D, 0x0A, 0x1A, 0x0A];
        let is_dib = payload.len() >= 40
            && u32::from_le_bytes([payload[0], payload[1], payload[2], payload[3]]) == 40;
        if is_png || is_dib {
            has_recognized_payload = true;
        }
        valid_entries += 1;
        valid_entry_indices.push(idx);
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
        } else {
            let payload = &out[img_offset..];
            // Check embedded PNG payload length by walking chunks to IEND.
            if payload.len() >= 8 && payload[..8] == [0x89, b'P', b'N', b'G', 0x0D, 0x0A, 0x1A, 0x0A] {
                let mut pos = 8usize;
                let mut png_end = None;
                while pos + 12 <= payload.len() {
                    let chunk_len = u32::from_be_bytes([
                        payload[pos],
                        payload[pos + 1],
                        payload[pos + 2],
                        payload[pos + 3],
                    ]) as usize;
                    let chunk_type = &payload[pos + 4..pos + 8];
                    let Some(next) = pos.checked_add(12).and_then(|v| v.checked_add(chunk_len)) else {
                        break;
                    };
                    if next > payload.len() {
                        break;
                    }
                    if chunk_type == b"IEND" {
                        png_end = Some(next);
                        break;
                    }
                    pos = next;
                }
                if let Some(actual_len) = png_end {
                    if bytes_in_res != actual_len {
                        out[entry_off + 8..entry_off + 12]
                            .copy_from_slice(&(actual_len as u32).to_le_bytes());
                        issues.push(format!(
                            "ICO entry #{idx} declared size ({bytes_in_res} B) does not match embedded PNG size ({actual_len} B)"
                        ));
                        actions.push(format!(
                            "Updated ICO entry #{idx} resource size to {actual_len} bytes"
                        ));
                    }
                }
            } else if payload.len() >= 40 {
                // Embedded BMP/DIB entry: verify against DIB header size (biSize) and biSizeImage when set.
                let bi_size = u32::from_le_bytes([
                    payload[0], payload[1], payload[2], payload[3],
                ]) as usize;
                let bi_size_image = u32::from_le_bytes([
                    payload[20], payload[21], payload[22], payload[23],
                ]) as usize;
                if bi_size >= 40 && bi_size <= available {
                    let min_expected = if bi_size_image > 0 && bi_size.saturating_add(bi_size_image) <= available {
                        bi_size + bi_size_image
                    } else {
                        bi_size
                    };
                    if bytes_in_res < min_expected {
                        let fixed_len = if count == 1 {
                            available
                        } else {
                            min_expected
                        };
                        out[entry_off + 8..entry_off + 12]
                            .copy_from_slice(&(fixed_len as u32).to_le_bytes());
                        issues.push(format!(
                            "ICO entry #{idx} declared size ({bytes_in_res} B) is smaller than DIB payload ({fixed_len} B)"
                        ));
                        actions.push(format!(
                            "Updated ICO entry #{idx} resource size to {fixed_len} bytes"
                        ));
                    }
                }
            }
        }
    }

    if count == 0 || valid_entries == 0 || (!has_ico_header && !has_recognized_payload) {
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

    if valid_entry_indices.len() < count {
        let orig_count = count;
        for (dst_idx, &src_idx) in valid_entry_indices.iter().enumerate() {
            if dst_idx != src_idx {
                let src_off = 6 + src_idx * 16;
                let dst_off = 6 + dst_idx * 16;
                let mut entry_copy = [0u8; 16];
                entry_copy.copy_from_slice(&out[src_off..src_off + 16]);
                out[dst_off..dst_off + 16].copy_from_slice(&entry_copy);
            }
        }
        for zero_idx in valid_entry_indices.len()..orig_count {
            let off = 6 + zero_idx * 16;
            out[off..off + 16].fill(0);
        }
        let removed = orig_count - valid_entry_indices.len();
        issues.push(format!(
            "Dropped {removed} invalid ICO directory entr{} (kept {valid_entries} valid)",
            if removed == 1 { "y" } else { "ies" }
        ));
        actions.push(format!(
            "Compacted {valid_entries} valid ICO directory entr{} while preserving image offsets",
            if valid_entries == 1 { "y" } else { "ies" }
        ));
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

    /// zlib stream (default level, header 0x78 0x9C) for one 8-bit RGB pixel row.
    fn valid_rgb_1x1_idat() -> Vec<u8> {
        let idat = miniz_oxide::deflate::compress_to_vec_zlib(&[0, 0x10, 0x20, 0x30], 6);
        assert_eq!(&idat[..2], &[0x78, 0x9C]);
        idat
    }

    fn png_chunk(out: &mut Vec<u8>, tag: &[u8; 4], payload: &[u8]) {
        out.extend_from_slice(&(payload.len() as u32).to_be_bytes());
        out.extend_from_slice(tag);
        out.extend_from_slice(payload);
        let mut h = crc32fast::Hasher::new();
        h.update(tag);
        h.update(payload);
        out.extend_from_slice(&h.finalize().to_be_bytes());
    }

    fn build_png(width: u32, height: u32, idat: &[u8]) -> Vec<u8> {
        let mut png = PNG_SIG.to_vec();
        let mut ihdr = width.to_be_bytes().to_vec();
        ihdr.extend_from_slice(&height.to_be_bytes());
        ihdr.extend_from_slice(&[8, 2, 0, 0, 0]);
        png_chunk(&mut png, b"IHDR", &ihdr);
        png_chunk(&mut png, b"IDAT", idat);
        png.extend_from_slice(&PNG_IEND);
        png
    }

    #[test]
    fn healthy_png_is_verified_decodable() {
        let png = build_png(1, 1, &valid_rgb_1x1_idat());
        let out = repair_image(FileFormat::Png, &png);
        assert_eq!(out.report.status, RepairStatus::Healthy);
        assert_eq!(out.report.verification_status, VerificationStatus::VerifiedDecodable);
        assert_eq!(out.data, png);
    }

    #[test]
    fn png_with_corrupt_pixel_stream_is_not_healthy_or_repaired() {
        // Adler-32 trailer corrupted.
        let mut idat = valid_rgb_1x1_idat();
        let n = idat.len();
        idat[n - 1] ^= 0xFF;
        let out = repair_image(FileFormat::Png, &build_png(1, 1, &idat));
        assert_eq!(out.report.status, RepairStatus::PartiallyRepaired);
        assert_ne!(out.report.verification_status, VerificationStatus::VerifiedDecodable);

        // Valid zlib stream, but far fewer scanline bytes than IHDR (64x64) implies.
        let out = repair_image(FileFormat::Png, &build_png(64, 64, &valid_rgb_1x1_idat()));
        assert_eq!(out.report.status, RepairStatus::PartiallyRepaired);

        // Empty IDAT / absurd dimensions are unrecoverable.
        let out = repair_image(FileFormat::Png, &build_png(1, 1, &[]));
        assert_eq!(out.report.status, RepairStatus::Unrecoverable);
        let out = repair_image(FileFormat::Png, &build_png(u32::MAX, 1, &valid_rgb_1x1_idat()));
        assert_eq!(out.report.status, RepairStatus::Unrecoverable);
    }

    #[test]
    fn jpeg_header_stubs_and_scanless_files_are_unrecoverable() {
        let stub = repair_image(FileFormat::Jpeg, &[0xFF, 0xD8, 0xFF, 0xD9]);
        assert_eq!(stub.report.status, RepairStatus::Unrecoverable);

        // DQT + SOF0 + DHT + SOS header but no entropy-coded bytes before EOI.
        let mut jpg = vec![0xFF, 0xD8, 0xFF, 0xDB, 0x00, 0x43, 0x00];
        jpg.extend_from_slice(&[16u8; 64]);
        jpg.extend_from_slice(&[0xFF, 0xC0, 0x00, 0x0B, 0x08, 0x00, 0x01, 0x00, 0x01, 0x01, 0x01, 0x11, 0x00]);
        jpg.extend_from_slice(STANDARD_JPEG_DHT);
        jpg.extend_from_slice(&[0xFF, 0xDA, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3F, 0x00, 0xFF, 0xD9]);
        let out = repair_image(FileFormat::Jpeg, &jpg);
        assert_eq!(out.report.status, RepairStatus::Unrecoverable);

        // A valid PNG handed to the JPEG repairer.
        let png = build_png(1, 1, &valid_rgb_1x1_idat());
        assert_eq!(repair_image(FileFormat::Jpeg, &png).report.status, RepairStatus::Unrecoverable);
    }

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
        assert_eq!(outcome.report.status, RepairStatus::PartiallyRepaired);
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
    fn bmp_with_zeroed_pixel_offset_is_repaired_but_header_stub_is_not() {
        // 2x2 24-bit BITMAPINFOHEADER BMP: 14 + 40 header bytes, 2 rows x 8 padded bytes.
        let mut bmp = vec![0u8; 54 + 16];
        bmp[0..2].copy_from_slice(b"BM");
        bmp[14] = 40;
        bmp[18] = 2;
        bmp[22] = 2;
        bmp[26] = 1;
        bmp[28] = 24;
        let outcome = repair_image(FileFormat::Bmp, &bmp);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert_eq!(u32::from_le_bytes(outcome.data[10..14].try_into().unwrap()), 54);

        // Same header with the pixel payload missing stays unrecoverable.
        let stub = repair_image(FileFormat::Bmp, &bmp[..54]);
        assert_eq!(stub.report.status, RepairStatus::Unrecoverable);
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

    /// A 64x64 RGB PNG with noisy (poorly compressible) pixels so truncation hits the IDAT.
    fn build_noisy_png(width: u32, height: u32) -> Vec<u8> {
        let mut raw = Vec::new();
        let mut seed: u32 = 0x1234_5678;
        for _ in 0..height {
            raw.push(0); // filter: none
            for _ in 0..width * 3 {
                seed ^= seed << 13;
                seed ^= seed >> 17;
                seed ^= seed << 5;
                raw.push((seed & 0xFF) as u8);
            }
        }
        let mut ihdr = Vec::new();
        ihdr.extend_from_slice(&width.to_be_bytes());
        ihdr.extend_from_slice(&height.to_be_bytes());
        ihdr.extend_from_slice(&[8, 2, 0, 0, 0]);
        let mut png = PNG_SIG.to_vec();
        png_chunk(&mut png, b"IHDR", &ihdr);
        png_chunk(
            &mut png,
            b"IDAT",
            &miniz_oxide::deflate::compress_to_vec_zlib(&raw, 6),
        );
        png.extend_from_slice(&PNG_IEND);
        png
    }

    #[test]
    fn healthy_noisy_png_is_healthy() {
        let png = build_noisy_png(64, 64);
        let outcome = repair_image(FileFormat::Png, &png);
        assert_eq!(outcome.report.status, RepairStatus::Healthy);
        assert_eq!(outcome.report.recovered_percentage, None);
    }

    #[test]
    fn png_truncated_by_20_percent_is_partially_repaired() {
        let png = build_noisy_png(64, 64);
        let cut = png.len() - png.len() / 5;
        let outcome = repair_image(FileFormat::Png, &png[..cut]);
        assert_eq!(outcome.report.status, RepairStatus::PartiallyRepaired);
        let pct = outcome.report.recovered_percentage.expect("percentage reported");
        assert!(pct < 100.0 && pct > 50.0, "unexpected percentage {pct}");
        assert!(outcome.data.ends_with(&PNG_IEND));
        assert!(outcome.report.notes.iter().any(|n| n.contains("bottom of the image")));
        assert!(!outcome.report.plain_summary.contains("Container verified"));
    }

    #[test]
    fn heic_truncated_by_15_percent_is_partially_repaired() {
        // mdat payload of 1000 bytes referenced by one iloc extent.
        let ftyp = build_box(b"ftyp", b"heic\x00\x00\x00\x00mif1heic");
        let payload_len = 1000u32;
        let build = |ext_off: u32| {
            let hdlr = build_box(b"hdlr", b"\x00\x00\x00\x00\x00\x00\x00\x00pict");
            let pitm = build_box(b"pitm", &[0, 0, 0, 0, 0, 1]);
            let mut iloc_p = vec![0, 0, 0, 0, 0x44, 0x00];
            iloc_p.extend_from_slice(&1u16.to_be_bytes());
            iloc_p.extend_from_slice(&1u16.to_be_bytes());
            iloc_p.extend_from_slice(&0u16.to_be_bytes());
            iloc_p.extend_from_slice(&1u16.to_be_bytes());
            iloc_p.extend_from_slice(&ext_off.to_be_bytes());
            iloc_p.extend_from_slice(&payload_len.to_be_bytes());
            let mut meta_p = vec![0u8; 4];
            meta_p.extend_from_slice(&hdlr);
            meta_p.extend_from_slice(&pitm);
            meta_p.extend_from_slice(&build_box(b"iloc", &iloc_p));
            build_box(b"meta", &meta_p)
        };
        // First pass to learn where the mdat payload starts, then build for real.
        let meta_len = build(0).len() as u32;
        let ext_off = ftyp.len() as u32 + meta_len + 8;
        let mut heic = ftyp.clone();
        heic.extend_from_slice(&build(ext_off));
        heic.extend_from_slice(&build_box(b"mdat", &vec![0xAB; payload_len as usize]));

        let healthy = repair_image(FileFormat::Heic, &heic);
        assert_eq!(healthy.report.status, RepairStatus::Healthy);

        let cut = heic.len() - heic.len() * 15 / 100;
        let outcome = repair_image(FileFormat::Heic, &heic[..cut]);
        assert_eq!(outcome.report.status, RepairStatus::PartiallyRepaired);
        let pct = outcome.report.recovered_percentage.expect("percentage reported");
        assert!(pct < 100.0 && pct > 50.0, "unexpected percentage {pct}");
        assert!(!outcome.report.plain_summary.contains("Container verified"));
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
        let idat = valid_rgb_1x1_idat();
        png.extend_from_slice(&(idat.len() as u32).to_be_bytes());
        png.extend_from_slice(b"IDAT");
        png.extend_from_slice(&idat);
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
        let idat = valid_rgb_1x1_idat();
        png.extend_from_slice(&(idat.len() as u32).to_be_bytes());
        png.extend_from_slice(b"IDAT");
        png.extend_from_slice(&idat);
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
        assert_eq!(outcome.report.status, RepairStatus::PartiallyRepaired);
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
        let mut idat = valid_rgb_1x1_idat();
        idat[0] = 0x00;
        idat[1] = 0x00;
        png.extend_from_slice(&(idat.len() as u32).to_be_bytes());
        png.extend_from_slice(b"IDAT");
        png.extend_from_slice(&idat);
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
        let idat = valid_rgb_1x1_idat();
        png.extend_from_slice(&(idat.len() as u32).to_be_bytes());
        png.extend_from_slice(b"IDAT");
        png.extend_from_slice(&idat);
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
        // 8 bytes of image data (PNG header signature)
        ico.extend_from_slice(&PNG_SIG);

        let outcome = repair_image(FileFormat::Ico, &ico);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert_eq!(u16::from_le_bytes([outcome.data[0], outcome.data[1]]), 0);
        assert_eq!(
            u32::from_le_bytes(outcome.data[14..18].try_into().unwrap()),
            8
        );
    }

    fn build_box(tag: &[u8; 4], payload: &[u8]) -> Vec<u8> {
        let mut out = Vec::with_capacity(8 + payload.len());
        out.extend_from_slice(&((8 + payload.len()) as u32).to_be_bytes());
        out.extend_from_slice(tag);
        out.extend_from_slice(payload);
        out
    }

    fn build_sample_heic(ext_off: u32, ext_len: u32) -> Vec<u8> {
        let ftyp = build_box(b"ftyp", b"heic\x00\x00\x00\x00mif1heic");
        let hdlr = build_box(b"hdlr", b"\x00\x00\x00\x00\x00\x00\x00\x00pict");
        let pitm = build_box(b"pitm", &[0, 0, 0, 0, 0, 1]);
        let mut iloc_p = Vec::new();
        iloc_p.extend_from_slice(&[0, 0, 0, 0]); // version 0, flags 0
        iloc_p.push(0x44); // offset_size=4, length_size=4
        iloc_p.push(0x00); // base_offset_size=0, reserved=0
        iloc_p.extend_from_slice(&1u16.to_be_bytes()); // item_count=1
        iloc_p.extend_from_slice(&1u16.to_be_bytes()); // item_id=1
        iloc_p.extend_from_slice(&0u16.to_be_bytes()); // data_ref=0
        iloc_p.extend_from_slice(&1u16.to_be_bytes()); // extent_count=1
        iloc_p.extend_from_slice(&ext_off.to_be_bytes());
        iloc_p.extend_from_slice(&ext_len.to_be_bytes());
        let iloc = build_box(b"iloc", &iloc_p);
        let mut meta_p = vec![0u8; 4]; // FullBox version/flags
        meta_p.extend_from_slice(&hdlr);
        meta_p.extend_from_slice(&pitm);
        meta_p.extend_from_slice(&iloc);
        let meta = build_box(b"meta", &meta_p);
        let mdat = build_box(b"mdat", &[1, 2, 3, 4, 5, 6, 7, 8]);
        let mut heic = Vec::new();
        heic.extend_from_slice(&ftyp);
        heic.extend_from_slice(&meta);
        heic.extend_from_slice(&mdat);
        heic
    }

    #[test]
    fn healthy_heic_stays_unchanged() {
        let heic = build_sample_heic(0, 8);
        let outcome = repair_image(FileFormat::Heic, &heic);
        assert_eq!(outcome.report.status, RepairStatus::Healthy);
        assert_eq!(outcome.report.verification_status, VerificationStatus::ContainerOnly);
        assert_eq!(outcome.data, heic);
    }

    #[test]
    fn repairs_heic_bad_box_size_and_trailing_garbage() {
        let mut heic = build_sample_heic(0, 8);
        heic.extend_from_slice(&[0xDE, 0xAD, 0xBE, 0xEF]);
        let outcome = repair_image(FileFormat::Heic, &heic);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert_eq!(outcome.data.len(), heic.len() - 4);
    }

    #[test]
    fn clamps_heic_out_of_bounds_iloc() {
        let heic = build_sample_heic(99999, 99999);
        let outcome = repair_image(FileFormat::Heic, &heic);
        // The extents point past the end of the file, so the image data is missing.
        assert_eq!(outcome.report.status, RepairStatus::PartiallyRepaired);
        assert!(outcome.report.recovered_percentage.unwrap_or(100.0) < 100.0);
        assert!(outcome
            .report
            .issues_found
            .iter()
            .any(|s| s.contains("iloc")));
    }

    fn build_sample_psd() -> Vec<u8> {
        let mut psd = Vec::new();
        psd.extend_from_slice(b"8BPS");
        psd.extend_from_slice(&1u16.to_be_bytes()); // version 1
        psd.extend_from_slice(&[0u8; 6]); // reserved
        psd.extend_from_slice(&3u16.to_be_bytes()); // RGB channels
        psd.extend_from_slice(&16u32.to_be_bytes()); // height
        psd.extend_from_slice(&16u32.to_be_bytes()); // width
        psd.extend_from_slice(&8u16.to_be_bytes()); // depth
        psd.extend_from_slice(&3u16.to_be_bytes()); // RGB color mode
        psd.extend_from_slice(&0u32.to_be_bytes()); // Color Mode Data len
        psd.extend_from_slice(&0u32.to_be_bytes()); // Image Resources len
        psd.extend_from_slice(&0u32.to_be_bytes()); // Layer & Mask len
        psd.extend_from_slice(&[0u8; 8]); // minimal Image Data
        psd
    }

    #[test]
    fn healthy_psd_stays_unchanged() {
        let psd = build_sample_psd();
        let outcome = repair_image(FileFormat::Psd, &psd);
        assert_eq!(outcome.report.status, RepairStatus::Healthy);
        assert_eq!(outcome.data, psd);
    }

    #[test]
    fn repairs_psd_reserved_bytes_and_section_overflow() {
        let mut psd = build_sample_psd();
        psd[6] = 0xAA; // bad reserved byte
        psd[26..30].copy_from_slice(&99999u32.to_be_bytes()); // Color Mode Data overflow
        let outcome = repair_image(FileFormat::Psd, &psd);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert_eq!(&outcome.data[6..12], &[0u8; 6]);
    }

    #[test]
    fn repairs_dng_bad_magic_via_tiff_engine() {
        let mut dng = Vec::new();
        dng.extend_from_slice(b"II");
        dng.extend_from_slice(&99u16.to_le_bytes()); // bad TIFF magic 42
        dng.extend_from_slice(&8u32.to_le_bytes());
        dng.extend_from_slice(&1u16.to_le_bytes());
        dng.extend_from_slice(&[0u8; 12]);
        dng.extend_from_slice(&9999u32.to_le_bytes());
        let outcome = repair_image(FileFormat::Dng, &dng);
        assert_eq!(outcome.report.detected_format, FileFormat::Dng);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert_eq!(&outcome.data[0..4], b"II*\0");
    }

    #[test]
    fn detects_truncated_tiff_and_dng_strip_extents() {
        let mut tiff = Vec::new();
        tiff.extend_from_slice(b"II");
        tiff.extend_from_slice(&42u16.to_le_bytes());
        tiff.extend_from_slice(&8u32.to_le_bytes());
        tiff.extend_from_slice(&2u16.to_le_bytes()); // 2 IFD entries
        // StripOffsets (0x0111), LONG (4), count=1, value=100
        tiff.extend_from_slice(&0x0111u16.to_le_bytes());
        tiff.extend_from_slice(&4u16.to_le_bytes());
        tiff.extend_from_slice(&1u32.to_le_bytes());
        tiff.extend_from_slice(&100u32.to_le_bytes());
        // StripByteCounts (0x0117), LONG (4), count=1, value=500 (past EOF!)
        tiff.extend_from_slice(&0x0117u16.to_le_bytes());
        tiff.extend_from_slice(&4u16.to_le_bytes());
        tiff.extend_from_slice(&1u32.to_le_bytes());
        tiff.extend_from_slice(&500u32.to_le_bytes());
        tiff.extend_from_slice(&0u32.to_le_bytes()); // next IFD = 0

        for fmt in [FileFormat::Tiff, FileFormat::Dng] {
            let outcome = repair_image(fmt, &tiff);
            assert_eq!(outcome.report.status, RepairStatus::PartiallyRepaired);
            assert!(outcome.report.issues_found.iter().any(|i| i.contains("strip")));
        }
    }

    #[test]
    fn repairs_ico_entry_with_wrong_small_size_field() {
        // Minimal valid PNG payload
        let mut png = Vec::new();
        png.extend_from_slice(&[0x89, b'P', b'N', b'G', 0x0D, 0x0A, 0x1A, 0x0A]);
        // IEND chunk: len=0, type=IEND, crc
        png.extend_from_slice(&0u32.to_be_bytes());
        png.extend_from_slice(b"IEND");
        png.extend_from_slice(&[0xAE, 0x42, 0x60, 0x82]);

        let mut ico = Vec::new();
        ico.extend_from_slice(&0u16.to_le_bytes()); // reserved
        ico.extend_from_slice(&1u16.to_le_bytes()); // type = icon
        ico.extend_from_slice(&1u16.to_le_bytes()); // count = 1
        // ICONDIRENTRY (16 bytes)
        ico.extend_from_slice(&[16, 16, 0, 0]);
        ico.extend_from_slice(&1u16.to_le_bytes());
        ico.extend_from_slice(&32u16.to_le_bytes());
        ico.extend_from_slice(&10u32.to_le_bytes()); // WRONG bytes_in_res = 10
        ico.extend_from_slice(&22u32.to_le_bytes()); // offset = 22
        ico.extend_from_slice(&png);

        let outcome = repair_image(FileFormat::Ico, &ico);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        let fixed_size = u32::from_le_bytes([
            outcome.data[14],
            outcome.data[15],
            outcome.data[16],
            outcome.data[17],
        ]) as usize;
        assert_eq!(fixed_size, png.len());
    }

    #[test]
    fn truncated_jpeg_missing_eoi_is_partially_repaired() {
        let mut jpg = Vec::new();
        jpg.extend_from_slice(&[0xFF, 0xD8]); // SOI
        jpg.extend_from_slice(&[0xFF, 0xDB, 0x00, 0x04, 0x00, 0x01]); // minimal DQT
        jpg.extend_from_slice(&[0xFF, 0xC0, 0x00, 0x08, 0x08, 0x00, 0x01, 0x00, 0x01, 0x01]); // SOF0
        jpg.extend_from_slice(&[0xFF, 0xDA, 0x00, 0x05, 0x01, 0x01, 0x00]); // SOS
        jpg.extend_from_slice(&[0x12, 0x34, 0x56]); // truncated scan data, no EOI

        let outcome = repair_image(FileFormat::Jpeg, &jpg);
        assert_eq!(outcome.report.status, RepairStatus::PartiallyRepaired);
        assert!(outcome.data.ends_with(&[0xFF, 0xD9]));
    }

    #[test]
    fn strips_leading_garbage_before_png_and_gif() {
        // PNG with leading junk
        let mut png = b"JUNK_PREFIX_1234".to_vec();
        png.extend_from_slice(&PNG_SIG);
        png.extend_from_slice(&13u32.to_be_bytes());
        png.extend_from_slice(b"IHDR");
        png.extend_from_slice(&1u32.to_be_bytes()); // width 1
        png.extend_from_slice(&1u32.to_be_bytes()); // height 1
        png.extend_from_slice(&[8, 2, 0, 0, 0]);
        png.extend_from_slice(&[0; 4]); // crc (will be fixed)
        let idat = valid_rgb_1x1_idat();
        png.extend_from_slice(&(idat.len() as u32).to_be_bytes());
        png.extend_from_slice(b"IDAT");
        png.extend_from_slice(&idat);
        png.extend_from_slice(&[0; 4]);
        let png_out = repair_image(FileFormat::Png, &png);
        assert_eq!(png_out.report.status, RepairStatus::Repaired);
        assert!(png_out.data.starts_with(&PNG_SIG));

        // GIF with leading junk
        let mut gif = b"CARVED_JUNK".to_vec();
        gif.extend_from_slice(b"GIF89a");
        gif.extend_from_slice(&16u16.to_le_bytes()); // width
        gif.extend_from_slice(&16u16.to_le_bytes()); // height
        gif.extend_from_slice(&[0, 0, 0]);
        gif.push(0x3B);
        let gif_out = repair_image(FileFormat::Gif, &gif);
        assert_eq!(gif_out.report.status, RepairStatus::Repaired);
        assert!(gif_out.data.starts_with(b"GIF89a"));
    }

    #[test]
    fn rejects_noise_and_zeros_for_all_image_formats() {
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

        let formats = [
            FileFormat::Jpeg,
            FileFormat::Png,
            FileFormat::Webp,
            FileFormat::Gif,
            FileFormat::Bmp,
            FileFormat::Tiff,
            FileFormat::Ico,
            FileFormat::Heic,
            FileFormat::Psd,
            FileFormat::Dng,
        ];
        for fmt in formats {
            for (label, input) in [("zeros", &zeros), ("noise", &noise)] {
                let outcome = repair_image(fmt, input);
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
    fn seeded_random_inputs_are_rejected_across_sizes() {
        let mut state = 0xD1B5_4A32_D192_ED03u64;
        let mut next_u64 = || {
            state ^= state << 13;
            state ^= state >> 7;
            state ^= state << 17;
            state
        };

        let formats = [
            FileFormat::Gif,
            FileFormat::Webp,
            FileFormat::Ico,
            FileFormat::Bmp,
        ];
        for fmt in formats {
            let mut accepted = 0usize;
            for idx in 0..3000 {
                let len = if idx % 3 == 0 {
                    1 + (next_u64() as usize % 64)
                } else {
                    65 + (next_u64() as usize % 8127)
                };
                let buf: Vec<u8> = (0..len).map(|_| (next_u64() & 0xFF) as u8).collect();
                let outcome = repair_image(fmt, &buf);
                if outcome.report.status != RepairStatus::Unrecoverable {
                    accepted += 1;
                }
            }
            assert_eq!(
                accepted, 0,
                "expected 0 false successes for {fmt:?} across 3,000 random inputs, got {accepted}"
            );
        }
    }

    #[test]
    fn jpeg_fill_byte_before_eoi_does_not_duplicate_eoi() {
        let mut jpeg = Vec::new();
        jpeg.extend_from_slice(&[0xFF, 0xD8]); // SOI
        jpeg.extend_from_slice(&[0xFF, 0xDB, 0x00, 0x43]);
        jpeg.resize(jpeg.len() + 65, 1);
        jpeg.extend_from_slice(&[0xFF, 0xC0, 0x00, 0x0B, 8, 0, 1, 0, 1, 1, 1, 0x11, 0]);
        jpeg.extend_from_slice(&[0xFF, 0xC4, 0x00, 0x04, 0x00, 0x00]);
        jpeg.extend_from_slice(&[0xFF, 0xDA, 0x00, 0x08, 1, 1, 0, 0, 63, 0]);
        jpeg.extend_from_slice(&[0x12, 0x34, 0xFF, 0xFF, 0xD9]);
        let outcome = repair_image(FileFormat::Jpeg, &jpeg);
        assert!(outcome.data.ends_with(&[0xFF, 0xD9]));
        let eoi_count = outcome.data.windows(2).filter(|w| w == &[0xFF, 0xD9]).count();
        assert_eq!(eoi_count, 1, "expected a single EOI marker");
    }

    #[test]
    fn png_truncated_iend_crc_is_not_healthy() {
        let mut png = vec![0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];
        // Minimal 13-byte IHDR with valid CRC
        let mut ihdr = Vec::new();
        ihdr.extend_from_slice(b"IHDR");
        ihdr.extend_from_slice(&1u32.to_be_bytes());
        ihdr.extend_from_slice(&1u32.to_be_bytes());
        ihdr.extend_from_slice(&[8, 2, 0, 0, 0]);
        let ihdr_crc = crc32fast::hash(&ihdr);
        png.extend_from_slice(&13u32.to_be_bytes());
        png.extend_from_slice(&ihdr);
        png.extend_from_slice(&ihdr_crc.to_be_bytes());
        // IEND with truncated 2-byte CRC
        png.extend_from_slice(&0u32.to_be_bytes());
        png.extend_from_slice(b"IEND");
        png.extend_from_slice(&[0xAE, 0x42]);
        let outcome = repair_image(FileFormat::Png, &png);
        assert_ne!(outcome.report.status, RepairStatus::Healthy);
    }

    #[test]
    fn webp_nonzero_odd_pad_preserves_following_vp8_chunk() {
        let mut body = Vec::new();
        body.extend_from_slice(b"EXIF");
        body.extend_from_slice(&3u32.to_le_bytes());
        body.extend_from_slice(b"abc");
        body.push(0xFF); // non-zero odd pad byte
        body.extend_from_slice(b"VP8 ");
        body.extend_from_slice(&4u32.to_le_bytes());
        body.extend_from_slice(&[1, 2, 3, 4]);
        let mut webp = Vec::new();
        webp.extend_from_slice(b"RIFF");
        webp.extend_from_slice(&((body.len() + 4) as u32).to_le_bytes());
        webp.extend_from_slice(b"WEBP");
        webp.extend_from_slice(&body);
        let outcome = repair_image(FileFormat::Webp, &webp);
        assert!(outcome.data.windows(4).any(|w| w == b"VP8 "));
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
    }

    #[test]
    fn ico_compacts_invalid_first_entry_and_keeps_valid_second() {
        let mut ico = Vec::new();
        // ICONDIR header: reserved=0, type=1, count=2
        ico.extend_from_slice(&[0, 0, 1, 0, 2, 0]);
        // Entry 0: invalid reserved byte + bad offset
        let mut e0 = [0u8; 16];
        e0[3] = 0xFF;
        e0[6] = 32;
        ico.extend_from_slice(&e0);
        // Entry 1: valid PNG payload at offset 6 + 32 = 38
        let mut png = vec![0x89, b'P', b'N', b'G', 0x0D, 0x0A, 0x1A, 0x0A];
        png.extend_from_slice(&0u32.to_be_bytes());
        png.extend_from_slice(b"IEND");
        png.extend_from_slice(&[0xAE, 0x42, 0x60, 0x82]);
        let mut e1 = [0u8; 16];
        e1[6] = 32; // bpp
        e1[8..12].copy_from_slice(&(png.len() as u32).to_le_bytes());
        e1[12..16].copy_from_slice(&38u32.to_le_bytes());
        ico.extend_from_slice(&e1);
        ico.extend_from_slice(&png);

        let outcome = repair_image(FileFormat::Ico, &ico);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert_eq!(u16::from_le_bytes([outcome.data[4], outcome.data[5]]), 1);
        // Compacted entry 0 must point to offset 38 (the valid PNG payload)
        assert_eq!(
            u32::from_le_bytes(outcome.data[18..22].try_into().unwrap()),
            38
        );
    }

    #[test]
    fn tiff_oob_strip_offsets_pointer_is_not_healthy() {
        let mut tiff = Vec::new();
        tiff.extend_from_slice(b"II*\0");
        tiff.extend_from_slice(&8u32.to_le_bytes());
        tiff.extend_from_slice(&1u16.to_le_bytes()); // 1 IFD entry
        // Tag 0x0111 (StripOffsets), LONG (4), count 2, offset 9999 (past EOF)
        tiff.extend_from_slice(&0x0111u16.to_le_bytes());
        tiff.extend_from_slice(&4u16.to_le_bytes());
        tiff.extend_from_slice(&2u32.to_le_bytes());
        tiff.extend_from_slice(&9999u32.to_le_bytes());
        tiff.extend_from_slice(&0u32.to_le_bytes()); // next IFD
        let outcome = repair_image(FileFormat::Tiff, &tiff);
        assert_ne!(outcome.report.status, RepairStatus::Healthy);
    }

    #[test]
    fn heic_iloc_empty_extent_sizes_does_not_spin() {
        let mut iloc = Vec::new();
        iloc.extend_from_slice(&0u32.to_be_bytes()); // size placeholder
        iloc.extend_from_slice(b"iloc");
        iloc.extend_from_slice(&[0, 0, 0, 0]); // version 0, flags 0
        iloc.extend_from_slice(&[0x00, 0x00]); // offset/length/base/index = 0
        iloc.extend_from_slice(&100u16.to_be_bytes()); // declared item_count
        for _ in 0..10 {
            iloc.extend_from_slice(&1u16.to_be_bytes()); // item_id
            iloc.extend_from_slice(&0u16.to_be_bytes()); // data_ref_idx
            iloc.extend_from_slice(&0xFFFFu16.to_be_bytes()); // huge extent_count with 0 step
        }
        let iloc_len = iloc.len() as u32;
        iloc[0..4].copy_from_slice(&iloc_len.to_be_bytes());

        let mut meta = Vec::new();
        meta.extend_from_slice(&((12 + iloc.len()) as u32).to_be_bytes());
        meta.extend_from_slice(b"meta");
        meta.extend_from_slice(&[0, 0, 0, 0]);
        meta.extend_from_slice(&iloc);

        let mut heic = Vec::new();
        heic.extend_from_slice(&16u32.to_be_bytes());
        heic.extend_from_slice(b"ftypheic");
        heic.extend_from_slice(&0u32.to_be_bytes());
        heic.extend_from_slice(&meta);
        heic.extend_from_slice(&12u32.to_be_bytes());
        heic.extend_from_slice(b"mdat1234");

        let start = std::time::Instant::now();
        let _ = repair_image(FileFormat::Heic, &heic);
        assert!(start.elapsed().as_millis() < 200);
    }

    #[test]
    fn issue_21_webp_missing_riff_reports_clear_message() {
        let header: [u8; 32] = [
            0x4B, 0x77, 0x76, 0x77, 0x6B, 0xB6, 0x27, 0x3D, 0x4C, 0x9A, 0x6A, 0x77, 0xF2, 0xB9,
            0x71, 0x4B, 0xBF, 0x3F, 0xC6, 0xAD, 0x57, 0xF7, 0x61, 0x16, 0xF5, 0x4D, 0xEC, 0x73,
            0x98, 0x4E, 0x0D, 0x9C,
        ];
        let outcome = repair_image(FileFormat::Webp, &header);
        assert_eq!(outcome.report.status, RepairStatus::Unrecoverable);
        assert!(
            !outcome.report.plain_summary.contains("after RIFF header"),
            "summary must not mention 'after RIFF header': {}",
            outcome.report.plain_summary
        );
        assert!(
            outcome
                .report
                .issues_found
                .iter()
                .all(|i| !i.contains("after RIFF header")),
            "issues must not mention 'after RIFF header': {:?}",
            outcome.report.issues_found
        );
        assert_eq!(
            outcome.report.plain_summary,
            "No RIFF/WEBP signature found. This file does not look like a WebP image."
        );
        assert!(
            outcome
                .report
                .issues_found
                .iter()
                .any(|i| i == "Corrupted RIFF header in WebP")
        );
        assert!(
            outcome
                .report
                .issues_found
                .iter()
                .any(|i| i == "Corrupted WEBP FourCC marker")
        );
    }
}
