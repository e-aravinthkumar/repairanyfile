use repair_core::{detect_format, FileFormat};
use std::fs;
fn main() {
    let dir = std::env::args().nth(1).unwrap();
    let out = std::env::args().nth(2).unwrap();
    let mut names: Vec<_> = fs::read_dir(&dir).unwrap().map(|e| e.unwrap().path()).collect();
    names.sort();
    for p in names {
        let name = p.file_name().unwrap().to_string_lossy().to_string();
        let bytes = fs::read(&p).unwrap();
        let f = detect_format(&bytes, Some(&name));
        let o = match f {
            FileFormat::Jpeg|FileFormat::Png|FileFormat::Webp|FileFormat::Gif|FileFormat::Bmp|FileFormat::Tiff|FileFormat::Ico|FileFormat::Heic|FileFormat::Psd|FileFormat::Dng => repair_image::repair_image(f,&bytes),
            FileFormat::Wav|FileFormat::Mp3 => repair_audio::repair_audio(f,&bytes),
            FileFormat::Mp4|FileFormat::Mov|FileFormat::M4a|FileFormat::Avi => repair_video::repair_video(f,&bytes),
            FileFormat::Unknown => { println!("{name}\tUNKNOWN"); continue; }
            _ => repair_sheet::repair_sheet(f,&bytes),
        };
        fs::write(format!("{out}/{name}"), &o.data).unwrap();
        println!("{name}\t{}", serde_json::to_string(&o.report).unwrap());
    }
}
