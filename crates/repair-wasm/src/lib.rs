use js_sys::Uint8Array;
use repair_core::{detect_format, FileFormat, RepairError};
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
    let outcome = match format {
        FileFormat::Jpeg
        | FileFormat::Png
        | FileFormat::Webp
        | FileFormat::Gif
        | FileFormat::Bmp => repair_image::repair_image(format, bytes),
        FileFormat::Wav | FileFormat::Mp3 => repair_audio::repair_audio(format, bytes),
        FileFormat::Xlsx
        | FileFormat::Docx
        | FileFormat::Pptx
        | FileFormat::Pdf
        | FileFormat::Csv
        | FileFormat::Zip => repair_sheet::repair_sheet(format, bytes),
        FileFormat::Unknown => {
            return Err(JsValue::from_str(
                &RepairError::UnsupportedFormat.to_string(),
            ));
        }
    };

    let report_json = serde_json::to_string(&outcome.report)
        .map_err(|err| JsValue::from_str(&err.to_string()))?;

    Ok(WasmRepairResult {
        report_json,
        data: outcome.data,
    })
}

/// Returns the version of the WASM repair engine (useful for smoke tests).
#[wasm_bindgen]
pub fn engine_version() -> String {
    env!("CARGO_PKG_VERSION").to_string()
}
