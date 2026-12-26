//! Cross-format negative regression suite.
//!
//! Feeds junk, wrong-format swaps, encrypted containers and header-only stubs
//! through the same dispatch the WASM `repair_file` export uses, and asserts the
//! engine never claims `Repaired`/`Healthy` for any of them.
//!
//! Every case is run twice: with the format forced (as if the user picked the type)
//! and via `detect_format` with a matching filename hint (as `repair_file` does).
//! Note: `repair_file` itself rejects 0-byte input with an `EmptyFile` error before
//! dispatch; the 0-byte case here exercises each format repairer directly.
//! No format needed an exception: plain-text formats (CSV/JSON/XML/SVG) also reject
//! 4 KB of "AAAA" (single row, no delimiter / not JSON / no tags).

use super::dispatch_repair;
use repair_core::{detect_format, FileFormat, RepairStatus, VerificationStatus};

/// Every concrete format the engine dispatches, with a representative extension.
const ALL_FORMATS: &[(FileFormat, &str)] = &[
    (FileFormat::Jpeg, "jpg"),
    (FileFormat::Png, "png"),
    (FileFormat::Webp, "webp"),
    (FileFormat::Gif, "gif"),
    (FileFormat::Bmp, "bmp"),
    (FileFormat::Tiff, "tiff"),
    (FileFormat::Ico, "ico"),
    (FileFormat::Wav, "wav"),
    (FileFormat::Mp3, "mp3"),
    (FileFormat::Mp4, "mp4"),
    (FileFormat::Mov, "mov"),
    (FileFormat::Avi, "avi"),
    (FileFormat::M4a, "m4a"),
    (FileFormat::Xlsx, "xlsx"),
    (FileFormat::Docx, "docx"),
    (FileFormat::Pptx, "pptx"),
    (FileFormat::Epub, "epub"),
    (FileFormat::Pdf, "pdf"),
    (FileFormat::Csv, "csv"),
    (FileFormat::Json, "json"),
    (FileFormat::Xml, "xml"),
    (FileFormat::Svg, "svg"),
    (FileFormat::Heic, "heic"),
    (FileFormat::Psd, "psd"),
    (FileFormat::Dng, "dng"),
    (FileFormat::Ai, "ai"),
    (FileFormat::Zip, "zip"),
    (FileFormat::Sqlite, "sqlite"),
];

const HTML_404: &[u8] = b"<!DOCTYPE html><html><body>404 Not Found</body></html>";

/// Run one case both with the format forced (as if the user picked the type) and
/// through `detect_format` with a filename hint (as the web app does). Returns a
/// description of the failure, if any.
fn check_case(label: &str, format: FileFormat, ext: &str, bytes: &[u8]) -> Option<String> {
    let mut failures = Vec::new();
    let forced = dispatch_repair(format, bytes).expect("known format dispatches");
    if forced.report.status != RepairStatus::Unrecoverable {
        failures.push(format!(
            "{label} forced as {format:?}: got {:?}",
            forced.report.status
        ));
    }
    let detected = detect_format(bytes, Some(&format!("sample.{ext}")));
    if detected != FileFormat::Unknown {
        let out = dispatch_repair(detected, bytes).expect("known format dispatches");
        if out.report.status != RepairStatus::Unrecoverable {
            failures.push(format!(
                "{label} as .{ext} (detected {detected:?}): got {:?}",
                out.report.status
            ));
        }
    }
    if failures.is_empty() {
        None
    } else {
        Some(failures.join("; "))
    }
}

fn assert_no_failures(failures: Vec<String>) {
    assert!(
        failures.is_empty(),
        "{} negative case(s) were not Unrecoverable:\n{}",
        failures.len(),
        failures.join("\n")
    );
}

fn junk_inputs() -> Vec<(&'static str, Vec<u8>)> {
    vec![
        ("0-byte", Vec::new()),
        ("1-byte", vec![0x00]),
        ("4KB 0xFF", vec![0xFF; 4096]),
        ("4KB FF E0", [0xFF, 0xE0].repeat(2048)),
        ("4KB AAAA", vec![b'A'; 4096]),
    ]
}

