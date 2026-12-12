use repair_core::{
    FileFormat, RepairOutcome, RepairReport, RepairStatus, VerificationStatus,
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
    while pos + 8 <= data.len() {
        let size = u32::from_be_bytes([data[pos], data[pos + 1], data[pos + 2], data[pos + 3]]) as usize;
        let tag = &data[pos + 4..pos + 8];
        if size < 8 || pos + size > data.len() {
            break;
        }
        if tag == target {
            return Some(&data[pos..pos + size]);
        }
        pos += size;
    }
    None
}

fn find_all_child_boxes<'a>(data: &'a [u8], target: &[u8; 4]) -> Vec<&'a [u8]> {
    let mut out = Vec::new();
    let mut pos = 0usize;
    while pos + 8 <= data.len() {
        let size = u32::from_be_bytes([data[pos], data[pos + 1], data[pos + 2], data[pos + 3]]) as usize;
        let tag = &data[pos + 4..pos + 8];
        if size < 8 || pos + size > data.len() {
            break;
        }
        if tag == target {
            out.push(&data[pos..pos + size]);
        }
        pos += size;
    }
    out
}

fn default_ftyp(format: FileFormat) -> Vec<u8> {
    let mut payload = Vec::with_capacity(16);
    if format == FileFormat::Mov {
        payload.extend_from_slice(b"qt  ");
        payload.extend_from_slice(&0x00000200u32.to_be_bytes());
        payload.extend_from_slice(b"qt  ");
    } else {
        payload.extend_from_slice(b"isom");
        payload.extend_from_slice(&0x00000200u32.to_be_bytes());
        payload.extend_from_slice(b"isomiso2avc1mp41");
    }
    build_box(b"ftyp", &payload)
}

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
        if has_mdat && !has_moov {
            let ftyp = default_ftyp(format);
            let mut with_ftyp = Vec::with_capacity(ftyp.len() + out.len());
            with_ftyp.extend_from_slice(&ftyp);
            with_ftyp.extend_from_slice(&out);
            out = with_ftyp;
            actions.push("Restored default `ftyp` container header".to_string());
        }
    }
    if !has_moov {
        issues.push("Missing `moov` index atom (common on interrupted recordings)".to_string());
        notes.push("Without a `moov` atom, players do not know video dimensions, codec parameters, or frame timestamps. Upload a working reference video from the same camera/app below to rebuild `moov` locally.".to_string());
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
    while pos + 8 <= broken_bytes.len() {
        let size32 = u32::from_be_bytes([
            broken_bytes[pos],
            broken_bytes[pos + 1],
            broken_bytes[pos + 2],
            broken_bytes[pos + 3],
        ]) as usize;
        let tag = &broken_bytes[pos + 4..pos + 8];
        if tag == b"mdat" {
            let end = if size32 == 0 || pos + size32 > broken_bytes.len() {
                broken_bytes.len()
            } else {
                pos + size32
            };
            return Some(&broken_bytes[pos + 8..end]);
        }
        if size32 < 8 || pos + size32 > broken_bytes.len() {
            break;
        }
        pos += size32;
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

    RepairOutcome {
        report: RepairReport {
            detected_format: format,
            status: RepairStatus::Repaired,
            verification_status: VerificationStatus::ContainerOnly,
            plain_summary: format!(
                "Rebuilt `moov` index atom ({sample_count} video frames) using your reference video."
            ),
            original_size: broken_bytes.len(),
            repaired_size: out.len(),
            issues_found: vec!["Missing `moov` index atom".to_string()],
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

    #[test]
    fn repairs_mp4_zeroed_mdat_size_with_moov() {
        let mut mp4 = Vec::new();
        mp4.extend_from_slice(&16u32.to_be_bytes());
        mp4.extend_from_slice(b"ftypisom");
        mp4.extend_from_slice(&[0u8; 4]);
        mp4.extend_from_slice(&8u32.to_be_bytes());
        mp4.extend_from_slice(b"moov");
        mp4.extend_from_slice(&0u32.to_be_bytes());
        mp4.extend_from_slice(b"mdat");
        mp4.extend_from_slice(&[1, 2, 3, 4]);

        let outcome = repair_video(FileFormat::Mp4, &mp4);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        let fixed_mdat = u32::from_be_bytes(outcome.data[24..28].try_into().unwrap());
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
        assert!(find_child_box(&outcome.data, b"moov").is_some());
        assert!(outcome.report.plain_summary.contains("2 video frames"));
    }
}
