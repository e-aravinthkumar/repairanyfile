use repair_core::{
    FileFormat, RepairOutcome, RepairReport, RepairStatus, VerificationStatus,
    is_valid_id3v2_header, looks_like_base64,
};

/// Repair a WAV or MP3 audio byte buffer.
pub fn repair_audio(format: FileFormat, bytes: &[u8]) -> RepairOutcome {
    match format {
        FileFormat::Wav => repair_wav(bytes),
        FileFormat::Mp3 => repair_mp3(bytes),
        _ => RepairOutcome {
            report: RepairReport {
                detected_format: format,
                status: RepairStatus::Unrecoverable,
                verification_status: VerificationStatus::Unreadable,
                plain_summary: "This file is not a supported audio format.".to_string(),
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: vec!["Not a supported audio format".to_string()],
                actions_taken: Vec::new(),
                notes: vec!["Supported audio formats: WAV, MP3.".to_string()],
                recovered_percentage: None,
            },
            data: bytes.to_vec(),
        },
    }
}

fn repair_wav(bytes: &[u8]) -> RepairOutcome {
    let mut issues = Vec::new();
    let mut actions = Vec::new();
    let mut out = if (bytes.len() >= 12 && &bytes[0..4] == b"RIFF" && &bytes[8..12] == b"WAVE")
        || bytes.starts_with(b"RF64")
        || bytes.starts_with(b"BW64")
    {
        bytes.to_vec()
    } else if let Some(riff_off) = bytes
        .windows(12)
        .position(|w| &w[0..4] == b"RIFF" && &w[8..12] == b"WAVE")
    {
        if riff_off > 0 {
            issues.push(format!(
                "Found {riff_off} leading garbage byte(s) before RIFF/WAVE header"
            ));
            actions.push(format!(
                "Stripped {riff_off} leading garbage byte(s) before WAV header"
            ));
        }
        bytes[riff_off..].to_vec()
    } else {
        bytes.to_vec()
    };

    if out.len() < 12 {
        return RepairOutcome {
            report: RepairReport {
                detected_format: FileFormat::Wav,
                status: RepairStatus::Unrecoverable,
                verification_status: VerificationStatus::Unreadable,
                plain_summary: "WAV file is too small to contain a valid RIFF header.".to_string(),
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: vec!["WAV file is too small (< 12 bytes)".to_string()],
                actions_taken: Vec::new(),
                notes: vec!["A valid WAV RIFF header requires at least 12 bytes.".to_string()],
                recovered_percentage: None,
            },
            data: out,
        };
    }

    if out.starts_with(b"RF64") || out.starts_with(b"BW64") {
        let kind = if out.starts_with(b"BW64") { "BW64" } else { "RF64" };
        return RepairOutcome {
            report: RepairReport {
                detected_format: FileFormat::Wav,
                status: RepairStatus::Unrecoverable,
                verification_status: VerificationStatus::Unreadable,
                plain_summary: format!("{kind} (>4 GB) WAV files exceed browser WebAssembly limits."),
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: vec![format!("Unsupported {kind} (>4 GB) WAV container")],
                actions_taken: Vec::new(),
                notes: vec!["Standard RIFF WAV supports up to 4 GB; 64-bit RF64/BW64 containers cannot be processed safely with 32-bit RIFF sizes. Use `ffmpeg -i input.wav -c copy output.wav` on desktop.".to_string()],
                recovered_percentage: None,
            },
            data: out,
        };
    }

    let (header_issues, header_actions) =
        repair_core::riff::validate_and_fix_header(&mut out, b"WAVE", "WAV");
    issues.extend(header_issues);
    actions.extend(header_actions);

    // Walk subchunks starting at offset 12 to read `block_align` and fix `data` subchunk size
    let mut pos = 12usize;
    let mut found_fmt = false;
    let mut found_data = false;
    let mut block_align = 0usize;
    while pos + 8 <= out.len() {
        let chunk_id = [out[pos], out[pos + 1], out[pos + 2], out[pos + 3]];
        let chunk_size =
            u32::from_le_bytes([out[pos + 4], out[pos + 5], out[pos + 6], out[pos + 7]]) as usize;
        let payload_start = pos + 8;

        if &chunk_id == b"fmt " {
            found_fmt = true;
            if payload_start + 14 <= out.len() && chunk_size >= 14 {
                block_align =
                    u16::from_le_bytes([out[payload_start + 12], out[payload_start + 13]]) as usize;
            }
        }

        if &chunk_id == b"data" {
            found_data = true;
            let padded_declared = chunk_size.saturating_add(chunk_size & 1);
            let declared_end = payload_start.saturating_add(padded_declared);
            let is_aligned = block_align <= 1 || chunk_size.is_multiple_of(block_align);
            let has_valid_trailing_chunk = chunk_size > 0
                && is_aligned
                && declared_end <= out.len()
                && (declared_end == out.len()
                    || out.get(declared_end..declared_end + 4).is_some_and(|tag| {
                        matches!(
                            tag,
                            b"LIST"
                                | b"bext"
                                | b"id3 "
                                | b"ID3 "
                                | b"fact"
                                | b"smpl"
                                | b"cue "
                                | b"PEAK"
                                | b"JUNK"
                                | b"PAD "
                                | b"acid"
                                | b"inst"
                                | b"DISP"
                                | b"CSET"
                                | b"iXML"
                                | b"axml"
                                | b"cart"
                                | b"FLLR"
                        )
                    }));
            if has_valid_trailing_chunk {
                // Preserve intact `data` chunk and any valid trailing metadata chunks.
                pos = declared_end;
                continue;
            }
            let mut actual_data_len = out.len() - payload_start;
            if block_align > 1 && !actual_data_len.is_multiple_of(block_align) {
                let aligned = actual_data_len - (actual_data_len % block_align);
                let dropped = actual_data_len - aligned;
                out.truncate(payload_start + aligned);
                actual_data_len = aligned;
                issues.push(format!(
                    "WAV `data` payload had {dropped} trailing unaligned byte(s)"
                ));
                actions.push(format!(
                    "Trimmed {dropped} trailing byte(s) to match {block_align}-byte sample frame alignment"
                ));
                let updated_riff = (out.len() - 8) as u32;
                out[4..8].copy_from_slice(&updated_riff.to_le_bytes());
            }
            if chunk_size != actual_data_len {
                out[pos + 4..pos + 8].copy_from_slice(&(actual_data_len as u32).to_le_bytes());
                issues.push(format!(
                    "Truncated or zeroed WAV `data` chunk size (header={}, actual={})",
                    chunk_size, actual_data_len
                ));
                actions.push("Updated WAV `data` subchunk size to match audio payload".to_string());
            }
            break;
        }

        let padded = chunk_size.saturating_add(chunk_size & 1);
        if payload_start.saturating_add(padded) > out.len() {
            break;
        }
        pos = payload_start + padded;
    }

    if !found_fmt {
        issues.push("Could not locate `fmt ` audio format chunk".to_string());
    }
    if !found_data {
        issues.push("Could not locate `data` audio chunk".to_string());
    }

    let mut notes = Vec::new();
    let status = if !found_fmt || !found_data {
        notes.push("A playable WAV requires both a `fmt ` format chunk and a `data` audio chunk.".to_string());
        RepairStatus::Unrecoverable
    } else if issues.is_empty() {
        actions.push("Verified WAV RIFF header and `data` chunk".to_string());
        notes.push("WAV container and `data` chunk sizes are already valid.".to_string());
        RepairStatus::Healthy
    } else {
        RepairStatus::Repaired
    };

    let (verification_status, plain_summary, recovered_percentage) = match status {
        RepairStatus::Healthy => (
            VerificationStatus::ContainerOnly,
            "WAV container and audio data headers are already valid.".to_string(),
            Some(100.0),
        ),
        RepairStatus::Repaired => (
            VerificationStatus::ContainerOnly,
            "Recalculated WAV RIFF and audio data chunk sizes.".to_string(),
            Some(100.0),
        ),
        RepairStatus::Unrecoverable => (
            VerificationStatus::Unreadable,
            "WAV file is missing required `fmt ` or `data` chunks and cannot be recovered.".to_string(),
            None,
        ),
        _ => (
            VerificationStatus::ContainerOnly,
            "Repaired WAV RIFF header, but no audio `data` chunk was found.".to_string(),
            None,
        ),
    };

    RepairOutcome {
        report: RepairReport {
            detected_format: FileFormat::Wav,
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

/// Computes MPEG-1/2/2.5 Layer III frame size in bytes if the 4-byte header is valid.
fn mpeg_frame_len(header: &[u8]) -> Option<usize> {
    if header.len() < 4 || header[0] != 0xFF || (header[1] & 0xE0) != 0xE0 {
        return None;
    }
    let version_bits = (header[1] >> 3) & 0x03;
    let layer_bits = (header[1] >> 1) & 0x03;
    let bitrate_idx = (header[2] >> 4) & 0x0F;
    let sample_idx = (header[2] >> 2) & 0x03;
    let padding = ((header[2] >> 1) & 0x01) as usize;

    // Reserved version (1), reserved layer (0), invalid bitrate (0 or 15), reserved sample rate (3)
    if version_bits == 1 || layer_bits != 1 || bitrate_idx == 0 || bitrate_idx == 15 || sample_idx == 3
    {
        return None;
    }

    const BITRATES_V1_L3: [u32; 16] = [
        0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0,
    ];
    const BITRATES_V2_L3: [u32; 16] = [
        0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0,
    ];
    const SAMPLES_V1: [u32; 4] = [44100, 48000, 32000, 0];
    const SAMPLES_V2: [u32; 4] = [22050, 24000, 16000, 0];
    const SAMPLES_V25: [u32; 4] = [11025, 12000, 8000, 0];

    let (bitrate_kbps, sample_rate, coef) = match version_bits {
        3 => (
            BITRATES_V1_L3[bitrate_idx as usize],
            SAMPLES_V1[sample_idx as usize],
            144u32,
        ),
        2 => (
            BITRATES_V2_L3[bitrate_idx as usize],
            SAMPLES_V2[sample_idx as usize],
            72u32,
        ),
        0 => (
            BITRATES_V2_L3[bitrate_idx as usize],
            SAMPLES_V25[sample_idx as usize],
            72u32,
        ),
        _ => return None,
    };

    if bitrate_kbps == 0 || sample_rate == 0 {
        return None;
    }

    let len = (coef * bitrate_kbps * 1000 / sample_rate) as usize + padding;
    if len < 4 {
        None
    } else {
        Some(len)
    }
}

/// Stream parameters that must stay constant across consecutive frames: (MPEG version bits,
/// layer bits, sample-rate index).
fn mpeg_stream_params(header: &[u8]) -> Option<(u8, u8, u8)> {
    mpeg_frame_len(header)?;
    Some(((header[1] >> 3) & 0x03, (header[1] >> 1) & 0x03, (header[2] >> 2) & 0x03))
}

/// Minimum run of consecutive, parameter-matching frames required to (re)acquire sync.
const MP3_SYNC_RUN: usize = 3;

/// Counts consecutive complete frames starting at `pos` whose headers share the same
/// version/layer/sample rate (stopping at `MP3_SYNC_RUN`). Also reports whether the run
/// ends exactly at end-of-file (no room for another header).
fn mp3_sync_run(bytes: &[u8], pos: usize) -> (usize, bool) {
    let Some(params) = mpeg_stream_params(&bytes[pos..]) else {
        return (0, false);
    };
    let mut cursor = pos;
    let mut run = 0usize;
    while run < MP3_SYNC_RUN && cursor + 4 <= bytes.len() {
        if mpeg_stream_params(&bytes[cursor..]) != Some(params) {
            return (run, false);
        }
        let Some(len) = mpeg_frame_len(&bytes[cursor..]) else {
            return (run, false);
        };
        if cursor + len > bytes.len() {
            return (run, false);
        }
        cursor += len;
        run += 1;
    }
    (run, run < MP3_SYNC_RUN && cursor + 4 > bytes.len())
}

/// Returns the byte offset where a `Xing`/`Info` VBR tag sits inside an MPEG Layer III frame.
fn xing_tag_offset(header: &[u8]) -> Option<usize> {
    if header.len() < 4 {
        return None;
    }
    let version_bits = (header[1] >> 3) & 0x03;
    let is_mono = ((header[3] >> 6) & 0x03) == 0x03;
    let side_info_len = match (version_bits, is_mono) {
        (3, true) => 17,
        (3, false) => 32,
        (2 | 0, true) => 9,
        (2 | 0, false) => 17,
        _ => return None,
    };
    Some(4 + side_info_len)
}

fn repair_mp3(bytes: &[u8]) -> RepairOutcome {
    let mut issues = Vec::new();
    let mut actions = Vec::new();
    let mut out = Vec::with_capacity(bytes.len());

    let mut pos = 0usize;
    if let Some(end) = is_valid_id3v2_header(bytes) {
        if end < bytes.len() {
            out.extend_from_slice(&bytes[..end]);
            pos = end;
        }
        // If the declared tag covers the entire file or extends past EOF,
        // treat the header as invalid and scan for MPEG frames from byte 0.
    }

    let audio_start = out.len();
    let mut valid_frames = 0usize;
    let mut audio_frame_offsets: Vec<usize> = Vec::new();
    let mut xing_frame_info: Option<(usize, usize, usize)> = None; // (tag_offset_in_out, frame_start_in_out, frame_len)
    let mut skipped_bytes = 0usize;
    let mut needs_consecutive_verify = true;
    let mut locked_params: Option<(u8, u8, u8)> = None;

    while pos + 4 <= bytes.len() {
        if let Some(frame_len) = mpeg_frame_len(&bytes[pos..]) {
            if pos + frame_len <= bytes.len() {
                // When (re)acquiring sync from the start or after garbage, require a run of
                // MP3_SYNC_RUN consecutive Layer III frames with identical version/layer/sample
                // rate, so repeated 0xFF 0xE0.. noise never syncs. A shorter run is accepted only
                // as the tail of a stream that already had a full verified run, ending at EOF.
                // Once locked, every frame must keep the same stream parameters.
                let next_pos = pos + frame_len;
                let params = mpeg_stream_params(&bytes[pos..]);
                let confirmed = if needs_consecutive_verify {
                    let (run, ends_at_eof) = mp3_sync_run(bytes, pos);
                    run >= MP3_SYNC_RUN
                        || (run >= 1
                            && ends_at_eof
                            && valid_frames >= MP3_SYNC_RUN
                            && params == locked_params)
                } else {
                    params == locked_params
                };

                if confirmed {
                    let frame_slice = &bytes[pos..next_pos];
                    let tag_rel = xing_tag_offset(frame_slice);
                    let has_xing_magic = tag_rel
                        .and_then(|off| frame_slice.get(off..off + 4))
                        .is_some_and(|m| m == b"Xing" || m == b"Info");

                    // Strip zeroed Xing/Info VBR header frame if another audio frame follows
                    let is_empty_xing = valid_frames == 0
                        && next_pos + 4 <= bytes.len()
                        && has_xing_magic
                        && tag_rel
                            .and_then(|off| frame_slice.get(off + 4..off + 8))
                            .is_some_and(|f| f == [0, 0, 0, 0]);

                    if is_empty_xing {
                        issues.push("Corrupted empty Xing/Info VBR header frame".to_string());
                        actions.push("Stripped empty Xing/Info VBR header frame".to_string());
                    } else {
                        let rel_offset = out.len() - audio_start;
                        if valid_frames == 0 && has_xing_magic {
                            if let Some(off) = tag_rel {
                                xing_frame_info = Some((out.len() + off, out.len(), frame_len));
                            }
                        } else {
                            audio_frame_offsets.push(rel_offset);
                        }
                        out.extend_from_slice(frame_slice);
                        valid_frames += 1;
                    }
                    pos = next_pos;
                    needs_consecutive_verify = false;
                    locked_params = params;
                    continue;
                }
            } else if !needs_consecutive_verify
                && locked_params == mpeg_stream_params(&bytes[pos..])
                && valid_frames > 0
            {
                issues.push("Truncated final MPEG audio frame".to_string());
                actions.push("Dropped incomplete trailing MPEG frame".to_string());
                break;
            }
        }
        pos += 1;
        skipped_bytes += 1;
        needs_consecutive_verify = true;
    }

    if skipped_bytes > 0 {
        issues.push(format!(
            "Found {skipped_bytes} bytes of out-of-sync garbage between MPEG frames"
        ));
        actions.push(format!(
            "Resynchronized {valid_frames} valid MPEG frames and stripped {skipped_bytes} corrupt bytes"
        ));
    }

    // Validate and rebuild stale Xing/Info VBR frame count, byte count, and seek TOC.
    if let Some((tag_pos, frame_start, xing_len)) = xing_frame_info {
        let xing_frame_end = frame_start.saturating_add(xing_len).min(out.len());
        let actual_audio_frames = audio_frame_offsets.len();
        let actual_total_bytes = out.len().saturating_sub(audio_start);
        if actual_audio_frames > 0 && tag_pos.saturating_add(8) <= xing_frame_end {
            let flags = u32::from_be_bytes([
                out[tag_pos + 4],
                out[tag_pos + 5],
                out[tag_pos + 6],
                out[tag_pos + 7],
            ]);
            let mut cursor = tag_pos + 8;
            let mut patched_xing = false;

            if (flags & 0x01) != 0 && cursor.saturating_add(4) <= xing_frame_end {
                let stored_frames = u32::from_be_bytes([
                    out[cursor],
                    out[cursor + 1],
                    out[cursor + 2],
                    out[cursor + 3],
                ]);
                let expected = actual_audio_frames as u32;
                if stored_frames != expected {
                    out[cursor..cursor + 4].copy_from_slice(&expected.to_be_bytes());
                    issues.push(format!(
                        "Xing/Info VBR frame count mismatch (header={stored_frames}, actual={expected})"
                    ));
                    actions.push("Rebuilt Xing/Info VBR frame count".to_string());
                    patched_xing = true;
                }
                cursor += 4;
            }

            if (flags & 0x02) != 0 && cursor.saturating_add(4) <= xing_frame_end {
                let stored_bytes = u32::from_be_bytes([
                    out[cursor],
                    out[cursor + 1],
                    out[cursor + 2],
                    out[cursor + 3],
                ]);
                let expected = actual_total_bytes as u32;
                if stored_bytes != expected {
                    out[cursor..cursor + 4].copy_from_slice(&expected.to_be_bytes());
                    issues.push(format!(
                        "Xing/Info VBR byte count mismatch (header={stored_bytes}, actual={expected})"
                    ));
                    actions.push("Rebuilt Xing/Info VBR byte count".to_string());
                    patched_xing = true;
                }
                cursor += 4;
            }

            if (flags & 0x04) != 0
                && patched_xing
                && cursor.saturating_add(100) <= xing_frame_end
                && actual_total_bytes > 0
            {
                for i in 0..100usize {
                    let frame_idx = (i * actual_audio_frames) / 100;
                    let byte_off = audio_frame_offsets[frame_idx];
                    let entry = ((byte_off as u64 * 256) / actual_total_bytes as u64).min(255) as u8;
                    out[cursor + i] = entry;
                }
                actions.push("Rebuilt 100-entry Xing/Info VBR seek TOC".to_string());
            }
        }
    }

    let mut notes = Vec::new();
    let status = if valid_frames == 0 {
        notes.push("No valid MPEG Layer III frame sync headers were found in the file.".to_string());
        let after_sig = bytes.get(3..).unwrap_or(bytes);
        if looks_like_base64(after_sig) || looks_like_base64(bytes) {
            notes.push("The content looks like Base64 text, not audio data.".to_string());
        }
        RepairStatus::Unrecoverable
    } else if issues.is_empty() {
        actions.push(format!("Verified {valid_frames} contiguous MPEG frames"));
        notes.push("All MPEG audio frames are contiguous and valid.".to_string());
        RepairStatus::Healthy
    } else {
        RepairStatus::Repaired
    };

    let (verification_status, plain_summary, recovered) = if valid_frames == 0 || bytes.is_empty() {
        (
            VerificationStatus::Unreadable,
            "No valid MP3 audio frames were found in this file.".to_string(),
            None,
        )
    } else if status == RepairStatus::Healthy {
        (
            VerificationStatus::ContainerOnly,
            "All MP3 audio frames are contiguous and valid.".to_string(),
            Some(((out.len() as f32) / (bytes.len() as f32) * 100.0).min(100.0)),
        )
    } else {
        (
            VerificationStatus::ContainerOnly,
            format!("Resynchronized {valid_frames} valid MP3 frames and removed corrupt bytes."),
            Some(((out.len() as f32) / (bytes.len() as f32) * 100.0).min(100.0)),
        )
    };

    RepairOutcome {
        report: RepairReport {
            detected_format: FileFormat::Mp3,
            status,
            verification_status,
            plain_summary,
            original_size: bytes.len(),
            repaired_size: out.len(),
            issues_found: issues,
            actions_taken: actions,
            notes,
            recovered_percentage: recovered,
        },
        data: out,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn repairs_wav_zeroed_riff_and_data_size() {
        let mut wav = Vec::new();
        wav.extend_from_slice(b"RIFF");
        wav.extend_from_slice(&0u32.to_le_bytes()); // broken RIFF size
        wav.extend_from_slice(b"WAVE");
        wav.extend_from_slice(b"fmt ");
        wav.extend_from_slice(&16u32.to_le_bytes());
        wav.extend_from_slice(&[1, 0, 1, 0, 0x44, 0xAC, 0, 0, 0x88, 0x58, 1, 0, 2, 0, 16, 0]);
        wav.extend_from_slice(b"data");
        wav.extend_from_slice(&0u32.to_le_bytes()); // broken data size
        wav.extend_from_slice(&[0x11, 0x22, 0x33, 0x44, 0x55, 0x66]);

        let outcome = repair_audio(FileFormat::Wav, &wav);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        let fixed_riff = u32::from_le_bytes(outcome.data[4..8].try_into().unwrap());
        assert_eq!(fixed_riff as usize, outcome.data.len() - 8);
        let fixed_data = u32::from_le_bytes(outcome.data[40..44].try_into().unwrap());
        assert_eq!(fixed_data, 6);
    }

    #[test]
    fn resyncs_mp3_frames_past_garbage() {
        // MPEG-1 Layer III 128kbps 44100Hz (0xFF 0xFB 0x90 0x00) -> frame len = 417 bytes
        let mut mp3 = vec![0x00, 0x12, 0x34, 0x56]; // leading garbage
        let mut frame = vec![0xFF, 0xFB, 0x90, 0x00];
        frame.resize(417, 0xAA);
        // Sync now requires a run of 3 consecutive matching frames.
        for _ in 0..3 {
            mp3.extend_from_slice(&frame);
        }

        let outcome = repair_audio(FileFormat::Mp3, &mp3);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert_eq!(outcome.data.len(), 417 * 3);
        assert!(outcome.data.starts_with(&[0xFF, 0xFB, 0x90, 0x00]));
    }

    #[test]
    fn rejects_single_false_sync_byte_in_garbage() {
        // Fake sync header followed by non-sync bytes, then 2 real frames
        let mut mp3 = vec![0xFF, 0xFB, 0x90, 0x00];
        mp3.resize(417, 0x00);
        mp3.extend_from_slice(&[0x11, 0x22, 0x33, 0x44]); // breaks consecutive frame check

        let mut frame1 = vec![0xFF, 0xFB, 0x90, 0x00];
        frame1.resize(417, 0xAA);
        let mut frame2 = vec![0xFF, 0xFB, 0x90, 0x00];
        frame2.resize(417, 0xBB);
        mp3.extend_from_slice(&frame1);
        mp3.extend_from_slice(&frame2);
        mp3.extend_from_slice(&frame1); // third real frame: sync needs a run of 3

        let outcome = repair_audio(FileFormat::Mp3, &mp3);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert_eq!(outcome.data.len(), 417 * 3);
    }

    #[test]
    fn trims_wav_unaligned_trailing_bytes() {
        let mut wav = Vec::new();
        wav.extend_from_slice(b"RIFF");
        wav.extend_from_slice(&0u32.to_le_bytes());
        wav.extend_from_slice(b"WAVEfmt ");
        wav.extend_from_slice(&16u32.to_le_bytes());
        // block_align = 4 bytes (stereo 16-bit)
        wav.extend_from_slice(&[1, 0, 2, 0, 0x44, 0xAC, 0, 0, 0x10, 0xB1, 2, 0, 4, 0, 16, 0]);
        wav.extend_from_slice(b"data");
        wav.extend_from_slice(&6u32.to_le_bytes());
        wav.extend_from_slice(&[1, 2, 3, 4, 5, 6]); // 2 unaligned trailing bytes

        let outcome = repair_audio(FileFormat::Wav, &wav);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        let fixed_data = u32::from_le_bytes(outcome.data[40..44].try_into().unwrap());
        assert_eq!(fixed_data, 4);
    }

    #[test]
    fn healthy_wav_with_trailing_list_metadata_stays_byte_identical() {
        let mut wav = Vec::new();
        wav.extend_from_slice(b"RIFF");
        wav.extend_from_slice(&0u32.to_le_bytes());
        wav.extend_from_slice(b"WAVEfmt ");
        wav.extend_from_slice(&16u32.to_le_bytes());
        // block_align = 4 bytes (stereo 16-bit PCM)
        wav.extend_from_slice(&[1, 0, 2, 0, 0x44, 0xAC, 0, 0, 0x10, 0xB1, 2, 0, 4, 0, 16, 0]);
        wav.extend_from_slice(b"data");
        wav.extend_from_slice(&8u32.to_le_bytes());
        wav.extend_from_slice(&[1, 2, 3, 4, 5, 6, 7, 8]);
        // Trailing LIST/INFO metadata chunk
        wav.extend_from_slice(b"LIST");
        wav.extend_from_slice(&12u32.to_le_bytes());
        wav.extend_from_slice(b"INFOINAM\x04\x00\x00\x00test");
        let sz = (wav.len() - 8) as u32;
        wav[4..8].copy_from_slice(&sz.to_le_bytes());

        let outcome = repair_audio(FileFormat::Wav, &wav);
        assert_eq!(outcome.report.status, RepairStatus::Healthy);
        assert_eq!(outcome.data, wav);
    }

    #[test]
    fn healthy_wav_with_odd_data_and_pad_byte_stays_byte_identical() {
        let mut wav = Vec::new();
        wav.extend_from_slice(b"RIFF");
        wav.extend_from_slice(&0u32.to_le_bytes());
        wav.extend_from_slice(b"WAVEfmt ");
        wav.extend_from_slice(&16u32.to_le_bytes());
        // block_align = 1 byte (8-bit mono PCM)
        wav.extend_from_slice(&[1, 0, 1, 0, 0x44, 0xAC, 0, 0, 0x44, 0xAC, 0, 0, 1, 0, 8, 0]);
        wav.extend_from_slice(b"data");
        wav.extend_from_slice(&5u32.to_le_bytes());
        wav.extend_from_slice(&[10, 20, 30, 40, 50, 0]); // 5 data bytes + 1 RIFF pad byte
        let sz = (wav.len() - 8) as u32;
        wav[4..8].copy_from_slice(&sz.to_le_bytes());

        let outcome = repair_audio(FileFormat::Wav, &wav);
        assert_eq!(outcome.report.status, RepairStatus::Healthy);
        assert_eq!(outcome.data, wav);
    }

    #[test]
    fn rebuilds_stale_xing_frames_bytes_and_toc() {
        // MPEG-1 Layer III 128kbps 44100Hz stereo (0xFF 0xFB 0x90 0x00) -> 417 bytes, Xing offset = 36
        let mut xing_frame = vec![0u8; 417];
        xing_frame[0..4].copy_from_slice(&[0xFF, 0xFB, 0x90, 0x00]);
        xing_frame[36..40].copy_from_slice(b"Xing");
        xing_frame[40..44].copy_from_slice(&0x07u32.to_be_bytes()); // frames + bytes + TOC flags
        xing_frame[44..48].copy_from_slice(&999u32.to_be_bytes()); // stale frame count
        xing_frame[48..52].copy_from_slice(&999_999u32.to_be_bytes()); // stale byte count
        // 2 valid audio frames follow
        let mut audio_frame = vec![0u8; 417];
        audio_frame[0..4].copy_from_slice(&[0xFF, 0xFB, 0x90, 0x00]);

        let mut mp3 = Vec::new();
        mp3.extend_from_slice(&xing_frame);
        mp3.extend_from_slice(&audio_frame);
        mp3.extend_from_slice(&audio_frame);

        let outcome = repair_audio(FileFormat::Mp3, &mp3);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert_eq!(u32::from_be_bytes(outcome.data[44..48].try_into().unwrap()), 2);
        assert_eq!(
            u32::from_be_bytes(outcome.data[48..52].try_into().unwrap()),
            (417 * 3) as u32
        );
        // First TOC entry points to the first audio frame (417 / 1251 * 256 = 85)
        assert_eq!(outcome.data[52], 85);
        // Last TOC entry points to the second audio frame (834 / 1251 * 256 = 170)
        assert_eq!(outcome.data[52 + 99], 170);
    }

    #[test]
    fn rejects_wav_header_only_stub_as_unrecoverable() {
        let stub = b"RIFF\x04\x00\x00\x00WAVE";
        let outcome = repair_audio(FileFormat::Wav, stub);
        assert_eq!(outcome.report.status, RepairStatus::Unrecoverable);
    }

    #[test]
    fn strips_leading_garbage_before_wav_header() {
        let mut wav = Vec::new();
        wav.extend_from_slice(b"GARBAGE_PREFIX!!");
        wav.extend_from_slice(b"RIFF");
        wav.extend_from_slice(&0u32.to_le_bytes());
        wav.extend_from_slice(b"WAVE");
        wav.extend_from_slice(b"fmt ");
        wav.extend_from_slice(&16u32.to_le_bytes());
        wav.extend_from_slice(&1u16.to_le_bytes()); // PCM
        wav.extend_from_slice(&1u16.to_le_bytes()); // mono
        wav.extend_from_slice(&8000u32.to_le_bytes());
        wav.extend_from_slice(&16000u32.to_le_bytes());
        wav.extend_from_slice(&2u16.to_le_bytes());
        wav.extend_from_slice(&16u16.to_le_bytes());
        wav.extend_from_slice(b"data");
        wav.extend_from_slice(&4u32.to_le_bytes());
        wav.extend_from_slice(&[0u8; 4]);

        let outcome = repair_audio(FileFormat::Wav, &wav);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert!(outcome.data.starts_with(b"RIFF"));
        assert_eq!(&outcome.data[8..12], b"WAVE");
    }

    #[test]
    fn rejects_noise_and_zeros_for_all_audio_formats() {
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

        for fmt in [FileFormat::Wav, FileFormat::Mp3] {
            for (label, input) in [("zeros", &zeros), ("noise", &noise)] {
                let outcome = repair_audio(fmt, input);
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
    fn mp3_sync_requires_three_matching_frames() {
        let mut frame = vec![0xFF, 0xFB, 0x90, 0x00]; // MPEG-1 L3 128k 44.1k, 417 bytes
        frame.resize(417, 0xAA);
        // Only two real frames: not enough to establish sync.
        let two = [frame.clone(), frame.clone()].concat();
        assert_eq!(repair_audio(FileFormat::Mp3, &two).report.status, RepairStatus::Unrecoverable);

        // Three frames whose sample rate changes mid-run (44.1k -> 48k) do not sync either.
        let mut other = vec![0xFF, 0xFB, 0x94, 0x00]; // 48 kHz, 384 bytes
        other.resize(384, 0xAA);
        let mixed = [frame.clone(), other.clone(), frame.clone()].concat();
        assert_eq!(repair_audio(FileFormat::Mp3, &mixed).report.status, RepairStatus::Unrecoverable);

        // Repeated FF E0 / FF FB junk never yields a Repaired/Healthy result.
        for junk in [[0xFF, 0xE0].repeat(2048), [0xFF, 0xFB].repeat(2048), vec![0xFF; 4096]] {
            assert_eq!(repair_audio(FileFormat::Mp3, &junk).report.status, RepairStatus::Unrecoverable);
        }

        // Three clean frames are Healthy.
        let three = [frame.clone(), frame.clone(), frame].concat();
        assert_eq!(repair_audio(FileFormat::Mp3, &three).report.status, RepairStatus::Healthy);
    }

    #[test]
    fn wav_preserves_trailing_ixml_chunk_size() {
        let mut wav = Vec::new();
        wav.extend_from_slice(b"RIFF");
        wav.extend_from_slice(&0u32.to_le_bytes()); // placeholder
        wav.extend_from_slice(b"WAVEfmt ");
        wav.extend_from_slice(&16u32.to_le_bytes());
        wav.extend_from_slice(&[1, 0, 1, 0, 0x44, 0xAC, 0, 0, 0x88, 0x58, 1, 0, 2, 0, 16, 0]);
        wav.extend_from_slice(b"data");
        wav.extend_from_slice(&4u32.to_le_bytes());
        wav.extend_from_slice(&[0x11, 0x22, 0x33, 0x44]);
        wav.extend_from_slice(b"iXML");
        wav.extend_from_slice(&4u32.to_le_bytes());
        wav.extend_from_slice(b"<x/>");
        let total = (wav.len() - 8) as u32;
        wav[4..8].copy_from_slice(&total.to_le_bytes());

        let outcome = repair_audio(FileFormat::Wav, &wav);
        assert_eq!(outcome.report.status, RepairStatus::Healthy);
        // data chunk size must stay 4 (not swallow iXML)
        assert_eq!(u32::from_le_bytes(outcome.data[40..44].try_into().unwrap()), 4);
    }

    #[test]
    fn mp3_false_sync_near_garbage_does_not_drop_following_frames() {
        let mut frame = vec![0xFF, 0xFB, 0x90, 0x00]; // 128 kbps 44.1 kHz, 417 B
        frame.resize(417, 0x22);
        // A false frame header claiming 1441 bytes (320 kbps 32 kHz) extends past EOF
        let mut mp3 = vec![0xFF, 0xFB, 0xE8, 0x00];
        mp3.extend_from_slice(&frame);
        mp3.extend_from_slice(&frame);
        mp3.extend_from_slice(&frame);
        let outcome = repair_audio(FileFormat::Mp3, &mp3);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert_eq!(outcome.data.len(), 3 * 417);
    }

    #[test]
    fn id3v2_tag_covering_whole_file_is_not_skipped() {
        // Valid v2.3 header declaring size 0x00000000 (total 10 bytes == file length 10)
        let exact_eof = [b'I', b'D', b'3', 3, 0, 0, 0, 0, 0, 0];
        let outcome = repair_audio(FileFormat::Mp3, &exact_eof);
        assert_eq!(outcome.report.status, RepairStatus::Unrecoverable);
        assert!(
            outcome
                .report
                .issues_found
                .iter()
                .all(|i| !i.contains("ID3v2")),
            "must not treat whole-file tag as ID3v2 prefix: {:?}",
            outcome.report.issues_found
        );

        // Valid v2.3 header claiming size equal to entire file containing real frames:
        // must scan from offset 0 and still recover the valid frames instead of skipping EOF.
        let mut frame = vec![0xFF, 0xFB, 0x90, 0x00];
        frame.resize(417, 0x33);
        let tag_size = (3 * 417usize) as u32;
        let mut data = vec![
            b'I',
            b'D',
            b'3',
            3,
            0,
            0,
            ((tag_size >> 21) & 0x7F) as u8,
            ((tag_size >> 14) & 0x7F) as u8,
            ((tag_size >> 7) & 0x7F) as u8,
            (tag_size & 0x7F) as u8,
        ];
        data.extend_from_slice(&frame);
        data.extend_from_slice(&frame);
        data.extend_from_slice(&frame);
        let recovered = repair_audio(FileFormat::Mp3, &data);
        assert_eq!(recovered.report.status, RepairStatus::Repaired);
        assert_eq!(recovered.data.len(), 3 * 417);
    }

    #[test]
    fn issue_22_base64_id3_header_scans_from_zero_and_adds_hint() {
        let header: [u8; 32] = [
            0x49, 0x44, 0x33, 0x6A, 0x47, 0x74, 0x7A, 0x48, 0x66, 0x71, 0x62, 0x33, 0x73, 0x2B,
            0x31, 0x74, 0x2B, 0x52, 0x49, 0x68, 0x4C, 0x6D, 0x76, 0x76, 0x72, 0x59, 0x4D, 0x76,
            0x77, 0x51, 0x59, 0x78,
        ];
        let outcome = repair_audio(FileFormat::Mp3, &header);
        assert_eq!(outcome.report.status, RepairStatus::Unrecoverable);
        assert!(
            outcome
                .report
                .notes
                .iter()
                .any(|n| n == "The content looks like Base64 text, not audio data."),
            "expected Base64 hint in notes, got {:?}",
            outcome.report.notes
        );
    }
}