#[test]
fn junk_inputs_are_unrecoverable_for_every_format() {
    let mut failures = Vec::new();
    for (format, ext) in ALL_FORMATS {
        for (label, bytes) in junk_inputs() {
            if let Some(f) = check_case(label, *format, ext, &bytes) {
                failures.push(f);
            }
        }
    }
    assert_no_failures(failures);
}

#[test]
fn html_404_page_is_unrecoverable_for_common_formats() {
    let targets: &[(FileFormat, &str)] = &[
        (FileFormat::Pdf, "pdf"),
        (FileFormat::Jpeg, "jpg"),
        (FileFormat::Png, "png"),
        (FileFormat::Zip, "zip"),
        (FileFormat::Docx, "docx"),
        (FileFormat::Csv, "csv"),
        (FileFormat::Json, "json"),
        (FileFormat::Svg, "svg"),
        (FileFormat::Mp4, "mp4"),
        (FileFormat::Mp3, "mp3"),
    ];
    let mut failures = Vec::new();
    for (format, ext) in targets {
        if let Some(f) = check_case("HTML 404", *format, ext, HTML_404) {
            failures.push(f);
        }
    }
    // Extra: the same page under every other format must at least never be Repaired/Healthy.
    for (format, _) in ALL_FORMATS {
        let out = dispatch_repair(*format, HTML_404).unwrap();
        if matches!(out.report.status, RepairStatus::Repaired | RepairStatus::Healthy) {
            failures.push(format!("HTML 404 forced as {format:?}: got {:?}", out.report.status));
        }
    }
    assert_no_failures(failures);
}

// ---------- fixture builders (neutral sample data only) ----------

