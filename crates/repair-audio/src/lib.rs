use repair_core::{FileFormat, RepairOutcome, RepairReport, RepairStatus, VerificationStatus};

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
    let mut out = bytes.to_vec();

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

    if out.starts_with(b"RF64") {
        return RepairOutcome {
            report: RepairReport {
                detected_format: FileFormat::Wav,
                status: RepairStatus::Unrecoverable,
                verification_status: VerificationStatus::Unreadable,
                plain_summary: "RF64 (>4 GB) WAV files exceed browser WebAssembly limits.".to_string(),
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: vec!["Unsupported RF64 (>4 GB) WAV container".to_string()],
                actions_taken: Vec::new(),
                notes: vec!["Standard RIFF WAV supports up to 4 GB; RF64 64-bit containers cannot be processed in browser memory.".to_string()],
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
    let mut found_data = false;
    let mut block_align = 0usize;
    while pos + 8 <= out.len() {
        let chunk_id = [out[pos], out[pos + 1], out[pos + 2], out[pos + 3]];
        let chunk_size =
            u32::from_le_bytes([out[pos + 4], out[pos + 5], out[pos + 6], out[pos + 7]]) as usize;
        let payload_start = pos + 8;

        if &chunk_id == b"fmt " && payload_start + 14 <= out.len() && chunk_size >= 14 {
            block_align =
                u16::from_le_bytes([out[payload_start + 12], out[payload_start + 13]]) as usize;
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

    if !found_data {
        issues.push("Could not locate `data` audio chunk".to_string());
    }

    let mut notes = Vec::new();
    let status = if issues.is_empty() {
        actions.push("Verified WAV RIFF header and `data` chunk".to_string());
        notes.push("WAV container and `data` chunk sizes are already valid.".to_string());
        RepairStatus::Healthy
    } else if found_data {
        RepairStatus::Repaired
    } else {
        notes.push("No `data` audio subchunk was found; header was repaired, but audio samples may be missing.".to_string());
        RepairStatus::PartiallyRepaired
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

fn repair_mp3(bytes: &[u8]) -> RepairOutcome {
    let mut issues = Vec::new();
    let mut actions = Vec::new();
    let mut out = Vec::with_capacity(bytes.len());

    let mut pos = 0usize;
    if bytes.len() >= 10 && &bytes[0..3] == b"ID3" {
        // Syncsafe 28-bit ID3v2 tag size
        let tag_size = (((bytes[6] & 0x7F) as usize) << 21)
            | (((bytes[7] & 0x7F) as usize) << 14)
            | (((bytes[8] & 0x7F) as usize) << 7)
            | ((bytes[9] & 0x7F) as usize);
        let end = 10 + tag_size;
        if end <= bytes.len() {
            out.extend_from_slice(&bytes[..end]);
            pos = end;
        } else {
            issues.push("Corrupted ID3v2 header size".to_string());
            actions.push("Stripped corrupted ID3v2 prefix".to_string());
            pos = 10;
        }
    }

    let mut valid_frames = 0usize;
    let mut skipped_bytes = 0usize;
    let mut needs_consecutive_verify = true;

    while pos + 4 <= bytes.len() {
        if let Some(frame_len) = mpeg_frame_len(&bytes[pos..]) {
            if pos + frame_len <= bytes.len() {
                // When resyncing from garbage/start, require a valid next frame header
                // if there are enough bytes remaining, preventing false-sync on 0xFF 0xE0.. noise.
                let next_pos = pos + frame_len;
                let confirmed = if !needs_consecutive_verify || next_pos + 4 > bytes.len() {
                    true
                } else {
                    mpeg_frame_len(&bytes[next_pos..]).is_some()
                };

                if confirmed {
                    let frame_slice = &bytes[pos..next_pos];
                    // Strip zeroed Xing/Info VBR header frame if another audio frame follows
                    let is_empty_xing = valid_frames == 0
                        && next_pos + 4 <= bytes.len()
                        && (frame_slice.windows(4).any(|w| w == b"Xing" || w == b"Info"))
                        && frame_slice
                            .windows(8)
                            .any(|w| (w.starts_with(b"Xing") || w.starts_with(b"Info")) && w[4..8] == [0, 0, 0, 0]);

                    if is_empty_xing {
                        issues.push("Corrupted empty Xing/Info VBR header frame".to_string());
                        actions.push("Stripped empty Xing/Info VBR header frame".to_string());
                    } else {
                        out.extend_from_slice(frame_slice);
                        valid_frames += 1;
                    }
                    pos = next_pos;
                    needs_consecutive_verify = false;
                    continue;
                }
            } else {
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

    let mut notes = Vec::new();
    let status = if valid_frames == 0 {
        notes.push("No valid MPEG Layer III frame sync headers were found in the file.".to_string());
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
        mp3.extend_from_slice(&frame);

        let outcome = repair_audio(FileFormat::Mp3, &mp3);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert_eq!(outcome.data.len(), 417);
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

        let outcome = repair_audio(FileFormat::Mp3, &mp3);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert_eq!(outcome.data.len(), 417 * 2);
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
}
