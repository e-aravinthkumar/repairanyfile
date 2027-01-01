use repair_core::{detect_format, FileFormat, RepairStatus};

struct BenchCase {
    name: &'static str,
    format: &'static str,
    filename: &'static str,
    bytes: Vec<u8>,
}

fn run_case(c: &BenchCase) -> (&'static str, String) {
    let fmt = detect_format(&c.bytes, Some(c.filename));
    let outcome = match fmt {
        FileFormat::Jpeg
        | FileFormat::Png
        | FileFormat::Webp
        | FileFormat::Gif
        | FileFormat::Bmp
        | FileFormat::Tiff
        | FileFormat::Ico
        | FileFormat::Heic
        | FileFormat::Psd
        | FileFormat::Dng => repair_image::repair_image(fmt, &c.bytes),
        FileFormat::Wav | FileFormat::Mp3 => repair_audio::repair_audio(fmt, &c.bytes),
        FileFormat::Mp4 | FileFormat::Mov | FileFormat::M4a | FileFormat::Avi => {
            repair_video::repair_video(fmt, &c.bytes)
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
        | FileFormat::Sqlite => repair_sheet::repair_sheet(fmt, &c.bytes),
        FileFormat::Unknown => return ("Unrecoverable", "Unknown format".to_string()),
    };
    let label = match outcome.report.status {
        RepairStatus::Healthy => "Healthy",
        RepairStatus::Repaired => "Repaired",
        RepairStatus::PartiallyRepaired => "Partial",
        RepairStatus::Unrecoverable => "Unrecoverable",
    };
    (label, outcome.report.plain_summary)
}

fn crc32(data: &[u8]) -> u32 {
    let mut crc = 0xFFFF_FFFFu32;
    for &b in data {
        crc ^= u32::from(b);
        for _ in 0..8 {
            let mask = (crc & 1).wrapping_neg();
            crc = (crc >> 1) ^ (0xEDB8_8320 & mask);
        }
    }
    !crc
}

fn adler32(data: &[u8]) -> u32 {
    let mut s1 = 1u32;
    let mut s2 = 0u32;
    for &b in data {
        s1 = (s1 + u32::from(b)) % 65_521;
        s2 = (s2 + s1) % 65_521;
    }
    (s2 << 16) | s1
}

/// Uncompressed zlib stream (level 0 stored block) for a valid 1x1 RGB PNG scanline.
fn stored_zlib_rgb_1x1() -> Vec<u8> {
    let raw = [0u8, 0x10, 0x20, 0x30]; // filter=None + RGB(0x10, 0x20, 0x30)
    let len = raw.len() as u16;
    let mut z = vec![0x78, 0x01, 0x01]; // zlib header + BFINAL=1, BTYPE=00 (stored)
    z.extend_from_slice(&len.to_le_bytes());
    z.extend_from_slice(&(!len).to_le_bytes());
    z.extend_from_slice(&raw);
    z.extend_from_slice(&adler32(&raw).to_be_bytes());
    z
}

fn push_png_chunk(out: &mut Vec<u8>, tag: &[u8; 4], payload: &[u8]) {
    out.extend_from_slice(&(payload.len() as u32).to_be_bytes());
    out.extend_from_slice(tag);
    out.extend_from_slice(payload);
    let mut crc_input = Vec::with_capacity(4 + payload.len());
    crc_input.extend_from_slice(tag);
    crc_input.extend_from_slice(payload);
    out.extend_from_slice(&crc32(&crc_input).to_be_bytes());
}

fn valid_png_1x1(include_iend: bool, zero_ihdr_crc: bool) -> Vec<u8> {
    let mut png = vec![0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];
    let ihdr = [0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0];
    push_png_chunk(&mut png, b"IHDR", &ihdr);
    if zero_ihdr_crc {
        let len = png.len();
        png[len - 4..len].copy_from_slice(&[0, 0, 0, 0]);
    }
    push_png_chunk(&mut png, b"IDAT", &stored_zlib_rgb_1x1());
    if include_iend {
        push_png_chunk(&mut png, b"IEND", &[]);
    }
    png
}

fn make_zip_entry(inner: &str, payload: &[u8]) -> Vec<u8> {
    let mut v = Vec::new();
    v.extend_from_slice(&0x04034B50u32.to_le_bytes());
    v.extend_from_slice(&20u16.to_le_bytes());
    v.extend_from_slice(&0u16.to_le_bytes());
    v.extend_from_slice(&0u16.to_le_bytes());
    v.extend_from_slice(&[0; 4]);
    v.extend_from_slice(&crc32(payload).to_le_bytes());
    v.extend_from_slice(&(payload.len() as u32).to_le_bytes());
    v.extend_from_slice(&(payload.len() as u32).to_le_bytes());
    v.extend_from_slice(&(inner.len() as u16).to_le_bytes());
    v.extend_from_slice(&0u16.to_le_bytes());
    v.extend_from_slice(inner.as_bytes());
    v.extend_from_slice(payload);
    v
}

fn make_ooxml_missing_cd(main_part: &str, main_xml: &[u8]) -> Vec<u8> {
    let mut v = make_zip_entry(
        "[Content_Types].xml",
        br#"<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>"#,
    );
    v.extend_from_slice(&make_zip_entry(
        "_rels/.rels",
        br#"<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"/>"#,
    ));
    v.extend_from_slice(&make_zip_entry(main_part, main_xml));
    v
}

fn isobmff_box(tag: &[u8; 4], payload: &[u8]) -> Vec<u8> {
    let mut v = Vec::with_capacity(8 + payload.len());
    v.extend_from_slice(&((8 + payload.len()) as u32).to_be_bytes());
    v.extend_from_slice(tag);
    v.extend_from_slice(payload);
    v
}

fn sample_moov(chunk_offset: u32, sizes: &[u32], codec: &[u8; 4]) -> Vec<u8> {
    let full = |payload: &[u8]| {
        let mut v = vec![0u8; 4];
        v.extend_from_slice(payload);
        v
    };
    let mut stsd_p = vec![0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 8];
    stsd_p.extend_from_slice(codec);
    let stsd = isobmff_box(b"stsd", &stsd_p);

    let mut stsz_p = 0u32.to_be_bytes().to_vec();
    stsz_p.extend_from_slice(&(sizes.len() as u32).to_be_bytes());
    for sz in sizes {
        stsz_p.extend_from_slice(&sz.to_be_bytes());
    }
    let stsz = isobmff_box(b"stsz", &full(&stsz_p));

    let mut stco_p = 1u32.to_be_bytes().to_vec();
    stco_p.extend_from_slice(&chunk_offset.to_be_bytes());
    let stco = isobmff_box(b"stco", &full(&stco_p));

    let mut stbl_p = stsd;
    stbl_p.extend_from_slice(&stsz);
    stbl_p.extend_from_slice(&stco);
    let minf = isobmff_box(b"minf", &isobmff_box(b"stbl", &stbl_p));
    let mdia = isobmff_box(b"mdia", &minf);
    let trak = isobmff_box(b"trak", &mdia);

    // Minimal v0 mvhd (100 bytes payload)
    let mut mvhd_p = vec![0u8; 100];
    mvhd_p[12..16].copy_from_slice(&1000u32.to_be_bytes()); // timescale
    mvhd_p[16..20].copy_from_slice(&1000u32.to_be_bytes()); // duration
    let mut moov_p = isobmff_box(b"mvhd", &mvhd_p);
    moov_p.extend_from_slice(&trak);
    isobmff_box(b"moov", &moov_p)
}

fn make_isobmff_zeroed_mdat(brand: &[u8; 4], compat: &[u8; 4], codec: &[u8; 4]) -> Vec<u8> {
    let mut ftyp_p = brand.to_vec();
    ftyp_p.extend_from_slice(&[0x00, 0x00, 0x02, 0x00]);
    ftyp_p.extend_from_slice(compat);
    let ftyp = isobmff_box(b"ftyp", &ftyp_p);
    let moov_len = sample_moov(0, &[4], codec).len();
    let mdat_off = ftyp.len() + moov_len;
    let mut v = ftyp;
    v.extend_from_slice(&sample_moov((mdat_off + 8) as u32, &[4], codec));
    v.extend_from_slice(&0u32.to_be_bytes()); // zeroed mdat size
    v.extend_from_slice(b"mdat");
    v.extend_from_slice(&[1, 2, 3, 4]);
    v
}

fn main() {
    let mut jpg = vec![0xFF, 0xDB, 0x00, 0x43, 0x00];
    jpg.extend_from_slice(&[16u8; 64]);
    jpg.extend_from_slice(&[0xFF, 0xC0, 0x00, 0x0B, 0x08, 0, 8, 0, 8, 1, 1, 0x11, 0]);
    jpg.extend_from_slice(&[0xFF, 0xDA, 0x00, 0x08, 1, 1, 0, 0, 0x3F, 0, 0x12, 0x34]);

    let png = valid_png_1x1(false, true);

    let mut webp = b"RIFF\x00\x00\x00\x00WEBPVP8 ".to_vec();
    webp.extend_from_slice(&5u32.to_le_bytes());
    webp.extend_from_slice(&[1, 2, 3, 4, 5]); // missing pad byte

    // Realistic 1x1 GIF with corrupted 6-byte signature and missing 0x3B trailer.
    let mut gif = b"XXXXXX\x01\x00\x01\x00\x00\x00\x00".to_vec();
    gif.extend_from_slice(&[0x2C, 0x00, 0x00, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00]);
    gif.extend_from_slice(&[0x02, 0x02, 0x44, 0x01, 0x00]); // LZW data + block terminator

    let mut bmp = vec![0u8; 30];
    bmp[10] = 26;
    bmp[14] = 12;

    let mut tiff = b"II".to_vec();
    tiff.extend_from_slice(&99u16.to_le_bytes()); // bad magic
    tiff.extend_from_slice(&8u32.to_le_bytes());
    tiff.extend_from_slice(&1u16.to_le_bytes());
    tiff.extend_from_slice(&[0u8; 12]);
    tiff.extend_from_slice(&9999u32.to_le_bytes());

    // Realistic ICO with corrupted ICONDIR header, wrong entry size, and a valid embedded 1x1 PNG.
    let ico_png = valid_png_1x1(true, false);
    let mut ico = vec![9, 0, 1, 0, 1, 0, 1, 1, 0, 0, 1, 0, 32, 0];
    ico.extend_from_slice(&500u32.to_le_bytes()); // wrong bytes_in_res
    ico.extend_from_slice(&22u32.to_le_bytes());
    ico.extend_from_slice(&ico_png);

    let mut wav = b"RIFF\x00\x00\x00\x00WAVEfmt ".to_vec();
    wav.extend_from_slice(&16u32.to_le_bytes());
    wav.extend_from_slice(&[1, 0, 1, 0, 0x40, 0x1F, 0, 0, 0x80, 0x3E, 0, 0, 2, 0, 16, 0]);
    wav.extend_from_slice(b"data\x00\x00\x00\x00");
    wav.extend_from_slice(&[0u8; 32]);

    let mut mp3 = vec![0x00, 0x12, 0x34, 0x56];
    for _ in 0..3 {
        let mut frame = vec![0u8; 417];
        frame[0] = 0xFF;
        frame[1] = 0xFB;
        frame[2] = 0x90;
        mp3.extend_from_slice(&frame);
    }

    let mp4 = make_isobmff_zeroed_mdat(b"isom", b"isom", b"avc1");
    let mov = make_isobmff_zeroed_mdat(b"qt  ", b"qt  ", b"avc1");
    let m4a = make_isobmff_zeroed_mdat(b"M4A ", b"M4A ", b"mp4a");

    let cases = vec![
        BenchCase { name: "Missing SOI, DHT & EOI", format: "JPEG", filename: "a.jpg", bytes: jpg },
        BenchCase { name: "Zeroed IHDR CRC & missing IEND", format: "PNG", filename: "a.png", bytes: png },
        BenchCase { name: "Odd chunk missing RIFF padding", format: "WebP", filename: "a.webp", bytes: webp },
        BenchCase { name: "Corrupted header & missing 0x3B", format: "GIF", filename: "a.gif", bytes: gif },
        BenchCase { name: "Corrupted BM & bfSize", format: "BMP", filename: "a.bmp", bytes: bmp },
        BenchCase { name: "Bad magic 42 & next-IFD EOF", format: "TIFF", filename: "a.tiff", bytes: tiff },
        BenchCase { name: "Corrupted ICONDIR & entry size", format: "ICO", filename: "a.ico", bytes: ico },
        BenchCase { name: "Unclosed tag & NUL byte", format: "SVG", filename: "a.svg", bytes: b"<svg><rect/>\0".to_vec() },
        BenchCase { name: "Zeroed RIFF & data chunk sizes", format: "WAV", filename: "a.wav", bytes: wav },
        BenchCase { name: "Leading garbage before MPEG frames", format: "MP3", filename: "a.mp3", bytes: mp3 },
        BenchCase { name: "Zeroed mdat size with moov intact", format: "MP4", filename: "a.mp4", bytes: mp4 },
        BenchCase { name: "Zeroed mdat size (QuickTime)", format: "MOV", filename: "a.mov", bytes: mov },
        BenchCase { name: "Missing Central Directory & EOCD", format: "XLSX", filename: "a.xlsx", bytes: make_ooxml_missing_cd("xl/workbook.xml", b"<workbook/>") },
        BenchCase { name: "Missing Central Directory & EOCD", format: "DOCX", filename: "a.docx", bytes: make_ooxml_missing_cd("word/document.xml", b"<w:document/>") },
        BenchCase { name: "Missing Central Directory & EOCD", format: "PPTX", filename: "a.pptx", bytes: make_ooxml_missing_cd("ppt/presentation.xml", b"<p:presentation/>") },
        BenchCase { name: "Missing xref & leading garbage", format: "PDF", filename: "a.pdf", bytes: b"JUNK%PDF-1.4\n1 0 obj\n<<>>\nendobj\n".to_vec() },
        BenchCase { name: "Unclosed quote & NUL byte", format: "CSV", filename: "a.csv", bytes: b"a,b\n\"1,2\0\n".to_vec() },
        BenchCase { name: "Trailing comma & unclosed brace", format: "JSON", filename: "a.json", bytes: b"{\"a\":[1,],".to_vec() },
        BenchCase { name: "Unclosed tag & NUL byte", format: "XML", filename: "a.xml", bytes: b"<root><item>x\0".to_vec() },
        BenchCase { name: "Missing Central Directory & EOCD", format: "ZIP", filename: "a.zip", bytes: make_zip_entry("readme.txt", b"hello") },
        BenchCase { name: "All-zero payload (honest fail)", format: "JPEG", filename: "zero.jpg", bytes: vec![0u8; 128] },
        BenchCase { name: "Missing moov atom (honest fail)", format: "MP4", filename: "nomoov.mp4", bytes: b"\x00\x00\x00\x10ftypisom\x00\x00\x02\x00\x00\x00\x00\x0cmdat1234".to_vec() },
        BenchCase {
            name: "Missing idx1 index & wrong RIFF size",
            format: "AVI",
            filename: "a.avi",
            bytes: {
                let mut v = Vec::new();
                v.extend_from_slice(b"RIFF\x00\x00\x00\x00AVI LIST\x10\x00\x00\x00movi00dc\x04\x00\x00\x00\x11\x22\x33\x44");
                v
            },
        },
        BenchCase {
            name: "Zeroed mdat size with moov intact",
            format: "M4A",
            filename: "a.m4a",
            bytes: m4a,
        },
        BenchCase {
            name: "Missing Central Directory & EOCD",
            format: "EPUB",
            filename: "a.epub",
            bytes: {
                let mut v = make_zip_entry("mimetype", b"application/epub+zip");
                v.extend_from_slice(&make_zip_entry("META-INF/container.xml", b"<container/>"));
                v
            },
        },
        BenchCase {
            name: "Trailing garbage after meta/mdat boxes",
            format: "HEIC",
            filename: "a.heic",
            bytes: {
                let mut v = Vec::new();
                v.extend_from_slice(&20u32.to_be_bytes());
                v.extend_from_slice(b"ftypheic\x00\x00\x00\x00mif1");
                v.extend_from_slice(&20u32.to_be_bytes());
                v.extend_from_slice(b"meta\x00\x00\x00\x00\x00\x00\x00\x08hdlr");
                v.extend_from_slice(&12u32.to_be_bytes());
                v.extend_from_slice(b"mdat\x01\x02\x03\x04");
                v.extend_from_slice(&[0xDE, 0xAD, 0xBE, 0xEF]);
                v
            },
        },
        BenchCase {
            name: "Reserved header byte & section length overflow",
            format: "PSD",
            filename: "a.psd",
            bytes: {
                let mut v = Vec::new();
                v.extend_from_slice(b"8BPS\x00\x01\xAA\x00\x00\x00\x00\x00");
                v.extend_from_slice(&3u16.to_be_bytes());
                v.extend_from_slice(&16u32.to_be_bytes());
                v.extend_from_slice(&16u32.to_be_bytes());
                v.extend_from_slice(&8u16.to_be_bytes());
                v.extend_from_slice(&3u16.to_be_bytes());
                v.extend_from_slice(&99999u32.to_be_bytes());
                v.extend_from_slice(&[0u8; 8]);
                v
            },
        },
        BenchCase {
            name: "Bad TIFF magic 42 & IFD EOF",
            format: "DNG",
            filename: "a.dng",
            bytes: {
                let mut v = Vec::new();
                v.extend_from_slice(b"II\x99\x00");
                v.extend_from_slice(&8u32.to_le_bytes());
                v.extend_from_slice(&1u16.to_le_bytes());
                v.extend_from_slice(&[0u8; 12]);
                v.extend_from_slice(&9999u32.to_le_bytes());
                v
            },
        },
        BenchCase {
            name: "Leading garbage & missing EOF",
            format: "AI",
            filename: "a.ai",
            bytes: b"JUNK%PDF-1.5\n1 0 obj\n<<>>\nendobj\n".to_vec(),
        },
        BenchCase {
            name: "Encrypted or random data, no RIFF header (real report #21)",
            format: "WebP",
            filename: "report21.webp",
            bytes: {
                let mut v = vec![
                    0x4B, 0x77, 0x76, 0x77, 0x6B, 0xB6, 0x27, 0x3D, 0x4C, 0x9A, 0x6A, 0x77,
                    0xF2, 0xB9, 0x71, 0x4B, 0xBF, 0x3F, 0xC6, 0xAD, 0x57, 0xF7, 0x61, 0x16,
                    0xF5, 0x4D, 0xEC, 0x73, 0x98, 0x4E, 0x0D, 0x9C,
                ];
                let mut state: u64 = 0x9E37_79B9_7F4A_7C15;
                while v.len() < 4096 {
                    state ^= state << 13;
                    state ^= state >> 7;
                    state ^= state << 17;
                    v.push((state & 0xFF) as u8);
                }
                v
            },
        },
        BenchCase {
            name: "Fake ID3 header followed by Base64 text (real report #22)",
            format: "MP3",
            filename: "report22.mp3",
            bytes: {
                let mut v = vec![
                    0x49, 0x44, 0x33, 0x6A, 0x47, 0x74, 0x7A, 0x48, 0x66, 0x71, 0x62, 0x33,
                    0x73, 0x2B, 0x31, 0x74, 0x2B, 0x52, 0x49, 0x68, 0x4C, 0x6D, 0x76, 0x76,
                    0x72, 0x59, 0x4D, 0x76, 0x77, 0x51, 0x59, 0x78,
                ];
                let pad = b"YWJjZGVmZ2hpamtsbW5vcHFyc3R1dnd4eXowMTIzNDU2Nzg5+/=";
                while v.len() < 4096 {
                    let take = (4096 - v.len()).min(pad.len());
                    v.extend_from_slice(&pad[..take]);
                }
                v
            },
        },
        BenchCase {
            name: "One byte missing after header (real file, OPF format-corpus)",
            format: "PDF",
            filename: "opf-corruptionOneByteMissing.pdf",
            bytes: include_bytes!("../benchmark-corpus/opf-corruptionOneByteMissing.pdf").to_vec(),
        },
        BenchCase {
            name: "macOS AppleDouble stub saved as .pdf (real file, OPF format-corpus)",
            format: "PDF",
            filename: "opf-PDF-HUL-137-appledouble.pdf",
            bytes: include_bytes!("../benchmark-corpus/opf-PDF-HUL-137-appledouble.pdf").to_vec(),
        },
        BenchCase {
            name: "Stray second BOM before root element (real file, OPF format-corpus)",
            format: "XML",
            filename: "opf-XML-HUL-1-monitors.xml",
            bytes: include_bytes!("../benchmark-corpus/opf-XML-HUL-1-monitors.xml").to_vec(),
        },
    ];

    let mut passed = 0usize;
    let mut unrecoverable = 0usize;
    for c in &cases {
        let (status, summary) = run_case(c);
        if status == "Repaired" || status == "Partial" || status == "Healthy" {
            passed += 1;
        } else {
            unrecoverable += 1;
        }
        println!("{} | {} | {} | {}", c.format, c.name, status, summary);
    }
    println!("TOTAL={} RECOVERED={} UNRECOVERABLE={}", cases.len(), passed, unrecoverable);
}