fn adler32(data: &[u8]) -> u32 {
    let (mut a, mut b) = (1u32, 0u32);
    for &x in data {
        a = (a + x as u32) % 65521;
        b = (b + a) % 65521;
    }
    (b << 16) | a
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

/// A valid 2x2 8-bit greyscale PNG using a stored (uncompressed) deflate block.
fn valid_png() -> Vec<u8> {
    let mut png = vec![0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];
    let mut ihdr = Vec::new();
    ihdr.extend_from_slice(&2u32.to_be_bytes());
    ihdr.extend_from_slice(&2u32.to_be_bytes());
    ihdr.extend_from_slice(&[8, 0, 0, 0, 0]);
    png_chunk(&mut png, b"IHDR", &ihdr);
    let raw = [0u8, 0x10, 0x20, 0u8, 0x30, 0x40];
    let mut z = vec![0x78, 0x01, 0x01];
    z.extend_from_slice(&(raw.len() as u16).to_le_bytes());
    z.extend_from_slice(&(!(raw.len() as u16)).to_le_bytes());
    z.extend_from_slice(&raw);
    z.extend_from_slice(&adler32(&raw).to_be_bytes());
    png_chunk(&mut png, b"IDAT", &z);
    png_chunk(&mut png, b"IEND", &[]);
    png
}

/// A valid stored-entry ZIP with the given entries and general-purpose flags.
fn build_zip(entries: &[(&str, &[u8])], gp_flags: u16) -> Vec<u8> {
    let mut out = Vec::new();
    let mut central = Vec::new();
    for (name, data) in entries {
        let crc = crc32fast::hash(data);
        let offset = out.len() as u32;
        out.extend_from_slice(&[0x50, 0x4B, 0x03, 0x04]);
        out.extend_from_slice(&20u16.to_le_bytes());
        out.extend_from_slice(&gp_flags.to_le_bytes());
        out.extend_from_slice(&0u16.to_le_bytes()); // stored
        out.extend_from_slice(&[0u8; 4]); // time/date
        out.extend_from_slice(&crc.to_le_bytes());
        out.extend_from_slice(&(data.len() as u32).to_le_bytes());
        out.extend_from_slice(&(data.len() as u32).to_le_bytes());
        out.extend_from_slice(&(name.len() as u16).to_le_bytes());
        out.extend_from_slice(&0u16.to_le_bytes());
        out.extend_from_slice(name.as_bytes());
        out.extend_from_slice(data);

        central.extend_from_slice(&[0x50, 0x4B, 0x01, 0x02]);
        central.extend_from_slice(&20u16.to_le_bytes());
        central.extend_from_slice(&20u16.to_le_bytes());
        central.extend_from_slice(&gp_flags.to_le_bytes());
        central.extend_from_slice(&0u16.to_le_bytes());
        central.extend_from_slice(&[0u8; 4]);
        central.extend_from_slice(&crc.to_le_bytes());
        central.extend_from_slice(&(data.len() as u32).to_le_bytes());
        central.extend_from_slice(&(data.len() as u32).to_le_bytes());
        central.extend_from_slice(&(name.len() as u16).to_le_bytes());
        central.extend_from_slice(&[0u8; 8]); // extra, comment, disk, int attr
        central.extend_from_slice(&0u32.to_le_bytes()); // ext attr
        central.extend_from_slice(&offset.to_le_bytes());
        central.extend_from_slice(name.as_bytes());
    }
    let cd_offset = out.len() as u32;
    let cd_size = central.len() as u32;
    out.extend_from_slice(&central);
    out.extend_from_slice(&[0x50, 0x4B, 0x05, 0x06]);
    out.extend_from_slice(&[0u8; 4]);
    out.extend_from_slice(&(entries.len() as u16).to_le_bytes());
    out.extend_from_slice(&(entries.len() as u16).to_le_bytes());
    out.extend_from_slice(&cd_size.to_le_bytes());
    out.extend_from_slice(&cd_offset.to_le_bytes());
    out.extend_from_slice(&0u16.to_le_bytes());
    out
}

/// Minimal well-formed PDF that declares an /Encrypt dictionary in its trailer.
fn encrypted_pdf() -> Vec<u8> {
    let objs: [&[u8]; 4] = [
        b"1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
        b"2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
        b"3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 10 10] >>\nendobj\n",
        b"4 0 obj\n<< /Filter /Standard /V 2 /R 3 /Length 128 /P -4 /O (0123456789abcdef0123456789abcdef) /U (0123456789abcdef0123456789abcdef) >>\nendobj\n",
    ];
    let mut pdf = b"%PDF-1.7\n".to_vec();
    let mut offsets = Vec::new();
    for o in objs {
        offsets.push(pdf.len());
        pdf.extend_from_slice(o);
    }
    let xref = pdf.len();
    pdf.extend_from_slice(b"xref\n0 5\n0000000000 65535 f \n");
    for off in offsets {
        pdf.extend_from_slice(format!("{off:010} 00000 n \n").as_bytes());
    }
    pdf.extend_from_slice(
        format!("trailer\n<< /Size 5 /Root 1 0 R /Encrypt 4 0 R /ID [<00112233><00112233>] >>\nstartxref\n{xref}\n%%EOF\n")
            .as_bytes(),
    );
    pdf
}

#[test]
fn wrong_format_swaps_are_unrecoverable() {
    let mut failures = Vec::new();
    // Fixture sanity: the PNG is genuinely valid when handled as a PNG.
    let png_ok = dispatch_repair(FileFormat::Png, &valid_png()).unwrap();
    assert_eq!(png_ok.report.status, RepairStatus::Healthy, "fixture sanity: PNG must be healthy");
    assert_eq!(png_ok.report.verification_status, VerificationStatus::VerifiedDecodable);
    // Valid PNG handed to the JPEG repairer.
    let out = dispatch_repair(FileFormat::Jpeg, &valid_png()).unwrap();
    if out.report.status != RepairStatus::Unrecoverable {
        failures.push(format!("PNG as Jpeg: got {:?}", out.report.status));
    }
    // Valid plain ZIP (no OOXML parts) handed to the DOCX repairer, forced and via .docx hint.
    let plain_zip = build_zip(&[("notes.txt", b"sample text\n"), ("data.bin", &[1, 2, 3, 4])], 0);
    assert_eq!(
        dispatch_repair(FileFormat::Zip, &plain_zip).unwrap().report.status,
        RepairStatus::Healthy,
        "fixture sanity: plain zip must be healthy as Zip"
    );
    if let Some(f) = check_case("plain ZIP", FileFormat::Docx, "docx", &plain_zip) {
        failures.push(f);
    }
    // Valid HTML document handed to the SVG repairer.
    let html = b"<html><head><title>Sample</title></head><body><p>Sample page</p></body></html>";
    if let Some(f) = check_case("HTML doc", FileFormat::Svg, "svg", html) {
        failures.push(f);
    }
    assert_no_failures(failures);
}

#[test]
fn encrypted_containers_are_unrecoverable() {
    let mut failures = Vec::new();
    let pdf = encrypted_pdf();
    if let Some(f) = check_case("encrypted PDF", FileFormat::Pdf, "pdf", &pdf) {
        failures.push(f);
    }
    let out = dispatch_repair(FileFormat::Pdf, &pdf).unwrap();
    if !out
        .report
        .notes
        .iter()
        .chain(out.report.issues_found.iter())
        .any(|n| n.to_ascii_lowercase().contains("password"))
    {
        failures.push("encrypted PDF: no password-protected note".to_string());
    }
    let zip = build_zip(&[("secret.txt", b"0123456789abcdef")], 0x0001);
    for (format, ext) in [(FileFormat::Zip, "zip"), (FileFormat::Docx, "docx")] {
        if let Some(f) = check_case("encrypted ZIP", format, ext, &zip) {
            failures.push(f);
        }
    }
    let out = dispatch_repair(FileFormat::Zip, &zip).unwrap();
    if !out
        .report
        .notes
        .iter()
        .chain(out.report.issues_found.iter())
        .any(|n| n.to_ascii_lowercase().contains("encrypt"))
    {
        failures.push("encrypted ZIP: no encryption note".to_string());
    }
    assert_no_failures(failures);
}

#[test]
fn header_only_stubs_are_unrecoverable() {
    let mut ftyp = Vec::new();
    ftyp.extend_from_slice(&20u32.to_be_bytes());
    ftyp.extend_from_slice(b"ftypisom");
    ftyp.extend_from_slice(&0u32.to_be_bytes());
    ftyp.extend_from_slice(b"isom");
    let stubs: Vec<(&str, FileFormat, &str, Vec<u8>)> = vec![
        ("PDF stub", FileFormat::Pdf, "pdf", b"%PDF-1.7\n".to_vec()),
        ("ZIP stub", FileFormat::Zip, "zip", b"PK\x03\x04".to_vec()),
        ("DOCX stub", FileFormat::Docx, "docx", b"PK\x03\x04".to_vec()),
        ("JPEG stub", FileFormat::Jpeg, "jpg", vec![0xFF, 0xD8, 0xFF, 0xD9]),
        ("MP4 stub", FileFormat::Mp4, "mp4", ftyp),
        ("WAV stub", FileFormat::Wav, "wav", b"RIFF\x00\x00\x00\x00WAVEfmt ".to_vec()),
        ("SQLite stub", FileFormat::Sqlite, "sqlite", b"SQLite format 3\0".to_vec()),
    ];
    let mut failures = Vec::new();
    for (label, format, ext, bytes) in stubs {
        if let Some(f) = check_case(label, format, ext, &bytes) {
            failures.push(f);
        }
    }
    assert_no_failures(failures);
}

#[test]
fn pdf_startxref_past_itself_does_not_panic() {
    let data = b"%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Count 1 >>\nendobj\nstartxref\n115\nxref\n%%EOF\n";
    let _ = dispatch_repair(FileFormat::Pdf, data);
}

#[test]
fn pdf_sparse_high_object_number_stays_compact_and_safe() {
    let sparse = b"%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n1000000 0 obj\n<<>>\nendobj\n";
    let out = dispatch_repair(FileFormat::Pdf, sparse).expect("dispatch failed");
    assert!(
        out.data.len() < 4096,
        "sparse xref bloated output to {} bytes",
        out.data.len()
    );
    let text = String::from_utf8_lossy(&out.data);
    assert!(text.contains("0 2\n"), "expected compact subsection 0 2");
    assert!(
        text.contains("1000000 1\n"),
        "expected sparse subsection 1000000 1"
    );

    let overflow = b"%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n18446744073709551615 0 obj\n<<>>\nendobj\n";
    let out_ovf = dispatch_repair(FileFormat::Pdf, overflow).expect("dispatch failed");
    assert_eq!(out_ovf.report.status, RepairStatus::Unrecoverable);
}

#[test]
fn mp3_short_xing_frame_does_not_overwrite_audio_frames() {
    // MPEG-1 Layer III, 32 kbps, 48 kHz => frame_len = 96 bytes; Xing offset = 36 => 60 bytes left (< 100 TOC)
    let mut mp3 = Vec::new();
    let mut xing = vec![0u8; 96];
    xing[0..4].copy_from_slice(&[0xFF, 0xFB, 0x14, 0x00]); // 32kbps, 48kHz, stereo
    xing[36..40].copy_from_slice(b"Xing");
    xing[40..44].copy_from_slice(&7u32.to_be_bytes()); // frames | bytes | toc
    xing[44..48].copy_from_slice(&999u32.to_be_bytes()); // stale frame count
    xing[48..52].copy_from_slice(&12345u32.to_be_bytes()); // stale byte count
    mp3.extend_from_slice(&xing);
    let mut frame1 = vec![0xAAu8; 96];
    frame1[0..4].copy_from_slice(&[0xFF, 0xFB, 0x14, 0x00]);
    mp3.extend_from_slice(&frame1);
    let mut frame2 = vec![0xBBu8; 96];
    frame2[0..4].copy_from_slice(&[0xFF, 0xFB, 0x14, 0x00]);
    mp3.extend_from_slice(&frame2);

    let out = dispatch_repair(FileFormat::Mp3, &mp3).expect("dispatch failed");
    assert_eq!(&out.data[96..100], &[0xFF, 0xFB, 0x14, 0x00], "Xing TOC overwrote frame 1 header");
    assert_eq!(&out.data[192..196], &[0xFF, 0xFB, 0x14, 0x00], "Xing TOC overwrote frame 2 header");
}

#[test]
fn mp4_total_sample_bytes_overflow_is_inconsistent() {
    fn mk_box(tag: &[u8; 4], payload: &[u8]) -> Vec<u8> {
        let mut b = Vec::with_capacity(8 + payload.len());
        b.extend_from_slice(&((8 + payload.len()) as u32).to_be_bytes());
        b.extend_from_slice(tag);
        b.extend_from_slice(payload);
        b
    }
    let ftyp = mk_box(b"ftyp", b"isom\0\0\x02\0isom");
    let mdat_off = ftyp.len() as u32;
    let mdat = mk_box(b"mdat", b"\x01\x02\x03\x04");
    let mut stsz_p = vec![0u8; 12];
    stsz_p[4..8].copy_from_slice(&0x8000_0000u32.to_be_bytes()); // uniform
    stsz_p[8..12].copy_from_slice(&0x8000_0000u32.to_be_bytes()); // count
    let mut stco_p = vec![0u8; 12];
    stco_p[4..8].copy_from_slice(&1u32.to_be_bytes());
    stco_p[8..12].copy_from_slice(&(mdat_off + 8).to_be_bytes());
    let mut stbl_p = mk_box(b"stsz", &stsz_p);
    stbl_p.extend_from_slice(&mk_box(b"stco", &stco_p));
    let trak = mk_box(b"trak", &mk_box(b"mdia", &mk_box(b"minf", &mk_box(b"stbl", &stbl_p))));
    let mut moov_p = Vec::new();
    for _ in 0..4 {
        moov_p.extend_from_slice(&trak);
    }
    let moov = mk_box(b"moov", &moov_p);
    let mut mp4 = ftyp;
    mp4.extend_from_slice(&mdat);
    mp4.extend_from_slice(&moov);

    let out = dispatch_repair(FileFormat::Mp4, &mp4).expect("dispatch failed");
    assert_ne!(out.report.status, RepairStatus::Healthy);
    assert_ne!(out.report.verification_status, VerificationStatus::VerifiedDecodable);
}

#[test]
fn bmp_extreme_negative_dimensions_do_not_panic() {
    let mut bmp = vec![0u8; 55];
    bmp[0..2].copy_from_slice(b"BM");
    bmp[10..14].copy_from_slice(&0u32.to_le_bytes()); // bfOffBits = 0
    bmp[14..18].copy_from_slice(&40u32.to_le_bytes()); // dib_size = 40
    bmp[18..22].copy_from_slice(&i32::MIN.to_le_bytes());
    bmp[22..26].copy_from_slice(&i32::MIN.to_le_bytes());
    bmp[26..28].copy_from_slice(&1u16.to_le_bytes());
    bmp[28..30].copy_from_slice(&32u16.to_le_bytes());
    let _ = dispatch_repair(FileFormat::Bmp, &bmp);
}

#[test]
fn tiff_max_u32_ifd_offset_does_not_panic() {
    let tiff = b"II*\0\xFF\xFF\xFF\xFF\x00\x00\x00\x00\x00\x00";
    let out = dispatch_repair(FileFormat::Tiff, tiff).expect("dispatch failed");
    assert_eq!(out.report.status, RepairStatus::Unrecoverable);
}

#[test]
fn stream_patch_handles_junk_and_short_inputs_without_panicking() {
    use super::compute_stream_patch;
    let streamable = [
        FileFormat::Wav,
        FileFormat::Webp,
        FileFormat::Bmp,
        FileFormat::Gif,
        FileFormat::Pdf,
        FileFormat::Mp4,
        FileFormat::Mov,
        FileFormat::M4a,
    ];
    for fmt in streamable {
        for (_label, bytes) in junk_inputs() {
            // Short WAV headers legitimately return Err("WAV header is too short").
            if let Ok(patch) = compute_stream_patch(fmt, &bytes, &bytes, bytes.len().max(1)) {
                assert!(
                    patch.head_consumed <= bytes.len(),
                    "{fmt:?} consumed more head bytes than provided"
                );
            }
        }
    }
    // Streaming PDF with missing %%EOF must not report Healthy.
    let pdf_patch = compute_stream_patch(
        FileFormat::Pdf,
        b"%PDF-1.7\n1 0 obj\n<<>>\nendobj\n",
        b"truncated tail without eof",
        10_000,
    )
    .expect("pdf stream patch");
    assert_ne!(pdf_patch.report.status, RepairStatus::Healthy);
}

#[test]
fn inspect_entries_and_metadata_collect_never_panic_on_junk() {
    use super::{collect_metadata_items, inspect_entries};
    for (fmt, _ext) in ALL_FORMATS {
        for (_label, bytes) in junk_inputs() {
            let entries = inspect_entries(*fmt, &bytes);
            assert!(
                entries.len() <= 512,
                "{fmt:?} inspect_entries exceeded bounded output"
            );
        }
    }
    for fmt in [FileFormat::Jpeg, FileFormat::Png, FileFormat::Webp] {
        for (_label, bytes) in junk_inputs() {
            let (items, strippable) = collect_metadata_items(fmt, &bytes);
            assert!(items.is_empty(), "{fmt:?} junk produced metadata items");
            assert_eq!(strippable, 0, "{fmt:?} junk produced strippable segments");
        }
    }
}

#[test]
fn wasm_export_json_contracts_hold_on_valid_and_junk_inputs() {
    use super::{
        detect_format_prefix, diff_repair_bytes, engine_version, extract_metadata, list_zip_entries,
        strip_metadata,
    };

    assert!(!engine_version().is_empty());
    assert_eq!(detect_format_prefix(&valid_png(), Some("a.png".to_string())), "png");
    assert_eq!(detect_format_prefix(HTML_404, Some("x.bin".to_string())), "unknown");

    // extract_metadata on junk and valid PNG
    let meta_junk: serde_json::Value =
        serde_json::from_str(&extract_metadata(HTML_404, Some("x.jpg".to_string())).unwrap()).unwrap();
    assert_eq!(meta_junk["hasMetadata"], false);

    let mut png_with_text = valid_png();
    let iend_pos = png_with_text.len() - 12;
    let iend = png_with_text.split_off(iend_pos);
    png_chunk(&mut png_with_text, b"tEXt", b"Author\0AuditTest");
    png_with_text.extend_from_slice(&iend);

    let meta_png: serde_json::Value =
        serde_json::from_str(&extract_metadata(&png_with_text, Some("a.png".to_string())).unwrap()).unwrap();
    assert_eq!(meta_png["detectedFormat"], "png");
    assert_eq!(meta_png["hasMetadata"], true);
    assert_eq!(meta_png["strippableSegments"], 1);

    // strip_metadata removes the tEXt chunk from PNG and reports removedSegments = 1
    let stripped = strip_metadata(&png_with_text, Some("a.png".to_string())).unwrap();
    let strip_report: serde_json::Value = serde_json::from_str(&stripped.report_json).unwrap();
    assert_eq!(strip_report["removedSegments"], 1);
    assert!(!stripped.data.windows(4).any(|w| w == b"tEXt"));

    // list_zip_entries on junk, truncated header, and valid stored ZIP
    let zip_junk: serde_json::Value =
        serde_json::from_str(&list_zip_entries(HTML_404).unwrap()).unwrap();
    assert_eq!(zip_junk["entryCount"], 0);
    assert_eq!(zip_junk["hasCentralDirectory"], false);

    let trunc_zip: serde_json::Value =
        serde_json::from_str(&list_zip_entries(b"PK\x03\x04\x00\x00").unwrap()).unwrap();
    assert_eq!(trunc_zip["entryCount"], 0);

    let valid_zip = build_zip(&[("alpha.txt", b"hello"), ("beta.bin", &[1, 2, 3])], 0);
    let zip_ok: serde_json::Value =
        serde_json::from_str(&list_zip_entries(&valid_zip).unwrap()).unwrap();
    assert_eq!(zip_ok["hasCentralDirectory"], true);
    assert_eq!(zip_ok["entryCount"], 2);

    // diff_repair_bytes on valid PNG, healthy ZIP, and HTML 404 masquerading as JPEG
    let diff_png: serde_json::Value =
        serde_json::from_str(&diff_repair_bytes(&valid_png(), Some("a.png".to_string())).unwrap()).unwrap();
    assert_eq!(diff_png["status"], "healthy");
    assert_eq!(diff_png["hunks"].as_array().unwrap().len(), 0);

    let diff_zip: serde_json::Value =
        serde_json::from_str(&diff_repair_bytes(&valid_zip, Some("a.zip".to_string())).unwrap()).unwrap();
    assert_eq!(diff_zip["status"], "healthy");

    let diff_junk: serde_json::Value =
        serde_json::from_str(&diff_repair_bytes(HTML_404, Some("bad.jpg".to_string())).unwrap()).unwrap();
    assert_eq!(diff_junk["status"], "unrecoverable");
}

