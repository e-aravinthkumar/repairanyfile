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

fn make_zip_entry(inner: &str, payload: &[u8]) -> Vec<u8> {
    let mut v = Vec::new();
    v.extend_from_slice(&0x04034B50u32.to_le_bytes());
    v.extend_from_slice(&20u16.to_le_bytes());
    v.extend_from_slice(&0u16.to_le_bytes());
    v.extend_from_slice(&0u16.to_le_bytes());
    v.extend_from_slice(&[0; 4]);
    v.extend_from_slice(&[0; 4]);
    v.extend_from_slice(&(payload.len() as u32).to_le_bytes());
    v.extend_from_slice(&(payload.len() as u32).to_le_bytes());
    v.extend_from_slice(&(inner.len() as u16).to_le_bytes());
    v.extend_from_slice(&0u16.to_le_bytes());
    v.extend_from_slice(inner.as_bytes());
    v.extend_from_slice(payload);
    v
}

fn main() {
    let mut jpg = vec![0xFF, 0xDB, 0x00, 0x43, 0x00];
    jpg.extend_from_slice(&[16u8; 64]);
    jpg.extend_from_slice(&[0xFF, 0xC0, 0x00, 0x0B, 0x08, 0, 8, 0, 8, 1, 1, 0x11, 0]);
    jpg.extend_from_slice(&[0xFF, 0xDA, 0x00, 0x08, 1, 1, 0, 0, 0x3F, 0, 0x12, 0x34]);

    let mut png = vec![0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];
    png.extend_from_slice(&13u32.to_be_bytes());
    png.extend_from_slice(b"IHDR");
    png.extend_from_slice(&[0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0]);
    png.extend_from_slice(&[0, 0, 0, 0]); // zeroed CRC
    png.extend_from_slice(&4u32.to_be_bytes());
    png.extend_from_slice(b"IDAT");
    png.extend_from_slice(&[0x78, 0x9C, 0x03, 0x00, 0, 0, 0, 0]);

    let mut webp = b"RIFF\x00\x00\x00\x00WEBPVP8 ".to_vec();
    webp.extend_from_slice(&5u32.to_le_bytes());
    webp.extend_from_slice(&[1, 2, 3, 4, 5]); // missing pad byte

    let mut gif = b"XXXXXX\x01\x00\x01\x00\x80\x00\x00\x2c".to_vec();
    gif.extend_from_slice(&[0u8; 10]);

    let mut bmp = vec![0u8; 30];
    bmp[10] = 26;
    bmp[14] = 12;

    let mut tiff = b"II".to_vec();
    tiff.extend_from_slice(&99u16.to_le_bytes()); // bad magic
    tiff.extend_from_slice(&8u32.to_le_bytes());
    tiff.extend_from_slice(&1u16.to_le_bytes());
    tiff.extend_from_slice(&[0u8; 12]);
    tiff.extend_from_slice(&9999u32.to_le_bytes());

    let mut ico = vec![9, 0, 1, 0, 1, 0, 16, 16, 0, 0, 1, 0, 32, 0];
    ico.extend_from_slice(&500u32.to_le_bytes());
    ico.extend_from_slice(&22u32.to_le_bytes());
    ico.extend_from_slice(&[1, 2, 3, 4, 5, 6, 7, 8]);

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

    let mut mp4 = Vec::new();
    mp4.extend_from_slice(&16u32.to_be_bytes());
    mp4.extend_from_slice(b"ftypisom\x00\x00\x02\x00");
    mp4.extend_from_slice(&8u32.to_be_bytes());
    mp4.extend_from_slice(b"moov");
    mp4.extend_from_slice(&0u32.to_be_bytes());
    mp4.extend_from_slice(b"mdat");
    mp4.extend_from_slice(&[1, 2, 3, 4]);

    let mut mov = mp4.clone();
    mov[8..12].copy_from_slice(b"qt  ");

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
        BenchCase { name: "Missing Central Directory & EOCD", format: "XLSX", filename: "a.xlsx", bytes: make_zip_entry("xl/workbook.xml", b"<workbook/>") },
        BenchCase { name: "Missing Central Directory & EOCD", format: "DOCX", filename: "a.docx", bytes: make_zip_entry("word/document.xml", b"<w:document/>") },
        BenchCase { name: "Missing Central Directory & EOCD", format: "PPTX", filename: "a.pptx", bytes: make_zip_entry("ppt/presentation.xml", b"<p:presentation/>") },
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
            bytes: {
                let mut v = Vec::new();
                v.extend_from_slice(&20u32.to_be_bytes());
                v.extend_from_slice(b"ftypM4A \x00\x00\x00\x00M4A ");
                v.extend_from_slice(&16u32.to_be_bytes());
                v.extend_from_slice(b"moov\x00\x00\x00\x08mvhd");
                v.extend_from_slice(&0u32.to_be_bytes()); // zeroed mdat size
                v.extend_from_slice(b"mdat\x01\x02\x03\x04\x05\x06\x07\x08");
                v
            },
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
