use repair_core::{FileFormat, RepairOutcome, RepairReport, RepairStatus, VerificationStatus};

const LOCAL_FILE_SIG: [u8; 4] = [0x50, 0x4B, 0x03, 0x04];
const DATA_DESC_SIG: [u8; 4] = [0x50, 0x4B, 0x07, 0x08];
const CENTRAL_DIR_SIG: [u8; 4] = [0x50, 0x4B, 0x01, 0x02];
const EOCD_SIG: [u8; 4] = [0x50, 0x4B, 0x05, 0x06];

/// Repair an XLSX/DOCX/PPTX/ZIP container, PDF document, or CSV/TSV spreadsheet.
pub fn repair_sheet(format: FileFormat, bytes: &[u8]) -> RepairOutcome {
    match format {
        FileFormat::Xlsx | FileFormat::Docx | FileFormat::Pptx | FileFormat::Zip => {
            repair_zip_container(format, bytes)
        }
        FileFormat::Epub => repair_epub(bytes),
        FileFormat::Pdf => repair_pdf(bytes),
        FileFormat::Ai => repair_ai(bytes),
        FileFormat::Csv => repair_csv(bytes),
        FileFormat::Json => repair_json(bytes),
        FileFormat::Xml | FileFormat::Svg => repair_markup(format, bytes),
        FileFormat::Sqlite => repair_sqlite(bytes),
        _ => RepairOutcome {
            report: RepairReport {
                detected_format: format,
                status: RepairStatus::Unrecoverable,
                verification_status: VerificationStatus::Unreadable,
                plain_summary: "This file is not a supported document, spreadsheet, or archive format.".to_string(),
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: vec!["Not a supported document, spreadsheet, or archive format".to_string()],
                actions_taken: Vec::new(),
                notes: vec!["Supported formats: XLSX, DOCX, PPTX, PDF, CSV, ZIP.".to_string()],
                recovered_percentage: None,
            },
            data: bytes.to_vec(),
        },
    }
}

struct ZipEntryMeta {
    local_offset: u32,
    local_end: u32,
    version_needed: [u8; 2],
    flags: [u8; 2],
    method: [u8; 2],
    mod_time: [u8; 2],
    mod_date: [u8; 2],
    crc32: [u8; 4],
    comp_size: u32,
    uncomp_size: [u8; 4],
    filename: Vec<u8>,
    extra: Vec<u8>,
}

fn is_ooxml_rels_entry(name: &str) -> bool {
    name.ends_with(".rels")
        && (name == "_rels/.rels"
            || name.starts_with("word/_rels/")
            || name.starts_with("xl/_rels/")
            || name.starts_with("ppt/_rels/"))
}

fn ooxml_rels_base_dir(name: &str) -> &'static str {
    if name.starts_with("word/_rels/") {
        "word/"
    } else if name.starts_with("xl/_rels/") {
        "xl/"
    } else if name.starts_with("ppt/_rels/") {
        "ppt/"
    } else {
        ""
    }
}

fn normalize_ooxml_path(base_dir: &str, target: &str) -> String {
    let raw = if let Some(abs) = target.strip_prefix('/') {
        abs.to_string()
    } else {
        format!("{base_dir}{target}")
    };
    let mut parts: Vec<&str> = Vec::new();
    for seg in raw.split('/') {
        if seg.is_empty() || seg == "." {
            continue;
        }
        if seg == ".." {
            parts.pop();
        } else {
            parts.push(seg);
        }
    }
    parts.join("/")
}

fn extract_xml_attr(tag: &str, attr_name: &str) -> Option<String> {
    let bytes = tag.as_bytes();
    let alen = attr_name.len();
    let mut i = 0usize;
    while i + alen + 1 < bytes.len() {
        if &bytes[i..i + alen] == attr_name.as_bytes() {
            let valid_before = i == 0 || bytes[i - 1].is_ascii_whitespace();
            if valid_before {
                let mut k = i + alen;
                while k < bytes.len() && bytes[k].is_ascii_whitespace() {
                    k += 1;
                }
                if k < bytes.len() && bytes[k] == b'=' {
                    k += 1;
                    while k < bytes.len() && bytes[k].is_ascii_whitespace() {
                        k += 1;
                    }
                    if k < bytes.len() && (bytes[k] == b'"' || bytes[k] == b'\'') {
                        let quote = bytes[k];
                        let val_start = k + 1;
                        if let Some(rel_end) = bytes[val_start..].iter().position(|&b| b == quote) {
                            return Some(tag[val_start..val_start + rel_end].to_string());
                        }
                    }
                }
            }
        }
        i += 1;
    }
    None
}

fn prune_xml_elements<F>(xml: &str, tag_name: &str, should_drop: F) -> (String, usize)
where
    F: Fn(&str) -> bool,
{
    let open_prefix = format!("<{tag_name}");
    let close_tag = format!("</{tag_name}>");
    let mut out = String::with_capacity(xml.len());
    let mut pruned = 0usize;
    let mut cursor = 0usize;

    while let Some(rel_lt) = xml[cursor..].find(&open_prefix) {
        let start = cursor + rel_lt;
        let after_name = start + open_prefix.len();
        let next_ch = xml[after_name..].chars().next();
        if !matches!(next_ch, Some(c) if c.is_whitespace() || c == '/' || c == '>') {
            out.push_str(&xml[cursor..after_name]);
            cursor = after_name;
            continue;
        }
        let Some(rel_gt) = xml[after_name..].find('>') else {
            break;
        };
        let gt_pos = after_name + rel_gt;
        let tag_str = &xml[start..=gt_pos];
        let is_self_closing = xml[start..gt_pos].trim_end().ends_with('/');
        let elem_end = if is_self_closing {
            gt_pos + 1
        } else if let Some(rel_close) = xml[gt_pos + 1..].find(&close_tag) {
            gt_pos + 1 + rel_close + close_tag.len()
        } else {
            gt_pos + 1
        };

        if should_drop(tag_str) {
            out.push_str(&xml[cursor..start]);
            pruned += 1;
            let mut next = elem_end;
            if xml[next..].starts_with("\r\n") {
                next += 2;
            } else if xml[next..].starts_with('\n') {
                next += 1;
            }
            cursor = next;
        } else {
            out.push_str(&xml[cursor..elem_end]);
            cursor = elem_end;
        }
    }
    out.push_str(&xml[cursor..]);
    (out, pruned)
}

fn decode_zip_entry_xml(bytes: &[u8], method: u16) -> Option<String> {
    let raw = match method {
        0 => bytes.to_vec(),
        8 => miniz_oxide::inflate::decompress_to_vec_with_limit(bytes, 4 * 1024 * 1024).ok()?,
        _ => return None,
    };
    String::from_utf8(raw).ok()
}

fn prune_dangling_ooxml_entries(
    out: &mut Vec<u8>,
    entries: &mut [ZipEntryMeta],
    dropped_names: &[String],
) -> (usize, usize) {
    use std::collections::HashSet;
    let dropped_set: HashSet<String> = dropped_names
        .iter()
        .map(|n| normalize_ooxml_path("", n))
        .collect();
    if dropped_set.is_empty() {
        return (0, 0);
    }

    let mut replacements: Vec<Option<Vec<u8>>> = vec![None; entries.len()];
    let mut pruned_rels = 0usize;
    let mut pruned_overrides = 0usize;

    for (idx, entry) in entries.iter().enumerate() {
        let name = String::from_utf8_lossy(&entry.filename);
        let is_rels = is_ooxml_rels_entry(&name);
        let is_ct = name == "[Content_Types].xml";
        if !is_rels && !is_ct {
            continue;
        }
        let local_off = entry.local_offset as usize;
        let header_end = local_off + 30 + entry.filename.len() + entry.extra.len();
        let payload_end = header_end.saturating_add(entry.comp_size as usize);
        if payload_end > out.len() {
            continue;
        }
        let method = u16::from_le_bytes(entry.method);
        let Some(xml) = decode_zip_entry_xml(&out[header_end..payload_end], method) else {
            continue;
        };

        if is_rels {
            let base_dir = ooxml_rels_base_dir(&name);
            let (updated, removed) = prune_xml_elements(&xml, "Relationship", |tag| {
                if let Some(mode) = extract_xml_attr(tag, "TargetMode") {
                    if mode.eq_ignore_ascii_case("external") {
                        return false;
                    }
                }
                let Some(target) = extract_xml_attr(tag, "Target") else {
                    return false;
                };
                let resolved = normalize_ooxml_path(base_dir, &target);
                dropped_set.contains(&resolved)
            });
            if removed > 0 {
                pruned_rels += removed;
                replacements[idx] = Some(updated.into_bytes());
            }
        } else if is_ct {
            let (updated, removed) = prune_xml_elements(&xml, "Override", |tag| {
                let Some(part_name) = extract_xml_attr(tag, "PartName") else {
                    return false;
                };
                let resolved = normalize_ooxml_path("", &part_name);
                dropped_set.contains(&resolved)
            });
            if removed > 0 {
                pruned_overrides += removed;
                replacements[idx] = Some(updated.into_bytes());
            }
        }
    }

    if pruned_rels == 0 && pruned_overrides == 0 {
        return (0, 0);
    }

    // Rewrite local file entries with updated offsets; modified XML entries are stored uncompressed
    // with refreshed CRC-32, sizes, and cleared bit-3 data-descriptor flag.
    let old_out = std::mem::take(out);
    out.reserve(old_out.len() + 256);

    for (idx, entry) in entries.iter_mut().enumerate() {
        let new_local_offset = out.len() as u32;
        if let Some(new_payload) = replacements[idx].take() {
            let crc = crc32fast::hash(&new_payload);
            let len_u32 = new_payload.len() as u32;
            entry.flags[0] &= !0x08; // clear bit-3 data descriptor flag
            entry.method = 0u16.to_le_bytes(); // stored
            entry.crc32 = crc.to_le_bytes();
            entry.comp_size = len_u32;
            entry.uncomp_size = len_u32.to_le_bytes();

            out.extend_from_slice(&LOCAL_FILE_SIG);
            out.extend_from_slice(&entry.version_needed);
            out.extend_from_slice(&entry.flags);
            out.extend_from_slice(&entry.method);
            out.extend_from_slice(&entry.mod_time);
            out.extend_from_slice(&entry.mod_date);
            out.extend_from_slice(&entry.crc32);
            out.extend_from_slice(&entry.comp_size.to_le_bytes());
            out.extend_from_slice(&entry.uncomp_size);
            out.extend_from_slice(&(entry.filename.len() as u16).to_le_bytes());
            out.extend_from_slice(&(entry.extra.len() as u16).to_le_bytes());
            out.extend_from_slice(&entry.filename);
            out.extend_from_slice(&entry.extra);
            out.extend_from_slice(&new_payload);
        } else {
            let start = entry.local_offset as usize;
            let end = entry.local_end as usize;
            out.extend_from_slice(&old_out[start..end]);
        }
        entry.local_offset = new_local_offset;
        entry.local_end = out.len() as u32;
    }

    (pruned_rels, pruned_overrides)
}

fn has_valid_eocd(bytes: &[u8]) -> bool {
    let Some(eocd_pos) = bytes.windows(4).rposition(|w| w == EOCD_SIG) else {
        return false;
    };
    if eocd_pos + 22 > bytes.len() {
        return false;
    }
    let comment_len = u16::from_le_bytes([bytes[eocd_pos + 20], bytes[eocd_pos + 21]]) as usize;
    if eocd_pos.saturating_add(22).saturating_add(comment_len) != bytes.len() {
        return false;
    }
    let total_entries = u16::from_le_bytes([bytes[eocd_pos + 10], bytes[eocd_pos + 11]]) as usize;
    let cd_size = u32::from_le_bytes([
        bytes[eocd_pos + 12],
        bytes[eocd_pos + 13],
        bytes[eocd_pos + 14],
        bytes[eocd_pos + 15],
    ]) as usize;
    let cd_offset = u32::from_le_bytes([
        bytes[eocd_pos + 16],
        bytes[eocd_pos + 17],
        bytes[eocd_pos + 18],
        bytes[eocd_pos + 19],
    ]) as usize;

    if cd_offset.saturating_add(cd_size) > eocd_pos {
        return false;
    }
    if total_entries > 0 {
        if bytes.get(cd_offset..cd_offset + 4) != Some(&CENTRAL_DIR_SIG) {
            return false;
        }
        // Cross-check Central Directory entry CRC-32 values against local file headers.
        let mut cursor = cd_offset;
        let cd_end = cd_offset + cd_size;
        for _ in 0..total_entries {
            if cursor + 46 > cd_end || cursor + 46 > bytes.len() {
                return false;
            }
            if bytes[cursor..cursor + 4] != CENTRAL_DIR_SIG {
                return false;
            }
            let cd_crc = &bytes[cursor + 16..cursor + 20];
            let name_len = u16::from_le_bytes([bytes[cursor + 28], bytes[cursor + 29]]) as usize;
            let extra_len = u16::from_le_bytes([bytes[cursor + 30], bytes[cursor + 31]]) as usize;
            let cmt_len = u16::from_le_bytes([bytes[cursor + 32], bytes[cursor + 33]]) as usize;
            let local_off = u32::from_le_bytes([
                bytes[cursor + 42],
                bytes[cursor + 43],
                bytes[cursor + 44],
                bytes[cursor + 45],
            ]) as usize;
            let Some(local_hdr_end) = local_off.checked_add(30) else {
                return false;
            };
            if local_hdr_end > bytes.len() || bytes[local_off..local_off + 4] != LOCAL_FILE_SIG {
                return false;
            }
            let local_flags = bytes[local_off + 6];
            let local_crc = &bytes[local_off + 14..local_off + 18];
            let has_dd = (local_flags & 0x08) != 0;
            if !(has_dd && local_crc == [0, 0, 0, 0]) && local_crc != cd_crc {
                return false;
            }
            let Some(next) = cursor
                .checked_add(46)
                .and_then(|v| v.checked_add(name_len))
                .and_then(|v| v.checked_add(extra_len))
                .and_then(|v| v.checked_add(cmt_len))
            else {
                return false;
            };
            cursor = next;
        }
    }
    true
}

/// One entry read back from a (valid) Central Directory, used for post-repair verification.
struct CdEntry {
    name: String,
    flags: u16,
    method: u16,
    crc32: u32,
    uncomp_size: usize,
    payload: std::ops::Range<usize>,
}

/// Reads the Central Directory of an archive whose EOCD is already valid.
fn read_central_directory(bytes: &[u8]) -> Option<Vec<CdEntry>> {
    let eocd_pos = bytes.windows(4).rposition(|w| w == EOCD_SIG)?;
    let rd16 = |o: usize| -> Option<usize> {
        Some(u16::from_le_bytes([*bytes.get(o)?, *bytes.get(o.checked_add(1)?)?]) as usize)
    };
    let rd32 = |o: usize| -> Option<usize> {
        let s = bytes.get(o..o.checked_add(4)?)?;
        Some(u32::from_le_bytes([s[0], s[1], s[2], s[3]]) as usize)
    };
    let total = rd16(eocd_pos.checked_add(10)?)?;
    let mut cursor = rd32(eocd_pos.checked_add(16)?)?;
    let mut entries = Vec::with_capacity(total);
    for _ in 0..total {
        let sig_end = cursor.checked_add(4)?;
        if bytes.get(cursor..sig_end)? != CENTRAL_DIR_SIG {
            return None;
        }
        let flags = rd16(cursor.checked_add(8)?)? as u16;
        let method = rd16(cursor.checked_add(10)?)? as u16;
        let crc32 = rd32(cursor.checked_add(16)?)? as u32;
        let comp = rd32(cursor.checked_add(20)?)?;
        let uncomp = rd32(cursor.checked_add(24)?)?;
        let nlen = rd16(cursor.checked_add(28)?)?;
        let elen = rd16(cursor.checked_add(30)?)?;
        let clen = rd16(cursor.checked_add(32)?)?;
        let local = rd32(cursor.checked_add(42)?)?;
        let name_start = cursor.checked_add(46)?;
        let name_end = name_start.checked_add(nlen)?;
        let name = String::from_utf8_lossy(bytes.get(name_start..name_end)?).into_owned();
        if bytes.get(local..local.checked_add(4)?)? != LOCAL_FILE_SIG {
            return None;
        }
        let start = local
            .checked_add(30)?
            .checked_add(rd16(local.checked_add(26)?)?)?
            .checked_add(rd16(local.checked_add(28)?)?)?;
        let end = start.checked_add(comp)?;
        if end > bytes.len() {
            return None;
        }
        entries.push(CdEntry {
            name,
            flags,
            method,
            crc32,
            uncomp_size: uncomp,
            payload: start..end,
        });
        cursor = name_end.checked_add(elen)?.checked_add(clen)?;
    }
    Some(entries)
}

/// Largest single entry we inflate for CRC verification (keeps WASM memory bounded).
const ZIP_VERIFY_MAX_ENTRY: usize = 64 * 1024 * 1024;

/// Decodes a stored/deflated entry payload; `None` when the method is unsupported or too large.
fn decode_zip_payload(entry: &CdEntry, payload: &[u8]) -> Option<Result<Vec<u8>, ()>> {
    match entry.method {
        0 => Some(Ok(payload.to_vec())),
        8 => {
            if entry.uncomp_size > ZIP_VERIFY_MAX_ENTRY {
                return None;
            }
            let limit = entry.uncomp_size.max(1);
            Some(
                miniz_oxide::inflate::decompress_to_vec_with_limit(payload, limit)
                    .map_err(|_| ()),
            )
        }
        _ => None,
    }
}

/// Strict well-formedness check used for OOXML parts and XML/SVG verification:
/// every closing tag must match the innermost open tag, there must be exactly one
/// root element, and no non-whitespace text may appear outside it.
fn xml_is_strictly_balanced(xml: &str) -> bool {
    let mut stack: Vec<&str> = Vec::new();
    let mut roots = 0usize;
    let mut cursor = 0usize;
    let bytes = xml.as_bytes();
    while cursor < xml.len() {
        let Some(lt_rel) = xml[cursor..].find('<') else {
            return stack.is_empty() && roots == 1 && xml[cursor..].trim().is_empty();
        };
        let lt = cursor + lt_rel;
        if stack.is_empty() && !xml[cursor..lt].trim_start_matches('\u{FEFF}').trim().is_empty() {
            return false;
        }
        let rest = &xml[lt..];
        if rest.starts_with("<!--") {
            let Some(end) = rest.find("-->") else { return false };
            cursor = lt + end + 3;
            continue;
        }
        if rest.starts_with("<![CDATA[") {
            if stack.is_empty() {
                return false;
            }
            let Some(end) = rest.find("]]>") else { return false };
            cursor = lt + end + 3;
            continue;
        }
        if rest.starts_with("<?") {
            let Some(end) = rest.find("?>") else { return false };
            cursor = lt + end + 2;
            continue;
        }
        // Find the end of the tag, honouring quoted attribute values.
        let mut i = lt + 1;
        let mut quote: Option<u8> = None;
        while i < bytes.len() {
            let b = bytes[i];
            match quote {
                Some(q) if b == q => quote = None,
                Some(_) => {}
                None if b == b'"' || b == b'\'' => quote = Some(b),
                None if b == b'>' => break,
                None if b == b'<' => return false,
                None => {}
            }
            i += 1;
        }
        if i >= bytes.len() {
            return false;
        }
        let inner = &xml[lt + 1..i];
        cursor = i + 1;
        if inner.starts_with('!') {
            // DOCTYPE (without internal subset brackets containing '>' handled conservatively)
            if !stack.is_empty() || roots > 0 {
                return false;
            }
            continue;
        }
        let name_of = |s: &str| -> String {
            s.split(|c: char| c.is_whitespace() || c == '/')
                .next()
                .unwrap_or("")
                .to_string()
        };
        let valid_name = |n: &str| {
            let mut ch = n.chars();
            matches!(ch.next(), Some(c) if c.is_alphabetic() || c == '_' || c == ':')
                && ch.all(|c| c.is_alphanumeric() || matches!(c, '_' | ':' | '.' | '-'))
        };
        if let Some(closing) = inner.strip_prefix('/') {
            let name = closing.trim();
            match stack.pop() {
                Some(open) if open == name => {}
                _ => return false,
            }
        } else {
            let self_closing = inner.ends_with('/');
            let name = name_of(inner);
            if !valid_name(&name) {
                return false;
            }
            if stack.is_empty() {
                roots += 1;
                if roots > 1 {
                    return false;
                }
            }
            if !self_closing {
                // SAFETY of lifetime: slice the name from the source text.
                let start = lt + 1;
                stack.push(&xml[start..start + name.len()]);
            }
        }
    }
    stack.is_empty() && roots == 1
}

/// Post-repair verification for ZIP-based containers. Walks the Central Directory of the
/// output, rejects encrypted entries, inflates deflated entries to check CRC-32, and for
/// DOCX/XLSX/PPTX verifies the mandatory OOXML parts. Adjusts status/verification in place.
fn verify_zip_outcome(format: FileFormat, outcome: &mut RepairOutcome) {
    if outcome.report.status == RepairStatus::Unrecoverable {
        return;
    }
    let Some(entries) = read_central_directory(&outcome.data) else {
        outcome.report.verification_status = VerificationStatus::ContainerOnly;
        return;
    };
    let report = &mut outcome.report;

    let encrypted: Vec<&str> = entries
        .iter()
        .filter(|e| e.flags & 0x0001 != 0)
        .map(|e| e.name.as_str())
        .collect();
    if !encrypted.is_empty() {
        report.status = RepairStatus::Unrecoverable;
        report.verification_status = VerificationStatus::Unreadable;
        report.recovered_percentage = None;
        report.issues_found.push(format!(
            "{} of {} archive entr{} encrypted (general-purpose flag bit 0 set), e.g. `{}`",
            encrypted.len(),
            entries.len(),
            if encrypted.len() == 1 { "y is" } else { "ies are" },
            encrypted[0]
        ));
        report.notes.push(
            "This archive is encrypted / password-protected. Its contents cannot be verified or repaired without the password, so it was not marked as repaired."
                .to_string(),
        );
        report.plain_summary =
            "Archive is encrypted (password-protected); contents cannot be verified or repaired."
                .to_string();
        return;
    }

    let mut crc_failed: Vec<String> = Vec::new();
    let mut verified = 0usize;
    let mut unverified = 0usize;
    let mut decoded_parts: Vec<(String, Option<String>)> = Vec::new();
    let is_ooxml = matches!(format, FileFormat::Docx | FileFormat::Xlsx | FileFormat::Pptx);
    let main_part_name = match format {
        FileFormat::Docx => "word/document.xml",
        FileFormat::Xlsx => "xl/workbook.xml",
        FileFormat::Pptx => "ppt/presentation.xml",
        _ => "",
    };
    const ZIP_VERIFY_MAX_TOTAL: usize = 128 * 1024 * 1024;
    let mut total_inflated = 0usize;
    for entry in &entries {
        if entry.method == 8
            && total_inflated.saturating_add(entry.uncomp_size) > ZIP_VERIFY_MAX_TOTAL
        {
            unverified += 1;
            continue;
        }
        let payload = &outcome.data[entry.payload.clone()];
        let Some(decoded) = decode_zip_payload(entry, payload) else {
            unverified += 1;
            continue;
        };
        match decoded {
            Err(()) => crc_failed.push(entry.name.clone()),
            Ok(data) => {
                total_inflated = total_inflated.saturating_add(data.len());
                if data.len() != entry.uncomp_size && entry.method == 8 {
                    crc_failed.push(entry.name.clone());
                    continue;
                }
                if entry.crc32 == 0 && !data.is_empty() {
                    // CRC not recorded (e.g. hand-built or streamed archives): cannot verify.
                    unverified += 1;
                } else if crc32fast::hash(&data) != entry.crc32 {
                    crc_failed.push(entry.name.clone());
                    continue;
                } else {
                    verified += 1;
                }
                if is_ooxml
                    && matches!(
                        entry.name.as_str(),
                        "[Content_Types].xml" | "_rels/.rels"
                    )
                    || (is_ooxml && entry.name == main_part_name)
                {
                    decoded_parts.push((entry.name.clone(), String::from_utf8(data).ok()));
                }
            }
        }
    }

    let mut downgrade = false;
    if !crc_failed.is_empty() {
        downgrade = true;
        report.issues_found.push(format!(
            "{} entr{} failed decompression/CRC-32 verification (e.g. `{}`)",
            crc_failed.len(),
            if crc_failed.len() == 1 { "y" } else { "ies" },
            crc_failed[0]
        ));
        report.notes.push(
            "Some entries could not be decompressed or did not match their CRC-32; those files inside the archive are damaged."
                .to_string(),
        );
    }

    let mut ooxml_ok = true;
    if is_ooxml {
        let main_part = match format {
            FileFormat::Docx => "word/document.xml",
            FileFormat::Xlsx => "xl/workbook.xml",
            _ => "ppt/presentation.xml",
        };
        let label = match format {
            FileFormat::Docx => "DOCX",
            FileFormat::Xlsx => "XLSX",
            _ => "PPTX",
        };
        let has_name = |n: &str| entries.iter().any(|e| e.name == n);
        if !has_name(main_part) {
            report.status = RepairStatus::Unrecoverable;
            report.verification_status = VerificationStatus::Unreadable;
            report.recovered_percentage = None;
            report.issues_found.push(format!(
                "Required {label} main part `{main_part}` is missing; this is not a {label} document"
            ));
            report.notes.push(format!(
                "The archive does not contain `{main_part}`, so it cannot be opened as a {label} file (it may be a plain ZIP or a different Office type)."
            ));
            report.plain_summary =
                format!("Archive is not a valid {label} document (missing `{main_part}`).");
            return;
        }
        for required in ["[Content_Types].xml", "_rels/.rels", main_part] {
            if !has_name(required) {
                ooxml_ok = false;
                report
                    .issues_found
                    .push(format!("Required {label} part `{required}` is missing"));
                continue;
            }
            let part = decoded_parts.iter().find(|(n, _)| n == required);
            match part {
                Some((_, Some(text))) if xml_is_strictly_balanced(text) => {}
                Some((_, Some(_))) => {
                    ooxml_ok = false;
                    report.issues_found.push(format!(
                        "{label} part `{required}` is not well-formed XML"
                    ));
                }
                _ => {
                    ooxml_ok = false;
                    report.issues_found.push(format!(
                        "{label} part `{required}` could not be decoded for XML verification"
                    ));
                }
            }
        }
        if !ooxml_ok {
            downgrade = true;
            report.notes.push(format!(
                "Mandatory {label} parts are missing or malformed, so Office apps may refuse to open the file even though the ZIP structure was rebuilt."
            ));
        } else {
            report.actions_taken.push(format!(
                "Verified `[Content_Types].xml`, `_rels/.rels`, and `{main_part}` exist and are well-formed XML"
            ));
        }
    }

    if downgrade {
        if matches!(report.status, RepairStatus::Healthy | RepairStatus::Repaired) {
            report.status = RepairStatus::PartiallyRepaired;
            report.plain_summary = format!(
                "{} Some contents failed strict verification (see details).",
                report.plain_summary.trim_end_matches('.')
            );
        }
        report.verification_status = VerificationStatus::ContainerOnly;
    } else if unverified == 0 && verified > 0 {
        report.verification_status = VerificationStatus::VerifiedDecodable;
        report.actions_taken.push(format!(
            "Decompressed all {verified} entr{} and verified CRC-32",
            if verified == 1 { "y" } else { "ies" }
        ));
    } else {
        report.verification_status = VerificationStatus::ContainerOnly;
    }
}

fn parse_epub_entries(bytes: &[u8]) -> (bool, bool, Vec<String>) {
    let mut issues = Vec::new();
    let mut first_is_valid_mimetype = false;
    let mut has_container_xml = false;
    let mut idx = 0usize;
    let mut entry_num = 0usize;
    while idx + 30 <= bytes.len() {
        let Some(rel) = bytes[idx..].windows(4).position(|w| w == LOCAL_FILE_SIG) else {
            break;
        };
        let pos = idx + rel;
        if pos + 30 > bytes.len() {
            break;
        }
        let method = u16::from_le_bytes([bytes[pos + 8], bytes[pos + 9]]);
        let comp_size = u32::from_le_bytes([
            bytes[pos + 18],
            bytes[pos + 19],
            bytes[pos + 20],
            bytes[pos + 21],
        ]) as usize;
        let name_len = u16::from_le_bytes([bytes[pos + 26], bytes[pos + 27]]) as usize;
        let extra_len = u16::from_le_bytes([bytes[pos + 28], bytes[pos + 29]]) as usize;
        let name_start = pos + 30;
        let name_end = name_start.saturating_add(name_len);
        if name_end > bytes.len() {
            break;
        }
        let name = &bytes[name_start..name_end];
        let data_start = name_end.saturating_add(extra_len);
        let data_end = data_start.saturating_add(comp_size);

        if entry_num == 0 {
            if name != b"mimetype" {
                issues.push(
                    "First EPUB entry is not `mimetype` (EPUB spec requires `mimetype` first)"
                        .to_string(),
                );
            } else if method != 0 {
                issues.push(
                    "EPUB `mimetype` entry is compressed (must be stored uncompressed, method 0)"
                        .to_string(),
                );
            } else if extra_len != 0 {
                issues.push(
                    "EPUB `mimetype` entry has unexpected extra-field padding".to_string(),
                );
            } else if bytes.get(data_start..data_end) != Some(b"application/epub+zip") {
                issues.push(
                    "EPUB `mimetype` payload does not equal `application/epub+zip`".to_string(),
                );
            } else {
                first_is_valid_mimetype = true;
            }
        }
        if name == b"META-INF/container.xml" {
            has_container_xml = true;
        }

        entry_num += 1;
        idx = if data_end > pos + 4 && data_end <= bytes.len() {
            data_end
        } else {
            pos + 4
        };
    }

    if entry_num == 0 {
        issues.push("No readable ZIP local entries found inside EPUB".to_string());
    }
    if !has_container_xml {
        issues.push("Missing required `META-INF/container.xml` entry inside EPUB".to_string());
    }
    (first_is_valid_mimetype, has_container_xml, issues)
}

fn repair_epub(bytes: &[u8]) -> RepairOutcome {
    let mut outcome = repair_zip_container(FileFormat::Epub, bytes);
    let (valid_mime, has_container, epub_issues) = parse_epub_entries(&outcome.data);

    if !epub_issues.is_empty() {
        outcome.report.issues_found.extend(epub_issues);
        if outcome.report.status == RepairStatus::Healthy {
            outcome.report.status = RepairStatus::PartiallyRepaired;
            outcome.report.plain_summary =
                "EPUB ZIP structure is valid, but EPUB spec checks found issues (see details)."
                    .to_string();
        } else if outcome.report.status == RepairStatus::Repaired {
            outcome.report.status = RepairStatus::PartiallyRepaired;
            outcome.report.plain_summary =
                "Rebuilt EPUB ZIP directory, but EPUB spec checks flagged missing/invalid metadata entries."
                    .to_string();
        }
    } else if valid_mime && has_container {
        outcome
            .report
            .actions_taken
            .push("Verified first entry is uncompressed `mimetype` = `application/epub+zip` and `META-INF/container.xml` exists".to_string());
        if outcome.report.status == RepairStatus::Healthy {
            outcome.report.plain_summary =
                "EPUB container, uncompressed `mimetype`, and `META-INF/container.xml` are valid."
                    .to_string();
        }
    }
    outcome.report.detected_format = FileFormat::Epub;
    outcome
}

fn repair_ai(bytes: &[u8]) -> RepairOutcome {
    let mut outcome = repair_pdf(bytes);
    outcome.report.detected_format = FileFormat::Ai;
    outcome.report.notes.push(
        "Modern Adobe Illustrator (.ai) files are PDF-compatible containers. Legacy pre-CS PostScript-only .ai files cannot be rebuilt with PDF xref logic."
            .to_string(),
    );
    outcome
}

/// Carves Local File Headers (`PK\x03\x04`) and rebuilds the ZIP Central Directory & EOCD
/// when missing or truncated (common in corrupted `.xlsx`, `.docx`, `.zip` files).
fn repair_zip_container(format: FileFormat, bytes: &[u8]) -> RepairOutcome {
    let mut outcome = repair_zip_container_structure(format, bytes);
    verify_zip_outcome(format, &mut outcome);
    outcome
}

fn repair_zip_container_structure(format: FileFormat, bytes: &[u8]) -> RepairOutcome {
    const ZIP64_EOCD_SIG: [u8; 4] = [0x50, 0x4B, 0x06, 0x06];
    const ZIP64_LOCATOR_SIG: [u8; 4] = [0x50, 0x4B, 0x06, 0x07];
    let tail_start = bytes.len().saturating_sub(65536 + 22 + 20 + 56);
    let tail = &bytes[tail_start..];
    let has_zip64 = tail.windows(4).enumerate().any(|(i, w)| {
        if w == ZIP64_LOCATOR_SIG && i + 20 <= tail.len() {
            // Valid ZIP64 EOCD locator sits immediately before the 22-byte EOCD (with optional comment).
            let after_loc = i + 20;
            after_loc + 22 <= tail.len() && tail[after_loc..after_loc + 4] == EOCD_SIG
        } else if w == ZIP64_EOCD_SIG && i + 56 <= tail.len() {
            // Valid ZIP64 EOCD record declares record size >= 44 bytes.
            let rec_size = u64::from_le_bytes([
                tail[i + 4], tail[i + 5], tail[i + 6], tail[i + 7],
                tail[i + 8], tail[i + 9], tail[i + 10], tail[i + 11],
            ]);
            rec_size >= 44 && i.saturating_add(12).saturating_add(rec_size.min(usize::MAX as u64) as usize) <= tail.len()
        } else {
            false
        }
    });
    if has_zip64 {
        return RepairOutcome {
            report: RepairReport {
                detected_format: format,
                status: RepairStatus::Unrecoverable,
                verification_status: VerificationStatus::ContainerOnly,
                plain_summary: "ZIP64 archive detected — refusing safe 32-bit Central Directory rewrite.".to_string(),
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: vec!["ZIP64 (64-bit offset/size) archive is not safely rewriteable with 32-bit ZIP headers.".to_string()],
                actions_taken: Vec::new(),
                notes: vec!["Use desktop tools like `7z x archive.zip` or `zip -FF archive.zip --out fixed.zip` to recover ZIP64 archives safely.".to_string()],
                recovered_percentage: None,
            },
            data: bytes.to_vec(),
        };
    }

    if bytes.starts_with(&LOCAL_FILE_SIG) && has_valid_eocd(bytes) {
        return RepairOutcome {
            report: RepairReport {
                detected_format: format,
                status: RepairStatus::Healthy,
                verification_status: VerificationStatus::ContainerOnly,
                plain_summary: "Archive headers and directory index are already valid.".to_string(),
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: Vec::new(),
                actions_taken: vec!["Verified ZIP/OOXML local headers and Central Directory".to_string()],
                notes: vec!["ZIP/OOXML structure is valid. If an Office app still refuses to open the file, an internal XML file inside the archive may be malformed.".to_string()],
                recovered_percentage: Some(100.0),
            },
            data: bytes.to_vec(),
        };
    }

    let mut issues = Vec::new();
    let mut actions = Vec::new();
    let mut out = Vec::with_capacity(bytes.len() + 512);
    let mut entries = Vec::new();
    let mut pos = 0usize;

    // Pre-index PK signatures once so bit-3 data descriptor resolution stays O(N).
    let mut local_sigs = Vec::new();
    let mut cd_sigs = Vec::new();
    let mut dd_sigs = Vec::new();
    for (i, w) in bytes.windows(4).enumerate() {
        if w == LOCAL_FILE_SIG {
            local_sigs.push(i);
        } else if w == CENTRAL_DIR_SIG {
            cd_sigs.push(i);
        } else if w == DATA_DESC_SIG {
            dd_sigs.push(i);
        }
    }

    let mut skipped_entries = 0usize;
    let mut dropped_names: Vec<String> = Vec::new();
    let archive_label = match format {
        FileFormat::Epub => "EPUB/ZIP",
        FileFormat::Zip => "ZIP",
        _ => "ZIP/OOXML",
    };

    while pos + 30 <= bytes.len() {
        let local_idx = local_sigs.partition_point(|&o| o < pos);
        let Some(&found_pos) = local_sigs.get(local_idx) else {
            break;
        };
        pos = found_pos;
        if pos + 30 > bytes.len() {
            break;
        }
        // Reject all-zero stub local headers (`PK\x03\x04` followed by 26 zero bytes).
        if bytes[pos + 4..pos + 30].iter().all(|&b| b == 0) {
            skipped_entries += 1;
            issues.push(format!("Skipped zeroed {archive_label} local header at offset {pos}"));
            actions.push("Ignored all-zero stub local header".to_string());
            pos += 4;
            continue;
        }

        let name_len = u16::from_le_bytes([bytes[pos + 26], bytes[pos + 27]]) as usize;
        let extra_len = u16::from_le_bytes([bytes[pos + 28], bytes[pos + 29]]) as usize;
        let header_end = pos + 30 + name_len + extra_len;
        if header_end > bytes.len() {
            break;
        }
        let entry_name = String::from_utf8_lossy(&bytes[pos + 30..pos + 30 + name_len]).into_owned();
        let method_u16 = u16::from_le_bytes([bytes[pos + 8], bytes[pos + 9]]);

        let mut crc32 = [
            bytes[pos + 14],
            bytes[pos + 15],
            bytes[pos + 16],
            bytes[pos + 17],
        ];
        let mut comp_size = u32::from_le_bytes([
            bytes[pos + 18],
            bytes[pos + 19],
            bytes[pos + 20],
            bytes[pos + 21],
        ]);
        let mut uncomp_size = [
            bytes[pos + 22],
            bytes[pos + 23],
            bytes[pos + 24],
            bytes[pos + 25],
        ];
        let has_data_descriptor = (bytes[pos + 6] & 0x08) != 0;
        let mut payload_end = header_end.saturating_add(comp_size as usize);
        let mut next_pos = payload_end;
        let mut resolved_dd = false;

        if comp_size == 0 || payload_end > bytes.len() {
            let next_local = local_sigs
                .get(local_sigs.partition_point(|&o| o < header_end))
                .copied();
            let next_cd = cd_sigs
                .get(cd_sigs.partition_point(|&o| o < header_end))
                .copied();
            let next_pk_abs = match (next_local, next_cd) {
                (Some(a), Some(b)) => Some(a.min(b)),
                (a, b) => a.or(b),
            };

            // Check for bit-3 Data Descriptor (`PK\x07\x08` + crc32 + comp_size + uncomp_size)
            if has_data_descriptor {
                let dd_idx = dd_sigs.partition_point(|&o| o < header_end);
                if let Some(&dd_pos) = dd_sigs.get(dd_idx) {
                    let within_entry = next_pk_abs.is_none_or(|p| dd_pos < p);
                    if within_entry && dd_pos + 16 <= bytes.len() {
                        let dd_crc = &bytes[dd_pos + 4..dd_pos + 8];
                        let dd_comp = u32::from_le_bytes([
                            bytes[dd_pos + 8],
                            bytes[dd_pos + 9],
                            bytes[dd_pos + 10],
                            bytes[dd_pos + 11],
                        ]);
                        if header_end + dd_comp as usize == dd_pos {
                            crc32.copy_from_slice(dd_crc);
                            comp_size = dd_comp;
                            uncomp_size.copy_from_slice(&bytes[dd_pos + 12..dd_pos + 16]);
                            payload_end = dd_pos;
                            next_pos = dd_pos + 16;
                            resolved_dd = true;
                        }
                    }
                }
            }

            if !resolved_dd && comp_size > 0 && payload_end > bytes.len() {
                // Entry explicitly declares a compressed size that extends past EOF:
                // skip it so the rebuilt Central Directory does not reference a corrupt entry.
                skipped_entries += 1;
                dropped_names.push(entry_name.clone());
                issues.push(format!(
                    "Truncated {archive_label} entry `{entry_name}` (expected {comp_size} bytes, only {} available)",
                    bytes.len().saturating_sub(header_end)
                ));
                actions.push(format!(
                    "Skipped truncated trailing entry `{entry_name}` to keep rebuilt archive valid"
                ));
                break;
            }

            if !resolved_dd && comp_size == 0 {
                // Find next PK header if compressed size is genuinely 0 (e.g. directory or descriptor-less)
                if has_data_descriptor && next_pk_abs.is_none() {
                    skipped_entries += 1;
                    dropped_names.push(entry_name.clone());
                    issues.push(format!(
                        "Truncated streaming {archive_label} entry `{entry_name}` missing data descriptor"
                    ));
                    actions.push(format!(
                        "Skipped truncated trailing entry `{entry_name}` to keep rebuilt archive valid"
                    ));
                    break;
                }
                payload_end = next_pk_abs.unwrap_or(bytes.len());
                comp_size = (payload_end - header_end) as u32;
                next_pos = payload_end;
            }
        } else if has_data_descriptor
            && payload_end + 16 <= bytes.len()
            && bytes[payload_end..payload_end + 4] == DATA_DESC_SIG
        {
            next_pos = payload_end + 16;
        }

        // Verify CRC-32 for uncompressed (method 0 / stored) entries when a CRC is declared.
        let expected_crc = u32::from_le_bytes(crc32);
        if method_u16 == 0 && expected_crc != 0 {
            let actual_crc = crc32fast::hash(&bytes[header_end..payload_end]);
            if actual_crc != expected_crc {
                skipped_entries += 1;
                dropped_names.push(entry_name.clone());
                issues.push(format!(
                    "CRC-32 mismatch on stored {archive_label} entry `{entry_name}` (expected {expected_crc:08x}, got {actual_crc:08x})"
                ));
                actions.push(format!(
                    "Skipped corrupt entry `{entry_name}` with invalid CRC-32"
                ));
                pos = next_pos;
                continue;
            }
        }

        let local_offset = out.len() as u32;
        out.extend_from_slice(&bytes[pos..next_pos]);
        let local_end = out.len() as u32;

        entries.push(ZipEntryMeta {
            local_offset,
            local_end,
            version_needed: [bytes[pos + 4], bytes[pos + 5]],
            flags: [bytes[pos + 6], bytes[pos + 7]],
            method: [bytes[pos + 8], bytes[pos + 9]],
            mod_time: [bytes[pos + 10], bytes[pos + 11]],
            mod_date: [bytes[pos + 12], bytes[pos + 13]],
            crc32,
            comp_size,
            uncomp_size,
            filename: bytes[pos + 30..pos + 30 + name_len].to_vec(),
            extra: bytes[pos + 30 + name_len..header_end].to_vec(),
        });

        pos = next_pos;
    }

    if entries.is_empty() {
        return RepairOutcome {
            report: RepairReport {
                detected_format: format,
                status: RepairStatus::Unrecoverable,
                verification_status: VerificationStatus::Unreadable,
                plain_summary: format!("No valid {archive_label} file entries were found to rebuild the archive."),
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: vec![format!("No valid {archive_label} local file headers found")],
                actions_taken: Vec::new(),
                notes: vec!["Could not find any `PK\\x03\\x04` local file entries to rebuild the archive.".to_string()],
                recovered_percentage: None,
            },
            data: bytes.to_vec(),
        };
    }

    issues.push(format!("Missing or corrupted {archive_label} End-of-Central-Directory"));
    actions.push(format!(
        "Carved {} {archive_label} entries and rebuilt Central Directory",
        entries.len()
    ));

    if entries.len() > u16::MAX as usize {
        return RepairOutcome {
            report: RepairReport {
                detected_format: format,
                status: RepairStatus::Unrecoverable,
                verification_status: VerificationStatus::Unreadable,
                plain_summary: "Archive exceeds the 65,535-entry standard ZIP limit.".to_string(),
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: vec![format!(
                    "Archive has {} entries (exceeds standard 16-bit ZIP limit of 65,535)",
                    entries.len()
                )],
                actions_taken: Vec::new(),
                notes: vec!["Zip64 Central Directory rewriting is not supported yet.".to_string()],
                recovered_percentage: None,
            },
            data: bytes.to_vec(),
        };
    }

    if !dropped_names.is_empty()
        && matches!(
            format,
            FileFormat::Docx | FileFormat::Xlsx | FileFormat::Pptx
        )
    {
        let (pruned_rels, pruned_overrides) =
            prune_dangling_ooxml_entries(&mut out, &mut entries, &dropped_names);
        if pruned_rels > 0 {
            actions.push(format!(
                "Pruned {pruned_rels} dangling OOXML relationship(s) referencing dropped part(s)"
            ));
        }
        if pruned_overrides > 0 {
            actions.push(format!(
                "Removed {pruned_overrides} matching `<Override>` entry/entries from `[Content_Types].xml`"
            ));
        }
    }

    let cd_offset = out.len() as u32;
    for entry in &entries {
        out.extend_from_slice(&CENTRAL_DIR_SIG);
        out.extend_from_slice(&[20, 0]); // version made by
        out.extend_from_slice(&entry.version_needed);
        out.extend_from_slice(&entry.flags);
        out.extend_from_slice(&entry.method);
        out.extend_from_slice(&entry.mod_time);
        out.extend_from_slice(&entry.mod_date);
        out.extend_from_slice(&entry.crc32);
        out.extend_from_slice(&entry.comp_size.to_le_bytes());
        out.extend_from_slice(&entry.uncomp_size);
        out.extend_from_slice(&(entry.filename.len() as u16).to_le_bytes());
        out.extend_from_slice(&(entry.extra.len() as u16).to_le_bytes());
        out.extend_from_slice(&[0, 0]); // comment len
        out.extend_from_slice(&[0, 0]); // disk number start
        out.extend_from_slice(&[0, 0]); // internal attrs
        out.extend_from_slice(&[0, 0, 0, 0]); // external attrs
        out.extend_from_slice(&entry.local_offset.to_le_bytes());
        out.extend_from_slice(&entry.filename);
        out.extend_from_slice(&entry.extra);
    }
    let cd_size = (out.len() as u32) - cd_offset;
    let count = entries.len() as u16;

    // Write End of Central Directory (22 bytes)
    out.extend_from_slice(&EOCD_SIG);
    out.extend_from_slice(&[0, 0, 0, 0]); // disk numbers
    out.extend_from_slice(&count.to_le_bytes());
    out.extend_from_slice(&count.to_le_bytes());
    out.extend_from_slice(&cd_size.to_le_bytes());
    out.extend_from_slice(&cd_offset.to_le_bytes());
    out.extend_from_slice(&[0, 0]); // comment len

    let status = if skipped_entries > 0 {
        RepairStatus::PartiallyRepaired
    } else {
        RepairStatus::Repaired
    };
    let total_seen = entries.len() + skipped_entries;
    let recovered_pct = if total_seen > 0 {
        Some(((entries.len() as f64) / (total_seen as f64) * 100.0).round() as f32)
    } else {
        None
    };
    let entry_word = if entries.len() == 1 { "entry" } else { "entries" };
    let skipped_word = if skipped_entries == 1 { "entry" } else { "entries" };
    let plain_summary = if skipped_entries > 0 {
        format!(
            "Recovered {} intact file {entry_word} and skipped {skipped_entries} truncated/corrupt {skipped_word} so the rebuilt archive opens cleanly.",
            entries.len()
        )
    } else {
        format!(
            "Recovered {} file {entry_word} and rebuilt the archive directory.",
            entries.len()
        )
    };

    RepairOutcome {
        report: RepairReport {
            detected_format: format,
            status,
            verification_status: VerificationStatus::ContainerOnly,
            plain_summary,
            original_size: bytes.len(),
            repaired_size: out.len(),
            issues_found: issues,
            actions_taken: actions,
            notes: if skipped_entries > 0 {
                vec!["One or more truncated trailing entries were excluded so strict archive readers do not reject the entire file with a CRC-32 error.".to_string()]
            } else {
                Vec::new()
            },
            recovered_percentage: recovered_pct,
        },
        data: out,
    }
}

/// Quote-aware structural check that rows share a consistent delimiter, or, for a
/// single-column file, that rows look like short values rather than prose sentences.
fn csv_has_consistent_structure(text: &str) -> bool {
    const DELIMS: [char; 4] = [',', ';', '\t', '|'];
    let mut records: Vec<([usize; 4], String)> = Vec::new();
    let mut counts = [0usize; 4];
    let mut current = String::new();
    let mut in_quotes = false;
    for ch in text.chars() {
        if ch == '"' {
            in_quotes = !in_quotes;
        }
        if !in_quotes {
            if ch == '\n' {
                if !current.trim().is_empty() {
                    records.push((counts, std::mem::take(&mut current)));
                }
                current.clear();
                counts = [0; 4];
                continue;
            }
            if let Some(i) = DELIMS.iter().position(|&d| d == ch) {
                counts[i] += 1;
            }
        }
        current.push(ch);
    }
    if !current.trim().is_empty() {
        records.push((counts, current));
    }
    if records.is_empty() {
        return false;
    }
    let n = records.len();
    for d in 0..DELIMS.len() {
        // Most frequent non-zero per-row delimiter count.
        let mut tally: Vec<(usize, usize)> = Vec::new();
        for (c, _) in &records {
            if c[d] == 0 {
                continue;
            }
            match tally.iter_mut().find(|(k, _)| *k == c[d]) {
                Some((_, v)) => *v += 1,
                None => tally.push((c[d], 1)),
            }
        }
        if let Some(&(_, freq)) = tally.iter().max_by_key(|(_, v)| *v) {
            if freq * 10 >= n * 6 {
                return true;
            }
        }
    }
    // Single-column data: needs several rows of short, non-sentence values.
    if n < 2 {
        return false;
    }
    let prose_rows = records
        .iter()
        .filter(|(_, row)| {
            let words = row.split_whitespace().count();
            let t = row.trim_end();
            words >= 8 || (words >= 4 && t.ends_with(['.', '!', '?']))
        })
        .count();
    let avg_len = records.iter().map(|(_, r)| r.chars().count()).sum::<usize>() / n;
    prose_rows * 5 <= n && avg_len <= 100
}

fn repair_csv(bytes: &[u8]) -> RepairOutcome {
    let mut issues = Vec::new();
    let mut actions = Vec::new();

    let (mut text, decoded_latin1) = match std::str::from_utf8(bytes) {
        Ok(s) => (s.to_string(), false),
        Err(_) => {
            issues.push("Invalid UTF-8 byte sequences found in CSV".to_string());
            let latin1: String = bytes.iter().map(|&b| b as char).collect();
            let latin1_ctrl = latin1
                .chars()
                .filter(|&c| c.is_control() && !matches!(c, '\t' | '\r' | '\n'))
                .count();
            let latin1_total = latin1.chars().count();
            if latin1_total > 0 && latin1_ctrl == 0 {
                actions.push("Decoded Latin-1 / ISO-8859-1 CSV text to UTF-8".to_string());
                (latin1, true)
            } else {
                actions.push("Sanitized invalid UTF-8 sequences".to_string());
                (String::from_utf8_lossy(bytes).into_owned(), false)
            }
        }
    };
    if text.contains('\0') {
        text = text.replace('\0', "");
        issues.push("NUL (0x00) bytes found in CSV".to_string());
        actions.push("Removed NUL bytes".to_string());
    }

    // Only attempt per-line quote closing when the file has an odd total quote count,
    // so valid RFC 4180 multi-line quoted fields remain untouched.
    let total_quotes = text.bytes().filter(|&b| b == b'"').count();
    let out_bytes = if total_quotes % 2 == 1 {
        let mut fixed_lines = Vec::new();
        let mut closed_quotes = 0usize;
        for raw_line in text.lines() {
            let quote_count = raw_line.bytes().filter(|&b| b == b'"').count();
            if quote_count % 2 == 1 {
                closed_quotes += 1;
                fixed_lines.push(format!("{raw_line}\""));
            } else {
                fixed_lines.push(raw_line.to_string());
            }
        }
        if closed_quotes > 0 {
            issues.push(format!("{closed_quotes} line(s) had unclosed quotes"));
            actions.push(format!("Auto-closed {closed_quotes} unclosed quote(s)"));
        }
        fixed_lines.join("\n").into_bytes()
    } else {
        text.into_bytes()
    };
    let mut notes = Vec::new();
    let has_bom = bytes.starts_with(&[0xEF, 0xBB, 0xBF]);
    if has_bom {
        notes.push("Detected a UTF-8 BOM (EF BB BF) at the start of the file; it was left intact to preserve byte compatibility.".to_string());
    }
    let has_crlf = out_bytes.windows(2).any(|w| w == b"\r\n");
    let has_bare_lf = out_bytes
        .iter()
        .enumerate()
        .any(|(i, &b)| b == b'\n' && (i == 0 || out_bytes[i - 1] != b'\r'));
    if has_crlf && has_bare_lf {
        notes.push("Detected mixed CRLF and LF line endings; line endings were left intact.".to_string());
    }

    let out_text = std::str::from_utf8(&out_bytes).unwrap_or("");
    let total_chars = out_text.chars().count();
    let replacement_chars = out_text.chars().filter(|&c| c == '\u{FFFD}').count();
    let ctrl_chars = out_text
        .chars()
        .filter(|&c| c.is_control() && !matches!(c, '\t' | '\r' | '\n'))
        .count();
    let printable_chars = out_text
        .chars()
        .filter(|&c| c != '\u{FFFD}' && (!c.is_control() || matches!(c, '\t' | '\r' | '\n')))
        .count();
    let has_alnum = out_text.chars().any(|c| c.is_alphanumeric());
    let has_delimiter = out_text.chars().any(|c| matches!(c, ',' | ';' | '\t'));
    let non_empty_lines = out_text.lines().filter(|l| !l.trim().is_empty()).count();
    let valid_encoding = if decoded_latin1 {
        ctrl_chars == 0 && non_empty_lines >= 2 && has_delimiter
    } else if total_chars < 64 {
        replacement_chars == 0 && ctrl_chars == 0
    } else {
        replacement_chars * 20 <= total_chars && ctrl_chars * 50 <= total_chars
    };
    let looks_like_csv = !out_bytes.is_empty()
        && total_chars >= 2
        && has_alnum
        && valid_encoding
        && printable_chars * 100 >= total_chars * 85
        && (has_delimiter || non_empty_lines >= 2);

    if looks_like_csv && starts_with_markup_page(out_text) {
        return unrecoverable_text(
            FileFormat::Csv,
            bytes,
            "This file is an HTML/XML page, not CSV.",
            "Content starts with HTML/XML/script markup (e.g. a download error page) instead of CSV rows".to_string(),
            "The download may have saved an error page instead of the real CSV file; re-download the original.".to_string(),
        );
    }
    let trimmed_csv = out_text.trim_start_matches('\u{FEFF}').trim_start();
    if looks_like_csv
        && (trimmed_csv.starts_with('{') || trimmed_csv.starts_with('['))
        && serde_json::from_str::<serde_json::Value>(trimmed_csv).is_ok()
    {
        return unrecoverable_text(
            FileFormat::Csv,
            bytes,
            "This file is JSON, not CSV.",
            "Content parses as a JSON document (e.g. an API error response) rather than CSV rows".to_string(),
            "Open it as a .json file instead, or re-download the original CSV.".to_string(),
        );
    }
    if looks_like_csv && !csv_has_consistent_structure(out_text) {
        return unrecoverable_text(
            FileFormat::Csv,
            bytes,
            "No consistent CSV columns were found; the file looks like plain text, not a spreadsheet.",
            "Rows do not share a consistent delimiter and read like prose rather than tabular values".to_string(),
            "CSV repair needs rows separated by a consistent delimiter (comma, semicolon, tab, or pipe).".to_string(),
        );
    }

    if !looks_like_csv {
        return RepairOutcome {
            report: RepairReport {
                detected_format: FileFormat::Csv,
                status: RepairStatus::Unrecoverable,
                verification_status: VerificationStatus::Unreadable,
                plain_summary: "No valid CSV text or tabular rows were found in this file.".to_string(),
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: vec!["File appears to be empty, all-zero, or binary data rather than CSV text".to_string()],
                actions_taken: Vec::new(),
                notes: vec!["CSV repair requires readable UTF-8 text rows; binary noise and all-zero files cannot be recovered.".to_string()],
                recovered_percentage: None,
            },
            data: bytes.to_vec(),
        };
    }

    let status = if issues.is_empty() {
        actions.push("Verified CSV UTF-8 encoding and quote balance".to_string());
        notes.push("CSV encoding and quote pairing are already valid.".to_string());
        RepairStatus::Healthy
    } else {
        RepairStatus::Repaired
    };

    let plain_summary = if status == RepairStatus::Healthy {
        "CSV text encoding and quote pairing are already valid.".to_string()
    } else if actions.is_empty() {
        "Cleaned CSV encoding or quote balance.".to_string()
    } else {
        format!("{}.", actions.join("; "))
    };

    RepairOutcome {
        report: RepairReport {
            detected_format: FileFormat::Csv,
            status,
            verification_status: VerificationStatus::ContainerOnly,
            plain_summary,
            original_size: bytes.len(),
            repaired_size: out_bytes.len(),
            issues_found: issues,
            actions_taken: actions,
            notes,
            recovered_percentage: Some(100.0),
        },
        data: out_bytes,
    }
}

fn is_pdf_delim_or_ws(b: u8) -> bool {
    matches!(b, b' ' | b'\t' | b'\r' | b'\n' | b'\0' | 0x0C)
}

/// Finds the last occurrence of `keyword` on a real PDF token boundary (so `stream`
/// does not falsely match inside `endstream`, and `xref` does not match `startxref`).
fn find_last_pdf_keyword(bytes: &[u8], keyword: &[u8]) -> Option<usize> {
    let klen = keyword.len();
    if bytes.len() < klen {
        return None;
    }
    let mut pos = bytes.len() - klen;
    loop {
        if &bytes[pos..pos + klen] == keyword {
            let valid_before = pos == 0 || is_pdf_delim_or_ws(bytes[pos - 1]);
            let valid_after = pos + klen == bytes.len() || is_pdf_delim_or_ws(bytes[pos + klen]);
            if valid_before && valid_after {
                return Some(pos);
            }
        }
        if pos == 0 {
            break;
        }
        pos -= 1;
    }
    None
}

fn starts_with_pdf_obj_header(bytes: &[u8]) -> bool {
    let mut i = 0usize;
    while i < bytes.len() && bytes[i].is_ascii_digit() {
        i += 1;
    }
    if i == 0 || bytes.get(i) != Some(&b' ') {
        return false;
    }
    i += 1;
    let gen_start = i;
    while i < bytes.len() && bytes[i].is_ascii_digit() {
        i += 1;
    }
    i > gen_start && bytes[i..].starts_with(b" obj")
}

/// Checks whether the PDF tail has a complete `startxref <offset>` + `%%EOF` pointing
/// to a valid `xref` table (with `trailer` and valid in-use object offsets) or an `/XRef` stream object.
fn pdf_has_valid_tail(bytes: &[u8]) -> bool {
    let tail_start = bytes.len().saturating_sub(1024);
    let tail = &bytes[tail_start..];
    let Some(eof_rel) = tail.windows(5).rposition(|w| w == b"%%EOF") else {
        return false;
    };
    // Reject truncated incremental updates with non-whitespace bytes after %%EOF.
    if tail[eof_rel + 5..].iter().any(|b| !is_pdf_delim_or_ws(*b)) {
        return false;
    }
    let Some(sxref_rel) = tail[..eof_rel].windows(9).rposition(|w| w == b"startxref") else {
        return false;
    };
    let after = &tail[sxref_rel + 9..eof_rel];
    let mut idx = 0usize;
    while idx < after.len() && is_pdf_delim_or_ws(after[idx]) {
        idx += 1;
    }
    let num_start = idx;
    while idx < after.len() && after[idx].is_ascii_digit() {
        idx += 1;
    }
    if idx == num_start {
        return false;
    }
    let Ok(offset_str) = std::str::from_utf8(&after[num_start..idx]) else {
        return false;
    };
    let Ok(xref_off) = offset_str.parse::<usize>() else {
        return false;
    };
    if xref_off >= bytes.len() {
        return false;
    }
    let abs_sxref = tail_start + sxref_rel;
    if xref_off >= abs_sxref {
        return false;
    }
    if bytes[xref_off..].starts_with(b"xref") {
        let between = &bytes[xref_off..abs_sxref];
        let Some(trailer_rel) = between.windows(7).position(|w| w == b"trailer") else {
            return false;
        };
        let table_text = match std::str::from_utf8(&between[..trailer_rel]) {
            Ok(s) => s,
            Err(_) => return false,
        };
        for line in table_text.lines().skip(1) {
            let trimmed = line.trim();
            if trimmed.is_empty() {
                continue;
            }
            let parts: Vec<&str> = trimmed.split_whitespace().collect();
            if parts.len() == 3 && parts[2] == "n" {
                let Ok(entry_off) = parts[0].parse::<usize>() else {
                    return false;
                };
                if entry_off >= bytes.len() || !starts_with_pdf_obj_header(&bytes[entry_off..]) {
                    return false;
                }
            }
        }
        return true;
    }
    // PDF 1.5+ cross-reference stream object
    let scan_end = (xref_off + 512).min(bytes.len());
    bytes[xref_off..scan_end].windows(5).any(|w| w == b"/XRef")
}

/// Extracts an existing `/Info N G R` reference from a trailer dictionary if present.
fn extract_trailer_info_ref(bytes: &[u8]) -> Option<String> {
    let trailer_pos = find_last_pdf_keyword(bytes, b"trailer")?;
    let slice = &bytes[trailer_pos..];
    let info_rel = slice.windows(5).position(|w| w == b"/Info")?;
    let rest = &slice[info_rel + 5..];
    let mut i = 0usize;
    while i < rest.len() && is_pdf_delim_or_ws(rest[i]) {
        i += 1;
    }
    let num_start = i;
    while i < rest.len() && rest[i].is_ascii_digit() {
        i += 1;
    }
    if i == num_start {
        return None;
    }
    let num = std::str::from_utf8(&rest[num_start..i]).ok()?;
    while i < rest.len() && is_pdf_delim_or_ws(rest[i]) {
        i += 1;
    }
    let gen_start = i;
    while i < rest.len() && rest[i].is_ascii_digit() {
        i += 1;
    }
    if i == gen_start {
        return None;
    }
    let gen = std::str::from_utf8(&rest[gen_start..i]).ok()?;
    while i < rest.len() && is_pdf_delim_or_ws(rest[i]) {
        i += 1;
    }
    if i < rest.len() && rest[i] == b'R' {
        Some(format!("{num} {gen} R"))
    } else {
        None
    }
}

/// Returns true if `obj_body` contains `/Type /Catalog` (allowing flexible PDF whitespace).
fn is_pdf_catalog_object(obj_body: &[u8]) -> bool {
    let mut j = 0usize;
    while j + 5 <= obj_body.len() {
        if &obj_body[j..j + 5] == b"/Type" {
            let mut k = j + 5;
            while k < obj_body.len() && is_pdf_delim_or_ws(obj_body[k]) {
                k += 1;
            }
            if obj_body[k..].starts_with(b"/Catalog")
                && obj_body
                    .get(k + 8)
                    .map(|b| !b.is_ascii_alphanumeric())
                    .unwrap_or(true)
            {
                return true;
            }
        }
        j += 1;
    }
    false
}

fn parse_pdf_objects(bytes: &[u8]) -> (Vec<(usize, u16, usize)>, Option<usize>) {
    let mut objs = Vec::new();
    let mut root_obj = None;
    let mut i = 0usize;

    while i < bytes.len() {
        let is_boundary = i == 0 || bytes[i - 1] == b'\n' || bytes[i - 1] == b'\r';
        if is_boundary && bytes[i].is_ascii_digit() {
            let start = i;
            while i < bytes.len() && bytes[i].is_ascii_digit() {
                i += 1;
            }
            if i < bytes.len() && bytes[i] == b' ' {
                let obj_num = std::str::from_utf8(&bytes[start..i])
                    .ok()
                    .and_then(|s| s.parse::<usize>().ok());
                i += 1;
                let gen_start = i;
                while i < bytes.len() && bytes[i].is_ascii_digit() {
                    i += 1;
                }
                let gen_num = std::str::from_utf8(&bytes[gen_start..i])
                    .ok()
                    .and_then(|s| s.parse::<u16>().ok());
                if let (Some(num), Some(gen)) = (obj_num, gen_num) {
                    if bytes[i..].starts_with(b" obj") {
                        objs.push((num, gen, start));
                        let body_start = i + 4;
                        let limit = (body_start + 4096).min(bytes.len());
                        let search = &bytes[body_start..limit];
                        let endobj_rel = search
                            .windows(6)
                            .position(|w| w == b"endobj");
                        let stream_rel = search
                            .windows(6)
                            .position(|w| w == b"stream");
                        let body_len = match (endobj_rel, stream_rel) {
                            (Some(e), Some(s)) => e.min(s),
                            (Some(e), None) => e,
                            (None, Some(s)) => s,
                            (None, None) => search.len(),
                        };
                        if root_obj.is_none()
                            && is_pdf_catalog_object(&search[..body_len])
                        {
                            root_obj = Some(num);
                        }
                    }
                }
            }
        }
        i += 1;
    }

    (objs, root_obj)
}

/// True when `key` (a PDF name token like `b"/Encrypt"` or `b"/XRef"`) appears outside
/// `%` comments, balanced `(...)` literal strings, and `stream...endstream` bodies.
fn pdf_has_name_token(bytes: &[u8], key: &[u8]) -> bool {
    let mut i = 0usize;
    let mut paren_depth = 0usize;
    while i < bytes.len() {
        let b = bytes[i];
        if paren_depth > 0 {
            if b == b'\\' {
                i = i.saturating_add(2);
                continue;
            }
            if b == b'(' {
                paren_depth += 1;
            } else if b == b')' {
                paren_depth -= 1;
            }
            i += 1;
            continue;
        }
        if b == b'%' {
            while i < bytes.len() && bytes[i] != b'\n' && bytes[i] != b'\r' {
                i += 1;
            }
            continue;
        }
        if b == b'(' {
            paren_depth = 1;
            i += 1;
            continue;
        }
        if bytes[i..].starts_with(b"stream")
            && (i == 0 || is_pdf_delim_or_ws(bytes[i - 1]))
            && matches!(bytes.get(i + 6), Some(b'\r' | b'\n'))
        {
            let body_start = if bytes.get(i + 6) == Some(&b'\r') && bytes.get(i + 7) == Some(&b'\n')
            {
                i + 8
            } else {
                i + 7
            };
            if let Some(rel) = bytes[body_start..]
                .windows(9)
                .position(|w| w == b"endstream")
            {
                i = body_start + rel + 9;
                continue;
            }
            return false;
        }
        if bytes[i..].starts_with(key) {
            let next = bytes.get(i + key.len()).copied();
            if !matches!(next, Some(c) if c.is_ascii_alphanumeric()) {
                return true;
            }
            i += key.len();
            continue;
        }
        i += 1;
    }
    false
}

/// True when the PDF declares an `/Encrypt` dictionary (password-protected / DRM'd PDF).
/// `/EncryptMetadata` and occurrences inside strings/comments/streams are not matched.
fn pdf_has_encrypt(bytes: &[u8]) -> bool {
    pdf_has_name_token(bytes, b"/Encrypt")
}

/// Parses an unsigned integer token following `key` (skipping PDF whitespace) inside `body`.
fn pdf_int_after(body: &[u8], key: &[u8]) -> Option<i64> {
    let mut search = 0usize;
    while let Some(rel) = body[search..].windows(key.len()).position(|w| w == key) {
        let mut i = search + rel + key.len();
        if matches!(body.get(i), Some(b) if b.is_ascii_alphanumeric()) {
            search = i;
            continue;
        }
        while i < body.len() && is_pdf_delim_or_ws(body[i]) {
            i += 1;
        }
        let start = i;
        if body.get(i) == Some(&b'-') {
            i += 1;
        }
        while i < body.len() && body[i].is_ascii_digit() {
            i += 1;
        }
        return std::str::from_utf8(&body[start..i]).ok()?.parse().ok();
    }
    None
}

/// Returns the dictionary body (up to `endobj`/`stream`) of the last definition of object `num`.
fn pdf_object_body<'a>(bytes: &'a [u8], objs: &[(usize, u16, usize)], num: usize) -> Option<&'a [u8]> {
    let (_, _, off) = objs.iter().rev().find(|(n, _, _)| *n == num)?;
    let rest = &bytes[*off..];
    let end = rest
        .windows(6)
        .position(|w| w == b"endobj" || w == b"stream")
        .unwrap_or(rest.len().min(4096));
    Some(&rest[..end])
}

enum PdfStructure {
    /// Catalog, page tree with `/Count > 0`, and classic xref offsets all verified.
    Verified,
    /// Uses compressed object/xref streams, so objects cannot be checked without inflating.
    Inconclusive,
    /// Classic PDF that fails a strict structural check (reason given).
    Failed(String),
}

fn pdf_structure_check(bytes: &[u8]) -> PdfStructure {
    let (objs, root) = parse_pdf_objects(bytes);
    let compressed = bytes.windows(7).any(|w| w == b"/ObjStm") || bytes.windows(5).any(|w| w == b"/XRef");
    let fail = |reason: &str| {
        if compressed {
            PdfStructure::Inconclusive
        } else {
            PdfStructure::Failed(reason.to_string())
        }
    };
    let Some(root) = root else {
        return fail("No `/Type /Catalog` root object found");
    };
    let Some(catalog) = pdf_object_body(bytes, &objs, root) else {
        return fail("Catalog object body could not be read");
    };
    let Some(pages_num) = pdf_int_after(catalog, b"/Pages") else {
        return fail("Catalog has no `/Pages` page-tree reference");
    };
    let Some(pages) = usize::try_from(pages_num).ok().and_then(|n| pdf_object_body(bytes, &objs, n)) else {
        return fail("Referenced `/Pages` object is missing");
    };
    match pdf_int_after(pages, b"/Count") {
        Some(c) if c > 0 => {}
        Some(_) => return fail("Page tree `/Count` is 0 (document has no pages)"),
        None => return fail("Page tree has no `/Count` entry"),
    }
    if compressed {
        // Offsets inside cross-reference streams are not validated here.
        return PdfStructure::Inconclusive;
    }
    if !pdf_has_valid_tail(bytes) {
        return PdfStructure::Failed("Cross-reference offsets do not point to `N G obj` headers".to_string());
    }
    PdfStructure::Verified
}

fn repair_pdf(bytes: &[u8]) -> RepairOutcome {
    let mut issues = Vec::new();
    let mut actions = Vec::new();
    let mut notes = Vec::new();

    let pdf_start_opt = bytes.windows(5).position(|w| w == b"%PDF-");
    let mut header_restored = false;
    let (pdf_start, mut out) = if let Some(pdf_start) = pdf_start_opt {
        let buf = if pdf_start > 0 {
            issues.push(format!(
                "Found {pdf_start} leading garbage byte(s) before `%PDF-` header"
            ));
            actions.push("Trimmed leading garbage bytes before `%PDF-` header".to_string());
            bytes[pdf_start..].to_vec()
        } else {
            bytes.to_vec()
        };
        (pdf_start, buf)
    } else {
        // Zeroed/corrupted header: check if intact `N M obj` indirect objects still exist.
        let (objs, _) = parse_pdf_objects(bytes);
        if objs.is_empty() {
            return RepairOutcome {
                report: RepairReport {
                    detected_format: FileFormat::Pdf,
                    status: RepairStatus::Unrecoverable,
                    verification_status: VerificationStatus::Unreadable,
                    plain_summary: "No PDF header or indirect objects were found in this file.".to_string(),
                    original_size: bytes.len(),
                    repaired_size: bytes.len(),
                    issues_found: vec!["Missing `%PDF-` header signature and no intact objects".to_string()],
                    actions_taken: Vec::new(),
                    notes: vec!["No `%PDF-` header or intact `N M obj` objects were found, so the file cannot be recovered as a PDF.".to_string()],
                    recovered_percentage: None,
                },
                data: bytes.to_vec(),
            };
        }
        header_restored = true;
        issues.push("Zeroed or corrupted `%PDF-` header signature".to_string());
        let mut buf = bytes.to_vec();
        if buf.len() >= 9 && buf[0..9].iter().all(|&b| b == 0 || b < 0x20) {
            buf[0..9].copy_from_slice(b"%PDF-1.7\n");
            actions.push("Restored `%PDF-1.7` header in place over zeroed leading bytes".to_string());
        } else {
            let mut prefixed = Vec::with_capacity(9 + buf.len());
            prefixed.extend_from_slice(b"%PDF-1.7\n");
            prefixed.extend_from_slice(&buf);
            buf = prefixed;
            actions.push("Prepended `%PDF-1.7` header before surviving PDF objects".to_string());
        }
        (0, buf)
    };

    // Reject header-only tiny stubs with zero intact `N M obj` objects and no `/XRef` stream.
    let has_xref_stream = pdf_has_name_token(&out, b"/XRef");
    let (initial_objs, _) = parse_pdf_objects(&out);
    if initial_objs.is_empty() && !has_xref_stream {
        return RepairOutcome {
            report: RepairReport {
                detected_format: FileFormat::Pdf,
                status: RepairStatus::Unrecoverable,
                verification_status: VerificationStatus::Unreadable,
                plain_summary: "PDF contains only a header stub with no indirect objects.".to_string(),
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: vec!["No intact PDF `N M obj` indirect objects found".to_string()],
                actions_taken: Vec::new(),
                notes: vec!["A recoverable PDF must contain at least one intact indirect object (`N M obj`).".to_string()],
                recovered_percentage: None,
            },
            data: bytes.to_vec(),
        };
    }

    if pdf_has_encrypt(&out) {
        return unrecoverable_text(
            FileFormat::Pdf,
            bytes,
            "This PDF is password-protected (encrypted); it was not modified.",
            "PDF declares an `/Encrypt` dictionary (password-protected / encrypted content)".to_string(),
            "This PDF is password-protected. Encrypted object streams cannot be verified or rebuilt without the password; open it with the password and re-save an unencrypted copy, then try again.".to_string(),
        );
    }

    // Trim truncated incremental update bytes trailing after the last valid `%%EOF`.
    if let Some(last_eof) = out.windows(5).rposition(|w| w == b"%%EOF") {
        let mut eof_end = last_eof + 5;
        if out.get(eof_end) == Some(&b'\r') {
            eof_end += 1;
        }
        if out.get(eof_end) == Some(&b'\n') {
            eof_end += 1;
        }
        if eof_end < out.len() && out[eof_end..].iter().any(|b| !is_pdf_delim_or_ws(*b)) {
            let dropped = out.len() - eof_end;
            out.truncate(eof_end);
            issues.push(format!(
                "Truncated incremental update ({dropped} incomplete byte(s) after last `%%EOF`)"
            ));
            actions.push(format!(
                "Trimmed {dropped} incomplete trailing byte(s) after last valid `%%EOF`"
            ));
        }
    }

    // Only close an unclosed `stream` block if a real `stream` keyword (preceded by `>>`,
    // followed by EOL, and not on a `%` comment line) appears after `endstream` and `endobj`.
    let last_stream = find_last_pdf_keyword(&out, b"stream").filter(|&s_pos| {
        let line_start = out[..s_pos]
            .iter()
            .rposition(|&b| b == b'\n' || b == b'\r')
            .map_or(0, |p| p + 1);
        let in_comment = out[line_start..s_pos].contains(&b'%');
        let eol_after = matches!(out.get(s_pos + 6), Some(b'\r' | b'\n'));
        let mut back = s_pos;
        while back > 0 && is_pdf_delim_or_ws(out[back - 1]) {
            back -= 1;
        }
        let after_dict = back >= 2 && &out[back - 2..back] == b">>";
        !in_comment && eol_after && after_dict
    });
    let last_endstream = find_last_pdf_keyword(&out, b"endstream");
    let last_endobj = find_last_pdf_keyword(&out, b"endobj");
    if let Some(s_pos) = last_stream {
        let after_endstream = last_endstream.map(|e| e < s_pos).unwrap_or(true);
        let after_endobj = last_endobj.map(|e| e < s_pos).unwrap_or(true);
        if after_endstream && after_endobj {
            if !out.ends_with(b"\n") {
                out.push(b'\n');
            }
            out.extend_from_slice(b"endstream\nendobj\n");
            issues.push("Truncated PDF `stream` block missing `endstream`".to_string());
            actions.push("Closed truncated PDF `stream` block".to_string());
        }
    }

    let has_obj_stm = pdf_has_name_token(&out, b"/ObjStm");
    let valid_tail = pdf_has_valid_tail(&out);
    let mut rebuilt_xref = false;

    if has_xref_stream || has_obj_stm {
        notes.push("PDF 1.5+ compressed cross-reference (`/XRef`) or object streams (`/ObjStm`) detected; intact stream objects were preserved.".to_string());
    }

    if !valid_tail || pdf_start > 0 || header_restored {
        let saved_info_ref = extract_trailer_info_ref(&out);
        let had_any_xref_keyword = find_last_pdf_keyword(&out, b"xref").is_some()
            || find_last_pdf_keyword(&out, b"trailer").is_some()
            || find_last_pdf_keyword(&out, b"startxref").is_some();

        if !has_xref_stream {
            // Strip any incomplete or shifted trailing xref/trailer/startxref fragment
            // after the last complete `endobj`.
            if let Some(eo_pos) = find_last_pdf_keyword(&out, b"endobj") {
                let mut trim_end = eo_pos + 6;
                if out.get(trim_end) == Some(&b'\r') {
                    trim_end += 1;
                }
                if out.get(trim_end) == Some(&b'\n') {
                    trim_end += 1;
                }
                if trim_end < out.len() {
                    let trailing = &out[trim_end..];
                    let has_trailer_frag = !trailing.iter().all(|b| is_pdf_delim_or_ws(*b));
                    if has_trailer_frag {
                        out.truncate(trim_end);
                        if had_any_xref_keyword {
                            issues.push("Truncated or shifted PDF `xref`/`trailer`/`startxref` tail".to_string());
                            actions.push("Trimmed incomplete trailing `xref`/`startxref` fragment".to_string());
                        }
                    }
                }
            }

            if pdf_start > 0 {
                issues.push("PDF `xref` byte offsets were shifted by leading garbage".to_string());
            } else if !had_any_xref_keyword {
                issues.push("Missing PDF cross-reference (`xref`) table".to_string());
            }

            let (objs, root_obj) = parse_pdf_objects(&out);
            if !objs.is_empty() {
                if let Some(root) = root_obj {
                    let mut obj_map = std::collections::BTreeMap::<usize, (usize, u16)>::new();
                    for (num, gen, off) in &objs {
                        if *num > 0 {
                            obj_map.insert(*num, (*off, *gen));
                        }
                    }
                    let max_obj = obj_map.keys().next_back().copied().unwrap_or(0);
                    let Some(xref_size) = max_obj.checked_add(1) else {
                        notes.push("The PDF contains an object number that overflows xref `/Size`.".to_string());
                        return RepairOutcome {
                            report: RepairReport {
                                detected_format: FileFormat::Pdf,
                                status: RepairStatus::Unrecoverable,
                                verification_status: VerificationStatus::Unreadable,
                                plain_summary: "PDF object numbering is corrupted and cannot be safely indexed.".to_string(),
                                original_size: bytes.len(),
                                repaired_size: bytes.len(),
                                issues_found: vec!["PDF indirect object number overflows xref table size".to_string()],
                                actions_taken: Vec::new(),
                                notes,
                                recovered_percentage: None,
                            },
                            data: bytes.to_vec(),
                        };
                    };
                    if !out.ends_with(b"\n") {
                        out.push(b'\n');
                    }
                    let xref_offset = out.len();
                    // Build sparse xref subsections so huge gaps (e.g. `1000000 0 obj`) never allocate gigabytes.
                    let mut xref_text = String::from("xref\n");
                    let mut run_start = 0usize;
                    let mut run_entries = vec!["0000000000 65535 f \n".to_string()];
                    let mut prev_num = 0usize;
                    for (&num, &(off, gen)) in &obj_map {
                        if num == prev_num + 1 {
                            run_entries.push(format!("{off:010} {gen:05} n \n"));
                        } else {
                            xref_text.push_str(&format!("{run_start} {}\n", run_entries.len()));
                            for line in run_entries.drain(..) {
                                xref_text.push_str(&line);
                            }
                            run_start = num;
                            run_entries.push(format!("{off:010} {gen:05} n \n"));
                        }
                        prev_num = num;
                    }
                    xref_text.push_str(&format!("{run_start} {}\n", run_entries.len()));
                    for line in run_entries {
                        xref_text.push_str(&line);
                    }
                    let info_entry = saved_info_ref
                        .as_deref()
                        .map(|r| format!(" /Info {r}"))
                        .unwrap_or_default();
                    xref_text.push_str(&format!(
                        "trailer\n<< /Size {xref_size} /Root {root} 0 R{info_entry} >>\nstartxref\n{xref_offset}\n%%EOF\n"
                    ));
                    out.extend_from_slice(xref_text.as_bytes());
                    rebuilt_xref = true;
                    actions.push(format!(
                        "Rebuilt PDF `xref` index for {} object(s) with `/Root {root} 0 R`",
                        objs.len()
                    ));
                } else {
                    notes.push("The PDF is missing its `xref` index and `/Catalog` root object could not be located automatically.".to_string());
                }
            } else {
                notes.push("The PDF is missing its `xref` index and no indirect PDF objects were found.".to_string());
            }
        }
    }

    let tail_start = out.len().saturating_sub(1024);
    let has_eof = out[tail_start..].windows(5).any(|w| w == b"%%EOF");
    if !has_eof {
        if !out.ends_with(b"\n") {
            out.push(b'\n');
        }
        out.extend_from_slice(b"%%EOF\n");
        issues.push("Missing `%%EOF` trailer marker".to_string());
        actions.push("Appended `%%EOF` trailer marker".to_string());
    }

    let has_xref_after = valid_tail || has_xref_stream || rebuilt_xref;
    let status = if issues.is_empty() {
        actions.push("Verified `%PDF-` header, `xref` table, and `%%EOF` trailer".to_string());
        notes.push("PDF container markers are intact. If pages are blank or unreadable, internal object streams may be damaged.".to_string());
        RepairStatus::Healthy
    } else if has_xref_after {
        RepairStatus::Repaired
    } else {
        RepairStatus::PartiallyRepaired
    };

    let mut status = status;
    let mut verification_status = VerificationStatus::ContainerOnly;
    match pdf_structure_check(&out) {
        PdfStructure::Verified => {
            if matches!(status, RepairStatus::Healthy | RepairStatus::Repaired) {
                verification_status = VerificationStatus::VerifiedDecodable;
                actions.push("Verified `/Catalog`, `/Pages` with `/Count > 0`, and xref offsets point to real `N G obj` headers".to_string());
            }
        }
        PdfStructure::Inconclusive => {
            notes.push("Object structure is stored in compressed streams, so the page tree was not independently verified.".to_string());
        }
        PdfStructure::Failed(reason) => {
            issues.push(format!("Strict PDF structure check failed: {reason}"));
            notes.push("The rebuilt file has valid PDF markers, but its document structure (catalog/page tree/xref) is incomplete, so viewers may show no pages.".to_string());
            if status == RepairStatus::Repaired {
                status = RepairStatus::PartiallyRepaired;
            }
        }
    }

    let (plain_summary, recovered_percentage) = match status {
        RepairStatus::Healthy => (
            "PDF header, index table, and end marker are already valid.".to_string(),
            Some(100.0),
        ),
        RepairStatus::Repaired => (
            if rebuilt_xref {
                "Rebuilt the PDF cross-reference index and restored the trailer.".to_string()
            } else {
                "Trimmed leading garbage or restored the PDF end marker.".to_string()
            },
            Some(100.0),
        ),
        _ => (
            "Restored PDF markers, but the cross-reference index table could not be rebuilt.".to_string(),
            None,
        ),
    };

    RepairOutcome {
        report: RepairReport {
            detected_format: FileFormat::Pdf,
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

/// True when text (after BOM/whitespace) opens like an HTML/XML document or script tag.
fn starts_with_markup_page(text: &str) -> bool {
    let head: String = text
        .trim_start_matches('\u{FEFF}')
        .trim_start()
        .chars()
        .take(16)
        .collect::<String>()
        .to_ascii_lowercase();
    ["<!doctype", "<html", "<?xml", "<xml", "<script", "<head", "<body"]
        .iter()
        .any(|p| head.starts_with(p))
}

fn repair_json(bytes: &[u8]) -> RepairOutcome {
    let mut issues = Vec::new();
    let mut actions = Vec::new();
    let mut notes = Vec::new();

    let decoded = String::from_utf8_lossy(bytes);
    if starts_with_markup_page(&decoded) {
        return unrecoverable_text(
            FileFormat::Json,
            bytes,
            "This file is an HTML/XML page, not JSON.",
            "Content starts with HTML/XML markup (e.g. a download error page) instead of JSON".to_string(),
            "The download may have saved an error page instead of the real JSON file; re-download the original.".to_string(),
        );
    }
    if matches!(decoded, std::borrow::Cow::Owned(_)) {
        issues.push("Invalid UTF-8 byte sequences found in JSON".to_string());
        actions.push("Sanitized invalid UTF-8 sequences".to_string());
    }
    let mut text = decoded.into_owned();
    if text.contains('\0') {
        text = text.replace('\0', "");
        issues.push("NUL (0x00) bytes found in JSON".to_string());
        actions.push("Removed NUL bytes".to_string());
    }
    if text.starts_with('\u{FEFF}') {
        text = text.trim_start_matches('\u{FEFF}').to_string();
        issues.push("UTF-8 BOM prefix found in JSON".to_string());
        actions.push("Stripped UTF-8 BOM prefix".to_string());
    }

    // Strip trailing commas before `}` or `]` outside strings, and track open braces/brackets
    let chars: Vec<char> = text.chars().collect();
    let mut out = String::with_capacity(text.len() + 16);
    let mut stack: Vec<char> = Vec::new();
    let mut in_string = false;
    let mut escaped = false;
    let mut removed_trailing_commas = 0usize;

    let mut i = 0usize;
    while i < chars.len() {
        let ch = chars[i];
        if in_string {
            out.push(ch);
            if escaped {
                escaped = false;
            } else if ch == '\\' {
                escaped = true;
            } else if ch == '"' {
                in_string = false;
            }
            i += 1;
            continue;
        }

        if ch == '"' {
            in_string = true;
            out.push(ch);
            i += 1;
            continue;
        }

        if ch == ',' {
            let mut j = i + 1;
            while j < chars.len() && chars[j].is_whitespace() {
                j += 1;
            }
            if (j == chars.len() && !stack.is_empty())
                || (j < chars.len() && (chars[j] == '}' || chars[j] == ']'))
            {
                removed_trailing_commas += 1;
                i += 1;
                continue;
            }
        }

        if ch == '{' {
            stack.push('}');
        } else if ch == '[' {
            stack.push(']');
        } else if (ch == '}' || ch == ']')
            && stack.last() == Some(&ch) {
                stack.pop();
            }
        out.push(ch);
        i += 1;
    }

    if removed_trailing_commas > 0 {
        issues.push(format!(
            "Found {removed_trailing_commas} trailing comma(s) in JSON"
        ));
        actions.push(format!(
            "Removed {removed_trailing_commas} invalid trailing comma(s)"
        ));
    }

    if in_string {
        out.push('"');
        issues.push("Unclosed JSON string literal at EOF".to_string());
        actions.push("Closed unclosed JSON string literal".to_string());
    }

    if !stack.is_empty() {
        let count = stack.len();
        while let Some(closing) = stack.pop() {
            out.push(closing);
        }
        issues.push(format!("{count} unclosed JSON object/array delimiter(s)"));
        actions.push(format!("Closed {count} unclosed JSON delimiter(s)"));
    }

    let out_bytes = out.into_bytes();
    let out_text = std::str::from_utf8(&out_bytes).unwrap_or("");
    let total_chars = out_text.chars().count();
    let replacement_chars = out_text.chars().filter(|&c| c == '\u{FFFD}').count();
    let ctrl_chars = out_text
        .chars()
        .filter(|&c| (c as u32) < 0x20 && !matches!(c, '\t' | '\r' | '\n'))
        .count();
    let trimmed = out_text.trim_start();
    let valid_json_start = matches!(
        trimmed.chars().next(),
        Some('{' | '[' | '"' | '-' | '0'..='9')
    ) || trimmed.starts_with("true")
        || trimmed.starts_with("false")
        || trimmed.starts_with("null");
    let looks_like_json = !out_bytes.is_empty()
        && total_chars >= 2
        && valid_json_start
        && (total_chars >= 16 || replacement_chars == 0)
        && replacement_chars * 20 <= total_chars
        && ctrl_chars * 20 <= total_chars
        && serde_json::from_str::<serde_json::Value>(out_text).is_ok();

    if !looks_like_json {
        return RepairOutcome {
            report: RepairReport {
                detected_format: FileFormat::Json,
                status: RepairStatus::Unrecoverable,
                verification_status: VerificationStatus::Unreadable,
                plain_summary: "No valid or repairable JSON structure was found in this file.".to_string(),
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: vec!["Output did not parse as valid JSON after structural repair".to_string()],
                actions_taken: Vec::new(),
                notes: vec!["JSON repair fixes UTF-8/NUL bytes, BOMs, trailing commas, and unclosed strings/brackets, but cannot turn arbitrary or malformed text into valid JSON.".to_string()],
                recovered_percentage: None,
            },
            data: bytes.to_vec(),
        };
    }

    let status = if issues.is_empty() {
        actions.push("Verified JSON UTF-8 encoding, commas, and brace balance".to_string());
        notes.push("JSON syntax structure is already valid.".to_string());
        RepairStatus::Healthy
    } else {
        RepairStatus::Repaired
    };

    RepairOutcome {
        report: RepairReport {
            detected_format: FileFormat::Json,
            status,
            // `looks_like_json` above already required serde_json to parse the output.
            verification_status: VerificationStatus::VerifiedDecodable,
            plain_summary: if status == RepairStatus::Healthy {
                "JSON structure and encoding are already valid.".to_string()
            } else {
                "Cleaned JSON formatting, removed trailing commas, or closed truncated brackets.".to_string()
            },
            original_size: bytes.len(),
            repaired_size: out_bytes.len(),
            issues_found: issues,
            actions_taken: actions,
            notes,
            recovered_percentage: Some(100.0),
        },
        data: out_bytes,
    }
}

/// Returns the name of the first element in a markup document, skipping BOM, whitespace,
/// processing instructions, comments, and DOCTYPE declarations.
fn markup_root_element_name(text: &str) -> Option<&str> {
    let mut rest = text.trim_start_matches('\u{FEFF}').trim_start();
    loop {
        if rest.starts_with("<?") {
            rest = rest[rest.find("?>")? + 2..].trim_start();
        } else if rest.starts_with("<!--") {
            rest = rest[rest.find("-->")? + 3..].trim_start();
        } else if rest.starts_with("<!") {
            rest = rest[rest.find('>')? + 1..].trim_start();
        } else {
            let after = rest.strip_prefix('<')?;
            let end = after
                .find(|c: char| c.is_whitespace() || c == '>' || c == '/')
                .unwrap_or(after.len());
            let name = &after[..end];
            return if name.is_empty() { None } else { Some(name) };
        }
    }
}

/// True when the text is an (X)HTML page rather than generic XML: an HTML5 doctype, or an
/// `<html>`/`<head>`/`<body>` root that does not declare the XHTML namespace.
fn looks_like_html_page(text: &str) -> bool {
    let head: String = text
        .trim_start_matches('\u{FEFF}')
        .trim_start()
        .chars()
        .take(512)
        .collect::<String>()
        .to_ascii_lowercase();
    let xhtml_ns = head.contains("http://www.w3.org/1999/xhtml");
    if head.starts_with("<!doctype html") && !xhtml_ns {
        return true;
    }
    match markup_root_element_name(text) {
        Some(root) => {
            let local = root.rsplit(':').next().unwrap_or(root).to_ascii_lowercase();
            matches!(local.as_str(), "html" | "head" | "body") && !xhtml_ns
        }
        None => false,
    }
}

/// Builds an `Unrecoverable` report for text-based formats.
fn unrecoverable_text(
    format: FileFormat,
    bytes: &[u8],
    summary: &str,
    issue: String,
    note: String,
) -> RepairOutcome {
    RepairOutcome {
        report: RepairReport {
            detected_format: format,
            status: RepairStatus::Unrecoverable,
            verification_status: VerificationStatus::Unreadable,
            plain_summary: summary.to_string(),
            original_size: bytes.len(),
            repaired_size: bytes.len(),
            issues_found: vec![issue],
            actions_taken: Vec::new(),
            notes: vec![note],
            recovered_percentage: None,
        },
        data: bytes.to_vec(),
    }
}

fn repair_markup(format: FileFormat, bytes: &[u8]) -> RepairOutcome {
    let label = if format == FileFormat::Svg { "SVG" } else { "XML" };
    let mut issues = Vec::new();
    let mut actions = Vec::new();
    let mut notes = Vec::new();

    let decoded = String::from_utf8_lossy(bytes);
    if matches!(decoded, std::borrow::Cow::Owned(_)) {
        issues.push(format!("Invalid UTF-8 byte sequences found in {label}"));
        actions.push("Sanitized invalid UTF-8 sequences".to_string());
    }

    let mut cleaned = String::with_capacity(decoded.len());
    let mut stripped_ctrl = 0usize;
    for ch in decoded.chars() {
        let code = ch as u32;
        if (code <= 0x08) || code == 0x0B || code == 0x0C || (0x0E..=0x1F).contains(&code) {
            stripped_ctrl += 1;
        } else {
            cleaned.push(ch);
        }
    }
    if stripped_ctrl > 0 {
        issues.push(format!("Found {stripped_ctrl} invalid XML control byte(s)"));
        actions.push(format!("Stripped {stripped_ctrl} invalid XML control byte(s)"));
    }

    // Track unclosed element tags (ignoring <?...?>, <!...>, and self-closing <.../>)
    let mut tag_stack: Vec<String> = Vec::new();
    let mut valid_tag_count = 0usize;
    let mut cursor = 0usize;
    let mut unclosed_lt: Option<usize> = None;
    let is_valid_xml_name = |name: &str| -> bool {
        let mut chars = name.chars();
        let Some(first) = chars.next() else {
            return false;
        };
        (first.is_ascii_alphabetic() || first == '_' || first == ':')
            && chars.all(|c| c.is_ascii_alphanumeric() || matches!(c, '_' | ':' | '.' | '-'))
    };
    let src = cleaned.as_str();
    while let Some(lt) = src[cursor..].find('<') {
        let lt_abs = cursor + lt;
        let after_lt = lt_abs + 1;
        let Some(gt) = src[after_lt..].find('>') else {
            unclosed_lt = Some(lt_abs);
            break;
        };
        let raw_tag = src[after_lt..after_lt + gt].trim();
        cursor = after_lt + gt + 1;

        if raw_tag.is_empty()
            || raw_tag.starts_with('?')
            || raw_tag.starts_with('!')
        {
            continue;
        }
        if raw_tag.ends_with('/') {
            let name = raw_tag
                .split(|c: char| c.is_whitespace() || c == '/')
                .next()
                .unwrap_or("");
            if is_valid_xml_name(name) {
                valid_tag_count += 1;
            }
            continue;
        }
        if let Some(closing) = raw_tag.strip_prefix('/') {
            let name = closing.split_whitespace().next().unwrap_or("");
            if is_valid_xml_name(name) {
                valid_tag_count += 1;
            }
            if let Some(pos) = tag_stack.iter().rposition(|t| t == name) {
                tag_stack.truncate(pos);
            }
        } else {
            let name = raw_tag
                .split(|c: char| c.is_whitespace() || c == '/')
                .next()
                .unwrap_or("");
            if is_valid_xml_name(name) {
                valid_tag_count += 1;
                tag_stack.push(name.to_string());
            }
        }
    }

    if let Some(trim_at) = unclosed_lt {
        let fragment: String = cleaned[trim_at..].chars().take(24).collect();
        cleaned.truncate(trim_at);
        issues.push(format!(
            "Incomplete trailing {label} tag fragment at EOF (`{fragment}`)"
        ));
        actions.push(format!(
            "Trimmed incomplete trailing {label} tag fragment before closing open tags"
        ));
    }

    if !tag_stack.is_empty() {
        let count = tag_stack.len();
        while let Some(tag) = tag_stack.pop() {
            cleaned.push_str(&format!("</{tag}>"));
        }
        issues.push(format!("{count} unclosed {label} tag(s) at EOF"));
        actions.push(format!("Auto-closed {count} unclosed {label} tag(s)"));
    }

    let out_bytes = cleaned.into_bytes();
    let out_text = std::str::from_utf8(&out_bytes).unwrap_or("");
    let total_chars = out_text.chars().count();
    let replacement_chars = out_text.chars().filter(|&c| c == '\u{FFFD}').count();
    let looks_like_markup = !out_bytes.is_empty()
        && total_chars > 0
        && valid_tag_count > 0
        && replacement_chars * 10 <= total_chars;

    if !looks_like_markup {
        return RepairOutcome {
            report: RepairReport {
                detected_format: format,
                status: RepairStatus::Unrecoverable,
                verification_status: VerificationStatus::Unreadable,
                plain_summary: format!("No valid {label} tags were found in this file."),
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: vec![format!("File appears to be empty, all-zero, or binary data rather than {label} markup")],
                actions_taken: Vec::new(),
                notes: vec![format!("{label} repair requires readable UTF-8 markup containing valid element tags.")],
                recovered_percentage: None,
            },
            data: bytes.to_vec(),
        };
    }

    if looks_like_html_page(out_text) {
        return unrecoverable_text(
            format,
            bytes,
            &format!("This file is an HTML web page, not {label}."),
            format!("Content is an HTML page (e.g. a download error page), not {label} markup"),
            format!("HTML pages are not valid {label}. The download may have saved an error page instead of the real file; re-download the original."),
        );
    }
    if format == FileFormat::Svg {
        let root = markup_root_element_name(out_text).unwrap_or("");
        let local = root.rsplit(':').next().unwrap_or(root);
        if local != "svg" {
            return unrecoverable_text(
                format,
                bytes,
                "No `<svg>` root element was found; this is not an SVG image.",
                format!("SVG root element is `<{root}>` instead of `<svg>`"),
                "A valid SVG document must have `<svg>` as its root element.".to_string(),
            );
        }
    }
    let strictly_balanced = xml_is_strictly_balanced(out_text);

    let status = if issues.is_empty() {
        actions.push(format!("Verified {label} UTF-8 encoding and tag balance"));
        notes.push(format!("{label} encoding and tag structure are already valid."));
        RepairStatus::Healthy
    } else {
        RepairStatus::Repaired
    };

    RepairOutcome {
        report: RepairReport {
            detected_format: format,
            status,
            verification_status: if strictly_balanced {
                VerificationStatus::VerifiedDecodable
            } else {
                VerificationStatus::ContainerOnly
            },
            plain_summary: if status == RepairStatus::Healthy {
                format!("{label} structure and encoding are already valid.")
            } else {
                format!("Cleaned invalid {label} characters or closed truncated tags.")
            },
            original_size: bytes.len(),
            repaired_size: out_bytes.len(),
            issues_found: issues,
            actions_taken: actions,
            notes,
            recovered_percentage: Some(100.0),
        },
        data: out_bytes,
    }
}

const SQLITE_MAGIC: &[u8; 16] = b"SQLite format 3\0";

fn decode_sqlite_page_size(raw: u16) -> Option<usize> {
    if raw == 1 {
        return Some(65_536);
    }
    let size = raw as usize;
    if (512..=32_768).contains(&size) && size.is_power_of_two() {
        Some(size)
    } else {
        None
    }
}

fn infer_sqlite_page_size(len: usize) -> usize {
    for &candidate in &[4096usize, 1024, 8192, 16384, 32768, 2048, 512] {
        if len >= candidate && len.is_multiple_of(candidate) {
            return candidate;
        }
    }
    4096
}

/// Validates a SQLite B-tree page header at `hdr_off` within `page` (`page` starts at the
/// page boundary; for page 1 `hdr_off` is 100). Checks the page type, the cell-pointer
/// array bounds, every cell pointer, and (for interior pages) the right-most child pointer.
fn sqlite_btree_page_ok(page: &[u8], hdr_off: usize, usable: usize, page_count: u32, allowed: &[u8]) -> bool {
    let Some(&ptype) = page.get(hdr_off) else {
        return false;
    };
    if !allowed.contains(&ptype) {
        return false;
    }
    let interior = matches!(ptype, 0x02 | 0x05);
    let hdr_len = if interior { 12 } else { 8 };
    let rd16 = |o: usize| -> Option<usize> { Some(u16::from_be_bytes([*page.get(o)?, *page.get(o + 1)?]) as usize) };
    let (Some(ncells), Some(raw_content)) = (rd16(hdr_off + 3), rd16(hdr_off + 5)) else {
        return false;
    };
    let content_start = if raw_content == 0 { 65_536 } else { raw_content };
    let ptr_start = hdr_off + hdr_len;
    let ptr_end = ptr_start + 2 * ncells;
    if ptr_end > usable || ptr_end > page.len() || content_start > usable.max(page.len()) {
        return false;
    }
    if ncells > 0 && content_start < ptr_end {
        return false;
    }
    for i in 0..ncells {
        let Some(ptr) = rd16(ptr_start + 2 * i) else {
            return false;
        };
        if ptr < ptr_end || ptr >= usable {
            return false;
        }
    }
    if interior {
        let Some(right) = page.get(hdr_off + 8..hdr_off + 12) else {
            return false;
        };
        let right = u32::from_be_bytes([right[0], right[1], right[2], right[3]]);
        if right < 2 || right > page_count {
            return false;
        }
    }
    true
}

fn repair_sqlite(bytes: &[u8]) -> RepairOutcome {
    if bytes.len() < 100 {
        return RepairOutcome {
            report: RepairReport {
                detected_format: FileFormat::Sqlite,
                status: RepairStatus::Unrecoverable,
                verification_status: VerificationStatus::Unreadable,
                plain_summary: "File is too small (< 100 bytes) to contain a valid SQLite 3 header.".to_string(),
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: vec!["SQLite file is smaller than the 100-byte database header".to_string()],
                actions_taken: Vec::new(),
                notes: vec!["A valid SQLite 3 database requires at least a 100-byte header on Page 1.".to_string()],
                recovered_percentage: None,
            },
            data: bytes.to_vec(),
        };
    }

    let has_sqlite_magic = &bytes[0..16] == SQLITE_MAGIC;
    let raw_page_size_chk = u16::from_be_bytes([bytes[16], bytes[17]]);
    let encoding_chk = u32::from_be_bytes([bytes[56], bytes[57], bytes[58], bytes[59]]);
    let has_sqlite_header_evidence = decode_sqlite_page_size(raw_page_size_chk).is_some()
        && (1..=2).contains(&bytes[18])
        && (1..=2).contains(&bytes[19])
        && bytes[20] == 0
        && (bytes[21..24] == [64, 32, 32] || bytes[21..24] == [0, 0, 0])
        && (1..=3).contains(&encoding_chk);

    if !has_sqlite_magic && !has_sqlite_header_evidence {
        return RepairOutcome {
            report: RepairReport {
                detected_format: FileFormat::Sqlite,
                status: RepairStatus::Unrecoverable,
                verification_status: VerificationStatus::Unreadable,
                plain_summary: "No valid SQLite 3 header signature or database geometry was found.".to_string(),
                original_size: bytes.len(),
                repaired_size: bytes.len(),
                issues_found: vec!["Missing `SQLite format 3` magic and no valid SQLite header fields".to_string()],
                actions_taken: Vec::new(),
                notes: vec!["This file appears to be empty, all-zero, or non-SQLite data and cannot be recovered as a SQLite database.".to_string()],
                recovered_percentage: None,
            },
            data: bytes.to_vec(),
        };
    }

    let mut issues = Vec::new();
    let mut actions = Vec::new();
    let mut notes = Vec::new();
    let mut out = bytes.to_vec();

    if &out[0..16] != SQLITE_MAGIC {
        out[0..16].copy_from_slice(SQLITE_MAGIC);
        issues.push("Corrupted 16-byte `SQLite format 3` header magic".to_string());
        actions.push("Restored `SQLite format 3\\0` magic header".to_string());
    }

    let raw_page_size = u16::from_be_bytes([out[16], out[17]]);
    let page_size = match decode_sqlite_page_size(raw_page_size) {
        Some(ps) => ps,
        None => {
            let inferred = infer_sqlite_page_size(out.len());
            let encoded = if inferred == 65_536 { 1u16 } else { inferred as u16 };
            out[16..18].copy_from_slice(&encoded.to_be_bytes());
            issues.push(format!("Invalid SQLite page size field ({raw_page_size})"));
            actions.push(format!("Set SQLite page size to {inferred} bytes"));
            inferred
        }
    };

    let write_ver = out[18];
    let read_ver = out[19];
    let write_ok = write_ver == 1 || write_ver == 2;
    let read_ok = read_ver == 1 || read_ver == 2;
    if !write_ok || !read_ok {
        let target_ver = if write_ok {
            write_ver
        } else if read_ok {
            read_ver
        } else {
            1
        };
        if !write_ok {
            out[18] = target_ver;
            issues.push("Invalid SQLite write format version".to_string());
            actions.push(format!("Reset write format version to {target_ver}"));
        }
        if !read_ok {
            out[19] = target_ver;
            issues.push("Invalid SQLite read format version".to_string());
            actions.push(format!("Reset read format version to {target_ver}"));
        }
    }
    if out[21..24] != [64, 32, 32] {
        out[20..24].copy_from_slice(&[0, 64, 32, 32]);
        issues.push("Invalid or zeroed SQLite payload fraction header bytes (20..24)".to_string());
        actions.push("Restored standard SQLite header bytes 20..24 (0, 64, 32, 32)".to_string());
    }

    if out.len() > page_size && !out.len().is_multiple_of(page_size) {
        let aligned_len = (out.len() / page_size) * page_size;
        let dropped = out.len() - aligned_len;
        out.truncate(aligned_len);
        issues.push(format!(
            "Truncated trailing partial page ({dropped} unaligned bytes)"
        ));
        actions.push(format!(
            "Trimmed {dropped} trailing bytes to align to {page_size}-byte page boundary"
        ));
    }

    let actual_pages = (out.len() / page_size).max(1) as u32;
    let stored_pages = u32::from_be_bytes([out[28], out[29], out[30], out[31]]);
    if stored_pages != actual_pages {
        out[28..32].copy_from_slice(&actual_pages.to_be_bytes());
        issues.push(format!(
            "SQLite page count mismatch (header={stored_pages}, actual={actual_pages})"
        ));
        actions.push(format!("Updated header page count to {actual_pages}"));
    }

    let freelist_trunk = u32::from_be_bytes([out[32], out[33], out[34], out[35]]);
    if freelist_trunk > actual_pages {
        out[32..36].copy_from_slice(&0u32.to_be_bytes());
        out[36..40].copy_from_slice(&0u32.to_be_bytes());
        issues.push(format!(
            "Out-of-bounds freelist trunk page ({freelist_trunk} > {actual_pages})"
        ));
        actions.push("Reset invalid freelist trunk pointer to 0".to_string());
    }

    let encoding = u32::from_be_bytes([out[56], out[57], out[58], out[59]]);
    if !(1..=3).contains(&encoding) {
        out[56..60].copy_from_slice(&1u32.to_be_bytes());
        issues.push(format!("Invalid SQLite text encoding ({encoding})"));
        actions.push("Restored text encoding to UTF-8 (1)".to_string());
    }

    if out[18] == 2 || out[19] == 2 {
        notes.push("Database uses WAL (Write-Ahead Logging) mode. Always back up companion `-wal` and `-shm` files alongside the main `.db` file so uncommitted transactions are not lost.".to_string());
    }

    let pages_to_scan = (actual_pages as usize).min(64);
    let mut suspect_pages = 0usize;
    for page_idx in 0..pages_to_scan {
        let page_start = page_idx * page_size;
        let btree_off = if page_idx == 0 { 100 } else { page_start };
        if let Some(&ptype) = out.get(btree_off) {
            if !matches!(ptype, 0x00 | 0x02 | 0x05 | 0x0A | 0x0D) {
                suspect_pages += 1;
            }
        }
    }
    if suspect_pages > 0 {
        notes.push(format!(
            "Read-only scan spotted {suspect_pages} of {pages_to_scan} sampled pages with unexpected B-tree headers. If queries fail, run `sqlite3 repaired.db \".recover\" | sqlite3 recovered.db`."
        ));
    }

    // Strict check: page 1 must hold the schema table root as a table B-tree page.
    let usable = page_size.saturating_sub(out[20] as usize);
    let page1 = &out[..page_size.min(out.len())];
    let page1_ok = sqlite_btree_page_ok(page1, 100, usable, actual_pages, &[0x0D, 0x05]);
    if !page1_ok {
        let other_valid = (1..(actual_pages as usize).min(256)).any(|idx| {
            let start = idx * page_size;
            out.get(start..start + page_size).is_some_and(|pg| {
                sqlite_btree_page_ok(pg, 0, usable, actual_pages, &[0x0D, 0x05, 0x0A, 0x02])
                    && u16::from_be_bytes([pg[3], pg[4]]) > 0
            })
        });
        issues.push(
            "Page 1 B-tree header is invalid (type must be 0x0D/0x05 with in-bounds cell pointers)".to_string(),
        );
        notes.push("The schema table on page 1 is damaged, so SQLite cannot open this database normally. Try `sqlite3 broken.db \".recover\" | sqlite3 recovered.db` to salvage rows.".to_string());
        let status = if other_valid {
            RepairStatus::PartiallyRepaired
        } else {
            RepairStatus::Unrecoverable
        };
        return RepairOutcome {
            report: RepairReport {
                detected_format: FileFormat::Sqlite,
                status,
                verification_status: if status == RepairStatus::Unrecoverable {
                    VerificationStatus::Unreadable
                } else {
                    VerificationStatus::ContainerOnly
                },
                plain_summary: if other_valid {
                    "Repaired SQLite header fields, but the schema page (page 1) is damaged; only row-level salvage is possible.".to_string()
                } else {
                    "SQLite header found, but no valid B-tree pages exist (page 1 schema table is missing or damaged).".to_string()
                },
                original_size: bytes.len(),
                repaired_size: if other_valid { out.len() } else { bytes.len() },
                issues_found: issues,
                actions_taken: if other_valid { actions } else { Vec::new() },
                notes,
                recovered_percentage: None,
            },
            data: if other_valid { out } else { bytes.to_vec() },
        };
    }
    actions.push("Verified page-1 B-tree header type and cell pointers".to_string());

    let status = if issues.is_empty() {
        actions.push("Verified SQLite 3 magic, page size, page count, and freelist header".to_string());
        notes.push("SQLite header is intact. If queries still fail, run `PRAGMA integrity_check;` or `.recover` in the SQLite CLI to salvage damaged B-tree rows.".to_string());
        RepairStatus::Healthy
    } else {
        notes.push("Repaired SQLite database header fields. If B-tree pages inside the file are damaged, run `sqlite3 repaired.db \".recover\"` for row-level extraction.".to_string());
        RepairStatus::Repaired
    };

    RepairOutcome {
        report: RepairReport {
            detected_format: FileFormat::Sqlite,
            status,
            verification_status: VerificationStatus::ContainerOnly,
            plain_summary: if status == RepairStatus::Healthy {
                "SQLite database header and page boundaries are already valid.".to_string()
            } else {
                "Repaired SQLite 3 database header, page size, or page count.".to_string()
            },
            original_size: bytes.len(),
            repaired_size: out.len(),
            issues_found: issues,
            actions_taken: actions,
            notes,
            recovered_percentage: Some(100.0),
        },
        data: out,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rebuilds_missing_zip_central_directory_for_xlsx() {
        // Minimal but complete XLSX part set (content types, root rels, workbook) with the
        // Central Directory and EOCD missing.
        let mut fake_xlsx = Vec::new();
        fake_xlsx.extend_from_slice(&build_local_entry(
            b"[Content_Types].xml",
            0,
            br#"<?xml version="1.0"?><Types><Override PartName="/xl/workbook.xml" ContentType="application/xml"/></Types>"#,
        ));
        fake_xlsx.extend_from_slice(&build_local_entry(
            b"_rels/.rels",
            0,
            br#"<Relationships><Relationship Id="rId1" Type="officeDocument" Target="xl/workbook.xml"/></Relationships>"#,
        ));
        fake_xlsx.extend_from_slice(&build_local_entry(b"xl/workbook.xml", 0, b"<wb><sheets/></wb>"));

        let outcome = repair_sheet(FileFormat::Xlsx, &fake_xlsx);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert!(outcome.data.windows(4).any(|w| w == CENTRAL_DIR_SIG));
        assert!(outcome.data.windows(4).any(|w| w == EOCD_SIG));
    }

    #[test]
    fn xlsx_with_only_malformed_workbook_is_not_reported_repaired() {
        // Previously reported Repaired: a lone, unbalanced `xl/workbook.xml` with no
        // `[Content_Types].xml` / `_rels/.rels` cannot be opened by Office.
        let fake_xlsx = build_local_entry(b"xl/workbook.xml", 0, b"<wb>");
        let outcome = repair_sheet(FileFormat::Xlsx, &fake_xlsx);
        assert_eq!(outcome.report.status, RepairStatus::PartiallyRepaired);
        assert!(outcome.report.issues_found.iter().any(|i| i.contains("[Content_Types].xml")));
    }

    #[test]
    fn repairs_csv_unclosed_quote_and_nul() {
        let broken = b"name,amount\n\"Alice,100\0\nBob,200";
        let outcome = repair_sheet(FileFormat::Csv, broken);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        let text = String::from_utf8(outcome.data).unwrap();
        assert_eq!(text, "name,amount\n\"Alice,100\"\nBob,200");
    }

    #[test]
    fn preserves_valid_multiline_quoted_csv() {
        let valid = b"name,note\n\"Alice\",\"line 1\nline 2\"\nBob,ok\n";
        let outcome = repair_sheet(FileFormat::Csv, valid);
        assert_eq!(outcome.report.status, RepairStatus::Healthy);
        assert_eq!(outcome.data, valid);
    }

    #[test]
    fn repairs_pdf_leading_garbage_and_missing_eof() {
        let broken = b"JUNK%PDF-1.4\n1 0 obj\n<<>>\nendobj\nxref\n0 1\n";
        let outcome = repair_sheet(FileFormat::Pdf, broken);
        assert_eq!(outcome.report.status, RepairStatus::PartiallyRepaired);
        assert!(outcome.data.starts_with(b"%PDF-1.4"));
        assert!(outcome.data.ends_with(b"%%EOF\n"));
    }

    #[test]
    fn rebuilds_missing_pdf_xref_from_objects() {
        let broken = b"%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R >>\nendobj\n";
        let outcome = repair_sheet(FileFormat::Pdf, broken);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert_eq!(outcome.report.verification_status, VerificationStatus::VerifiedDecodable);
        let text = String::from_utf8(outcome.data).unwrap();
        assert!(text.contains("xref\n0 4\n"));
        assert!(text.contains("/Root 1 0 R"));
        assert!(text.ends_with("%%EOF\n"));
    }

    #[test]
    fn carves_zip_entry_with_bit3_data_descriptor() {
        let mut zip = Vec::new();
        zip.extend_from_slice(&LOCAL_FILE_SIG);
        zip.extend_from_slice(&[20, 0, 0x08, 0, 0, 0, 0, 0, 0, 0]); // flags = 0x08
        zip.extend_from_slice(&[0, 0, 0, 0]); // zeroed crc
        zip.extend_from_slice(&0u32.to_le_bytes()); // zeroed comp size
        zip.extend_from_slice(&0u32.to_le_bytes()); // zeroed uncomp size
        zip.extend_from_slice(&5u16.to_le_bytes()); // name len
        zip.extend_from_slice(&0u16.to_le_bytes()); // extra len
        zip.extend_from_slice(b"a.txt");
        zip.extend_from_slice(b"hello"); // 5 bytes payload
        zip.extend_from_slice(&DATA_DESC_SIG);
        zip.extend_from_slice(&crc32fast::hash(b"hello").to_le_bytes()); // crc32
        zip.extend_from_slice(&5u32.to_le_bytes()); // comp size
        zip.extend_from_slice(&5u32.to_le_bytes()); // uncomp size

        let outcome = repair_sheet(FileFormat::Zip, &zip);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert!(outcome.data.windows(4).any(|w| w == EOCD_SIG));
    }

    #[test]
    fn repairs_json_trailing_comma_and_unclosed_brace() {
        let broken = br#"{"name":"test","items":[1,2,],}"#;
        let outcome = repair_sheet(FileFormat::Json, broken);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert_eq!(
            String::from_utf8(outcome.data).unwrap(),
            r#"{"name":"test","items":[1,2]}"#
        );
    }

    #[test]
    fn repairs_svg_unclosed_tag_and_nul() {
        let broken = b"<svg xmlns=\"http://www.w3.org/2000/svg\"><rect width=\"10\"\0/></g>";
        let outcome = repair_sheet(FileFormat::Svg, broken);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        let text = String::from_utf8(outcome.data).unwrap();
        assert!(!text.contains('\0'));
        assert!(text.ends_with("</svg>"));
    }

    #[test]
    fn rebuilds_pdf_xref_when_leading_garbage_shifts_offsets() {
        let mut pdf = b"GARBAGE_PREFIX%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Count 1 >>\nendobj\n".to_vec();
        pdf.extend_from_slice(b"xref\n0 3\n0000000000 65535 f \n0000000023 00000 n \n0000000072 00000 n \ntrailer\n<< /Size 3 /Root 1 0 R >>\nstartxref\n118\n%%EOF\n");

        let outcome = repair_sheet(FileFormat::Pdf, &pdf);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        let text = String::from_utf8(outcome.data).unwrap();
        assert!(text.starts_with("%PDF-1.4"));
        // Object 1 starts right after "%PDF-1.4\n" (offset 9)
        assert!(text.contains("0000000009 00000 n "));
    }

    #[test]
    fn repairs_sqlite_magic_page_count_and_freelist() {
        let mut db = vec![0u8; 4096 * 2];
        // Corrupt magic
        db[0..16].copy_from_slice(b"CORRUPTED_MAGIC\0");
        // Page size 4096
        db[16..18].copy_from_slice(&4096u16.to_be_bytes());
        db[18] = 1;
        db[19] = 1;
        // Wrong page count (99 instead of 2)
        db[28..32].copy_from_slice(&99u32.to_be_bytes());
        // Out-of-bounds freelist trunk (500 > 2)
        db[32..36].copy_from_slice(&500u32.to_be_bytes());
        db[56..60].copy_from_slice(&1u32.to_be_bytes());
        write_empty_schema_leaf(&mut db, 4096);

        let outcome = repair_sheet(FileFormat::Sqlite, &db);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert_eq!(&outcome.data[0..16], SQLITE_MAGIC);
        assert_eq!(
            u32::from_be_bytes(outcome.data[28..32].try_into().unwrap()),
            2
        );
        assert_eq!(
            u32::from_be_bytes(outcome.data[32..36].try_into().unwrap()),
            0
        );
    }

    #[test]
    fn rejects_undersized_sqlite_as_unrecoverable() {
        let outcome = repair_sheet(FileFormat::Sqlite, b"SQLite format 3\0short");
        assert_eq!(outcome.report.status, RepairStatus::Unrecoverable);
    }

    fn build_local_entry(name: &[u8], method: u16, payload: &[u8]) -> Vec<u8> {
        let mut out = Vec::new();
        out.extend_from_slice(&LOCAL_FILE_SIG);
        out.extend_from_slice(&20u16.to_le_bytes()); // version
        out.extend_from_slice(&0u16.to_le_bytes()); // flags
        out.extend_from_slice(&method.to_le_bytes());
        out.extend_from_slice(&0u16.to_le_bytes()); // mod time
        out.extend_from_slice(&0u16.to_le_bytes()); // mod date
        out.extend_from_slice(&0u32.to_le_bytes()); // crc32
        out.extend_from_slice(&(payload.len() as u32).to_le_bytes());
        out.extend_from_slice(&(payload.len() as u32).to_le_bytes());
        out.extend_from_slice(&(name.len() as u16).to_le_bytes());
        out.extend_from_slice(&0u16.to_le_bytes()); // extra len
        out.extend_from_slice(name);
        out.extend_from_slice(payload);
        out
    }

    fn build_epub(include_eocd: bool, mime_method: u16, include_container: bool) -> Vec<u8> {
        let mut entries: Vec<(Vec<u8>, u16, Vec<u8>)> = vec![(
            b"mimetype".to_vec(),
            mime_method,
            b"application/epub+zip".to_vec(),
        )];
        if include_container {
            entries.push((
                b"META-INF/container.xml".to_vec(),
                0,
                b"<container/>".to_vec(),
            ));
        }
        let mut zip = Vec::new();
        let mut offsets = Vec::new();
        for (name, method, payload) in &entries {
            offsets.push(zip.len() as u32);
            zip.extend_from_slice(&build_local_entry(name, *method, payload));
        }
        if include_eocd {
            let cd_start = zip.len() as u32;
            for ((name, method, payload), off) in entries.iter().zip(offsets.iter()) {
                zip.extend_from_slice(&CENTRAL_DIR_SIG);
                zip.extend_from_slice(&20u16.to_le_bytes());
                zip.extend_from_slice(&20u16.to_le_bytes());
                zip.extend_from_slice(&0u16.to_le_bytes());
                zip.extend_from_slice(&method.to_le_bytes());
                zip.extend_from_slice(&0u16.to_le_bytes());
                zip.extend_from_slice(&0u16.to_le_bytes());
                zip.extend_from_slice(&0u32.to_le_bytes());
                zip.extend_from_slice(&(payload.len() as u32).to_le_bytes());
                zip.extend_from_slice(&(payload.len() as u32).to_le_bytes());
                zip.extend_from_slice(&(name.len() as u16).to_le_bytes());
                zip.extend_from_slice(&0u16.to_le_bytes());
                zip.extend_from_slice(&0u16.to_le_bytes());
                zip.extend_from_slice(&0u16.to_le_bytes());
                zip.extend_from_slice(&0u16.to_le_bytes());
                zip.extend_from_slice(&0u32.to_le_bytes());
                zip.extend_from_slice(&off.to_le_bytes());
                zip.extend_from_slice(name);
            }
            let cd_size = (zip.len() as u32) - cd_start;
            zip.extend_from_slice(&EOCD_SIG);
            zip.extend_from_slice(&0u16.to_le_bytes());
            zip.extend_from_slice(&0u16.to_le_bytes());
            zip.extend_from_slice(&(entries.len() as u16).to_le_bytes());
            zip.extend_from_slice(&(entries.len() as u16).to_le_bytes());
            zip.extend_from_slice(&cd_size.to_le_bytes());
            zip.extend_from_slice(&cd_start.to_le_bytes());
            zip.extend_from_slice(&0u16.to_le_bytes());
        }
        zip
    }

    #[test]
    fn healthy_epub_stays_unchanged() {
        let epub = build_epub(true, 0, true);
        let outcome = repair_sheet(FileFormat::Epub, &epub);
        assert_eq!(outcome.report.status, RepairStatus::Healthy);
        assert_eq!(outcome.data, epub);
    }

    #[test]
    fn rebuilds_epub_missing_eocd() {
        let epub = build_epub(false, 0, true);
        let outcome = repair_sheet(FileFormat::Epub, &epub);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert!(has_valid_eocd(&outcome.data));
    }

    #[test]
    fn flags_compressed_mimetype_and_missing_container() {
        let epub = build_epub(true, 8, false);
        let outcome = repair_sheet(FileFormat::Epub, &epub);
        assert_eq!(outcome.report.status, RepairStatus::PartiallyRepaired);
        assert!(outcome
            .report
            .issues_found
            .iter()
            .any(|s| s.contains("mimetype")));
        assert!(outcome
            .report
            .issues_found
            .iter()
            .any(|s| s.contains("META-INF/container.xml")));
    }

    #[test]
    fn repairs_ai_pdf_container() {
        let ai = b"JUNK%PDF-1.5\n1 0 obj\n<<>>\nendobj\n";
        let outcome = repair_sheet(FileFormat::Ai, ai);
        assert_eq!(outcome.report.detected_format, FileFormat::Ai);
        assert!(matches!(
            outcome.report.status,
            RepairStatus::Repaired | RepairStatus::PartiallyRepaired
        ));
        assert!(outcome.data.starts_with(b"%PDF-"));
    }

    #[test]
    fn rejects_zip64_archive_safely() {
        let mut zip64 = vec![0x50, 0x4B, 0x03, 0x04];
        zip64.extend_from_slice(&[0u8; 32]);
        zip64.extend_from_slice(&[0x50, 0x4B, 0x06, 0x06]); // ZIP64 EOCD
        zip64.extend_from_slice(&44u64.to_le_bytes()); // size of remaining ZIP64 EOCD record
        zip64.extend_from_slice(&[0u8; 44]);
        let outcome = repair_sheet(FileFormat::Zip, &zip64);
        assert_eq!(outcome.report.status, RepairStatus::Unrecoverable);
        assert!(outcome
            .report
            .issues_found
            .iter()
            .any(|s| s.contains("ZIP64")));
    }

    #[test]
    fn sqlite_reports_wal_mode_and_suspect_btree_pages() {
        let mut db = vec![0u8; 4096];
        db[0..16].copy_from_slice(b"SQLite format 3\0");
        db[16..18].copy_from_slice(&4096u16.to_be_bytes());
        db[18] = 2; // WAL write version
        db[19] = 2; // WAL read version
        db[28..32].copy_from_slice(&1u32.to_be_bytes());
        db[56..60].copy_from_slice(&1u32.to_be_bytes());
        db[100] = 0xFF; // invalid B-tree page type byte

        let outcome = repair_sheet(FileFormat::Sqlite, &db);
        assert!(outcome.report.notes.iter().any(|n| n.contains("WAL")));
        assert!(outcome.report.notes.iter().any(|n| n.contains("B-tree")));
    }

    #[test]
    fn rebuilds_pdf_and_ai_truncated_mid_xref_and_startxref() {
        let body = concat!(
            "%PDF-1.4\n",
            "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
            "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
            "3 0 obj\n<< /Type /Page /Parent 2 0 R /Contents 4 0 R >>\nendobj\n",
            "4 0 obj\n<< /Length 5 >>\nstream\nhello\nendstream\nendobj\n",
        );

        let mid_xref = format!("{body}xref\n0 5\n0000000000 65535 f \n0000000009 00");
        let mid_sxref = format!(
            "{body}xref\n0 5\n0000000000 65535 f \ntrailer\n<< /Size 5 /Root 1 0 R /Info 5 0 R >>\nstart"
        );

        for (format, input) in [
            (FileFormat::Pdf, mid_xref.as_bytes()),
            (FileFormat::Ai, mid_xref.as_bytes()),
            (FileFormat::Pdf, mid_sxref.as_bytes()),
        ] {
            let outcome = repair_sheet(format, input);
            assert_eq!(outcome.report.detected_format, format);
            assert_eq!(outcome.report.status, RepairStatus::Repaired);
            let out_str = String::from_utf8(outcome.data.clone()).unwrap();
            assert!(!out_str.contains("00\nendstream\nendobj"));
            assert!(!out_str.contains("start\nendstream\nendobj"));
            assert!(out_str.contains("xref\n0 5\n"));
            assert!(out_str.contains("/Root 1 0 R"));
            assert!(out_str.contains("%%EOF"));
            assert!(pdf_has_valid_tail(&outcome.data));
        }
        // Verify /Info preserved when present in old trailer
        let out_info = String::from_utf8(repair_sheet(FileFormat::Pdf, mid_sxref.as_bytes()).data).unwrap();
        assert!(out_info.contains("/Info 5 0 R"));
    }

    #[test]
    fn trims_incomplete_trailing_xml_tags_before_closing() {
        let mid_close = br#"<catalog><item id="170"><name>Item 170</na"#;
        let out1 = repair_sheet(FileFormat::Xml, mid_close);
        assert_eq!(out1.report.status, RepairStatus::Repaired);
        let s1 = String::from_utf8(out1.data).unwrap();
        assert_eq!(s1, r#"<catalog><item id="170"><name>Item 170</name></item></catalog>"#);

        let mid_open = br#"<catalog><item id="1"><tag attr="val"#;
        let out2 = repair_sheet(FileFormat::Xml, mid_open);
        assert_eq!(out2.report.status, RepairStatus::Repaired);
        let s2 = String::from_utf8(out2.data).unwrap();
        assert_eq!(s2, r#"<catalog><item id="1"></item></catalog>"#);
    }

    #[test]
    fn skips_truncated_trailing_docx_entry_and_preserves_intact_crcs() {
        let doc_payload = b"<w:document><w:body/></w:document>";
        let doc_crc = crc32fast::hash(doc_payload);
        let mut intact_entry = Vec::new();
        intact_entry.extend_from_slice(&LOCAL_FILE_SIG);
        intact_entry.extend_from_slice(&20u16.to_le_bytes());
        intact_entry.extend_from_slice(&0u16.to_le_bytes());
        intact_entry.extend_from_slice(&0u16.to_le_bytes()); // stored
        intact_entry.extend_from_slice(&0u16.to_le_bytes());
        intact_entry.extend_from_slice(&0u16.to_le_bytes());
        intact_entry.extend_from_slice(&doc_crc.to_le_bytes());
        intact_entry.extend_from_slice(&(doc_payload.len() as u32).to_le_bytes());
        intact_entry.extend_from_slice(&(doc_payload.len() as u32).to_le_bytes());
        let name1 = b"word/document.xml";
        intact_entry.extend_from_slice(&(name1.len() as u16).to_le_bytes());
        intact_entry.extend_from_slice(&0u16.to_le_bytes());
        intact_entry.extend_from_slice(name1);
        intact_entry.extend_from_slice(doc_payload);

        // Second entry declares 100 bytes but only 12 bytes are present before EOF.
        let mut broken = intact_entry.clone();
        broken.extend_from_slice(&LOCAL_FILE_SIG);
        broken.extend_from_slice(&20u16.to_le_bytes());
        broken.extend_from_slice(&0u16.to_le_bytes());
        broken.extend_from_slice(&8u16.to_le_bytes()); // deflate
        broken.extend_from_slice(&0u16.to_le_bytes());
        broken.extend_from_slice(&0u16.to_le_bytes());
        broken.extend_from_slice(&0xDEADBEEFu32.to_le_bytes());
        broken.extend_from_slice(&100u32.to_le_bytes());
        broken.extend_from_slice(&200u32.to_le_bytes());
        let name2 = b"docProps/thumbnail.jpeg";
        broken.extend_from_slice(&(name2.len() as u16).to_le_bytes());
        broken.extend_from_slice(&0u16.to_le_bytes());
        broken.extend_from_slice(name2);
        broken.extend_from_slice(&[0xFF; 12]); // cut off!

        let outcome = repair_sheet(FileFormat::Docx, &broken);
        assert_eq!(outcome.report.status, RepairStatus::PartiallyRepaired);
        assert!(has_valid_eocd(&outcome.data));
        let out_str = String::from_utf8_lossy(&outcome.data);
        assert!(out_str.contains("word/document.xml"));
        assert!(!out_str.contains("docProps/thumbnail.jpeg"));
        assert!(outcome
            .report
            .issues_found
            .iter()
            .any(|i| i.contains("docProps/thumbnail.jpeg")));
        // EOCD entry count must be 1 (only intact entry)
        let eocd_pos = outcome.data.windows(4).rposition(|w| w == EOCD_SIG).unwrap();
        let entry_count = u16::from_le_bytes([
            outcome.data[eocd_pos + 10],
            outcome.data[eocd_pos + 11],
        ]);
        assert_eq!(entry_count, 1);
    }

    #[test]
    fn prunes_dangling_ooxml_relationships_and_content_types_when_entry_dropped() {
        let make_stored = |name: &[u8], payload: &[u8]| -> Vec<u8> {
            let crc = crc32fast::hash(payload);
            let mut v = Vec::new();
            v.extend_from_slice(&LOCAL_FILE_SIG);
            v.extend_from_slice(&20u16.to_le_bytes());
            v.extend_from_slice(&0u16.to_le_bytes());
            v.extend_from_slice(&0u16.to_le_bytes()); // stored
            v.extend_from_slice(&0u16.to_le_bytes());
            v.extend_from_slice(&0u16.to_le_bytes());
            v.extend_from_slice(&crc.to_le_bytes());
            v.extend_from_slice(&(payload.len() as u32).to_le_bytes());
            v.extend_from_slice(&(payload.len() as u32).to_le_bytes());
            v.extend_from_slice(&(name.len() as u16).to_le_bytes());
            v.extend_from_slice(&0u16.to_le_bytes());
            v.extend_from_slice(name);
            v.extend_from_slice(payload);
            v
        };

        let content_types = concat!(
            r#"<?xml version="1.0" encoding="UTF-8"?>"#,
            "\n<Types>\n",
            r#"  <Override PartName="/word/document.xml" ContentType="application/xml"/>"#,
            "\n",
            r#"  <Override PartName="/docProps/thumbnail.jpeg" ContentType="image/jpeg"/>"#,
            "\n</Types>\n",
        );
        let root_rels = concat!(
            r#"<?xml version="1.0" encoding="UTF-8"?>"#,
            "\n<Relationships>\n",
            r#"  <Relationship Id="rId1" Type="officeDocument" Target="word/document.xml"/>"#,
            "\n",
            r#"  <Relationship Id="rId2" Type="thumbnail" Target="docProps/thumbnail.jpeg"/>"#,
            "\n",
            r#"  <Relationship Id="rId3" Type="hyperlink" Target="https://example.com" TargetMode="External"/>"#,
            "\n</Relationships>\n",
        );
        let doc_rels = concat!(
            r#"<?xml version="1.0" encoding="UTF-8"?>"#,
            "\n<Relationships>\n",
            r#"  <Relationship Id="rId1" Type="thumbnail" Target="../docProps/thumbnail.jpeg"/>"#,
            "\n</Relationships>\n",
        );

        let mut broken = Vec::new();
        broken.extend_from_slice(&make_stored(b"[Content_Types].xml", content_types.as_bytes()));
        broken.extend_from_slice(&make_stored(b"_rels/.rels", root_rels.as_bytes()));
        broken.extend_from_slice(&make_stored(b"word/_rels/document.xml.rels", doc_rels.as_bytes()));
        broken.extend_from_slice(&make_stored(b"word/document.xml", b"<w:document><w:body/></w:document>"));

        // Append truncated thumbnail entry (declares 200 bytes, only 10 bytes present).
        broken.extend_from_slice(&LOCAL_FILE_SIG);
        broken.extend_from_slice(&20u16.to_le_bytes());
        broken.extend_from_slice(&0u16.to_le_bytes());
        broken.extend_from_slice(&8u16.to_le_bytes());
        broken.extend_from_slice(&0u16.to_le_bytes());
        broken.extend_from_slice(&0u16.to_le_bytes());
        broken.extend_from_slice(&0x12345678u32.to_le_bytes());
        broken.extend_from_slice(&200u32.to_le_bytes());
        broken.extend_from_slice(&300u32.to_le_bytes());
        let name = b"docProps/thumbnail.jpeg";
        broken.extend_from_slice(&(name.len() as u16).to_le_bytes());
        broken.extend_from_slice(&0u16.to_le_bytes());
        broken.extend_from_slice(name);
        broken.extend_from_slice(&[0xAA; 10]);

        let outcome = repair_sheet(FileFormat::Docx, &broken);
        assert_eq!(outcome.report.status, RepairStatus::PartiallyRepaired);
        assert!(has_valid_eocd(&outcome.data));
        let out_str = String::from_utf8_lossy(&outcome.data);
        // Dropped part must not remain referenced in XML payloads
        assert!(!out_str.contains(r#"PartName="/docProps/thumbnail.jpeg""#));
        assert!(!out_str.contains(r#"Target="docProps/thumbnail.jpeg""#));
        assert!(!out_str.contains(r#"Target="../docProps/thumbnail.jpeg""#));
        // Intact and external references must remain
        assert!(out_str.contains(r#"PartName="/word/document.xml""#));
        assert!(out_str.contains(r#"Target="word/document.xml""#));
        assert!(out_str.contains(r#"Target="https://example.com""#));
        assert!(outcome.report.actions_taken.iter().any(|a| a.contains("Pruned 2 dangling OOXML")));
        assert!(outcome.report.actions_taken.iter().any(|a| a.contains("Removed 1 matching")));

        // Verify stored CRC-32 of every rewritten entry matches its payload
        let eocd_pos = outcome.data.windows(4).rposition(|w| w == EOCD_SIG).unwrap();
        let count = u16::from_le_bytes([outcome.data[eocd_pos + 10], outcome.data[eocd_pos + 11]]) as usize;
        assert_eq!(count, 4);
        let cd_off = u32::from_le_bytes(outcome.data[eocd_pos + 16..eocd_pos + 20].try_into().unwrap()) as usize;
        let mut cursor = cd_off;
        for _ in 0..count {
            assert_eq!(&outcome.data[cursor..cursor + 4], &CENTRAL_DIR_SIG);
            let cd_crc = u32::from_le_bytes(outcome.data[cursor + 16..cursor + 20].try_into().unwrap());
            let cd_comp = u32::from_le_bytes(outcome.data[cursor + 20..cursor + 24].try_into().unwrap()) as usize;
            let cd_nlen = u16::from_le_bytes(outcome.data[cursor + 28..cursor + 30].try_into().unwrap()) as usize;
            let cd_elen = u16::from_le_bytes(outcome.data[cursor + 30..cursor + 32].try_into().unwrap()) as usize;
            let local_off = u32::from_le_bytes(outcome.data[cursor + 42..cursor + 46].try_into().unwrap()) as usize;
            let l_nlen = u16::from_le_bytes(outcome.data[local_off + 26..local_off + 28].try_into().unwrap()) as usize;
            let l_elen = u16::from_le_bytes(outcome.data[local_off + 28..local_off + 30].try_into().unwrap()) as usize;
            let payload_start = local_off + 30 + l_nlen + l_elen;
            assert_eq!(crc32fast::hash(&outcome.data[payload_start..payload_start + cd_comp]), cd_crc);
            cursor += 46 + cd_nlen + cd_elen;
        }
    }

    #[test]
    fn pdf_root_detection_picks_real_type_catalog_object_not_preceding_object() {
        let pdf = concat!(
            "%PDF-1.4\n",
            "7 0 obj\n<< /Title (Short Metadata) >>\nendobj\n",
            "8 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
            "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
            "3 0 obj\n<< /Type /Page /Parent 2 0 R >>\nendobj\n",
        );
        let outcome = repair_sheet(FileFormat::Pdf, pdf.as_bytes());
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        let out_str = String::from_utf8(outcome.data).unwrap();
        assert!(out_str.contains("/Root 8 0 R"));
        assert!(!out_str.contains("/Root 7 0 R"));
    }

    #[test]
    fn rejects_pdf_header_only_stub_as_unrecoverable() {
        let stub = b"%PDF-1.7\n";
        let outcome = repair_sheet(FileFormat::Pdf, stub);
        assert_eq!(outcome.report.status, RepairStatus::Unrecoverable);
    }

    #[test]
    fn restores_zeroed_pdf_header_and_rebuilds_bad_xref_and_incremental_update() {
        // Zeroed header with intact objects
        let mut zeroed = b"\0\0\0\0\0\0\0\0\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Count 1 >>\nendobj\n".to_vec();
        let z_out = repair_sheet(FileFormat::Pdf, &zeroed);
        assert_eq!(z_out.report.status, RepairStatus::Repaired);
        assert!(z_out.data.starts_with(b"%PDF-1.7\n"));
        assert!(pdf_has_valid_tail(&z_out.data));

        // Corrupted in-use xref offset (points to offset 2 instead of real obj header)
        let body = "%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Count 1 >>\nendobj\n";
        let xref_off = body.len();
        let bad_xref = format!(
            "{body}xref\n0 3\n0000000000 65535 f \n0000000002 00000 n \n0000000002 00000 n \ntrailer\n<< /Size 3 /Root 1 0 R >>\nstartxref\n{xref_off}\n%%EOF\n"
        );
        let x_out = repair_sheet(FileFormat::Pdf, bad_xref.as_bytes());
        assert_eq!(x_out.report.status, RepairStatus::Repaired);
        assert!(pdf_has_valid_tail(&x_out.data));

        // Truncated incremental update after valid %%EOF
        let mut inc = x_out.data.clone();
        inc.extend_from_slice(b"3 0 obj\n<< /Partial");
        let i_out = repair_sheet(FileFormat::Pdf, &inc);
        assert_eq!(i_out.report.status, RepairStatus::Repaired);
        assert!(i_out.data.ends_with(b"%%EOF\n"));
        assert!(pdf_has_valid_tail(&i_out.data));
        zeroed.clear();
    }

    #[test]
    fn repairs_zip_bad_eocd_comment_len_and_cd_crc_mismatch() {
        let mut epub = build_epub(true, 0, true);
        let eocd_pos = epub.windows(4).rposition(|w| w == EOCD_SIG).unwrap();
        // Set bogus EOCD comment length 0xFFFF
        epub[eocd_pos + 20..eocd_pos + 22].copy_from_slice(&0xFFFFu16.to_le_bytes());
        let fixed_cmt = repair_sheet(FileFormat::Zip, &epub);
        assert_eq!(fixed_cmt.report.status, RepairStatus::Repaired);
        assert!(has_valid_eocd(&fixed_cmt.data));

        // Corrupt CD CRC-32 mismatch vs local header
        let mut bad_crc = build_epub(true, 0, true);
        let cd_pos = bad_crc.windows(4).position(|w| w == CENTRAL_DIR_SIG).unwrap();
        bad_crc[cd_pos + 16..cd_pos + 20].copy_from_slice(&0xDEADBEEFu32.to_le_bytes());
        let fixed_crc = repair_sheet(FileFormat::Zip, &bad_crc);
        assert_eq!(fixed_crc.report.status, RepairStatus::Repaired);
        assert!(has_valid_eocd(&fixed_crc.data));
    }

    #[test]
    fn restores_zeroed_sqlite_header_bytes_16_to_24() {
        let mut db = vec![0u8; 4096];
        db[0..16].copy_from_slice(SQLITE_MAGIC);
        // bytes 16..24 are all 0x00!
        db[28..32].copy_from_slice(&1u32.to_be_bytes());
        db[56..60].copy_from_slice(&1u32.to_be_bytes());
        write_empty_schema_leaf(&mut db, 4096);
        let outcome = repair_sheet(FileFormat::Sqlite, &db);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert_eq!(&outcome.data[18..24], &[1, 1, 0, 64, 32, 32]);
    }

    #[test]
    fn rejects_noise_and_zeros_for_all_sheet_formats() {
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
            FileFormat::Xlsx,
            FileFormat::Docx,
            FileFormat::Pptx,
            FileFormat::Epub,
            FileFormat::Pdf,
            FileFormat::Ai,
            FileFormat::Csv,
            FileFormat::Json,
            FileFormat::Xml,
            FileFormat::Svg,
            FileFormat::Zip,
            FileFormat::Sqlite,
        ];
        for fmt in formats {
            for (label, input) in [("zeros", &zeros), ("noise", &noise)] {
                let outcome = repair_sheet(fmt, input);
                assert_eq!(
                    outcome.report.status,
                    RepairStatus::Unrecoverable,
                    "expected Unrecoverable for {fmt:?} on 4 KB {label}, got {:?} (out len={})",
                    outcome.report.status,
                    outcome.data.len()
                );
                assert!(
                    !outcome.data.is_empty(),
                    "expected non-empty output for {fmt:?} on 4 KB {label}"
                );
            }
        }
    }

    #[test]
    fn rejects_invalid_json_like_trailing_garbage_and_unclosed_noise() {
        for bad in [
            b"1 banana".as_slice(),
            b"{{{{ not json at all".as_slice(),
            b"{invalid}".as_slice(),
            b"null garbage".as_slice(),
        ] {
            let outcome = repair_sheet(FileFormat::Json, bad);
            assert_eq!(
                outcome.report.status,
                RepairStatus::Unrecoverable,
                "expected Unrecoverable for JSON {:?}, got {:?}",
                String::from_utf8_lossy(bad),
                outcome.report.status
            );
        }
    }

    #[test]
    fn seeded_random_inputs_are_rejected_for_csv_and_json() {
        let mut state = 0xD1B5_4A32_D192_ED03u64;
        let mut next_u64 = || {
            state ^= state << 13;
            state ^= state >> 7;
            state ^= state << 17;
            state
        };

        for fmt in [FileFormat::Csv, FileFormat::Json, FileFormat::Xml, FileFormat::Svg, FileFormat::Sqlite] {
            let mut accepted = 0usize;
            for idx in 0..3000 {
                let len = if idx % 3 == 0 {
                    1 + (next_u64() as usize % 64)
                } else {
                    65 + (next_u64() as usize % 8127)
                };
                let buf: Vec<u8> = (0..len).map(|_| (next_u64() & 0xFF) as u8).collect();
                let outcome = repair_sheet(fmt, &buf);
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
    fn preserves_non_english_utf8_and_latin1_csvs() {
        let tamil = "பொருள்,விலை,அளவு\nஆப்பிள்,120,5\nவாழை,40,12\n";
        let tamil_out = repair_sheet(FileFormat::Csv, tamil.as_bytes());
        assert_ne!(
            tamil_out.report.status,
            RepairStatus::Unrecoverable,
            "Tamil UTF-8 CSV should not be rejected, got {:?}",
            tamil_out.report.status
        );
        assert_eq!(tamil_out.report.status, RepairStatus::Healthy);

        let chinese = "姓名,城市\n张三,北京\n李四,上海\n";
        let chinese_out = repair_sheet(FileFormat::Csv, chinese.as_bytes());
        assert_ne!(
            chinese_out.report.status,
            RepairStatus::Unrecoverable,
            "Chinese UTF-8 CSV should not be rejected, got {:?}",
            chinese_out.report.status
        );
        assert_eq!(chinese_out.report.status, RepairStatus::Healthy);

        let latin1 = b"Name;City\nJos\xe9;M\xfcnchen\nRen\xe9e;Z\xfcrich\n";
        let latin1_out = repair_sheet(FileFormat::Csv, latin1);
        assert_ne!(
            latin1_out.report.status,
            RepairStatus::Unrecoverable,
            "Latin-1 CSV should not be rejected, got {:?}",
            latin1_out.report.status
        );
        let decoded = String::from_utf8(latin1_out.data).expect("repaired Latin-1 CSV should be UTF-8");
        assert!(decoded.contains("José"), "expected José in decoded output, got {decoded:?}");
        assert!(decoded.contains("München"), "expected München in decoded output, got {decoded:?}");
    }

    #[test]
    fn preserves_tamil_xml_svg_and_json() {
        let xml = "<catalog><name>அரவிந்த்</name></catalog>";
        let xml_out = repair_sheet(FileFormat::Xml, xml.as_bytes());
        assert_ne!(xml_out.report.status, RepairStatus::Unrecoverable);

        let svg = "<svg><text>வணக்கம்</text></svg>";
        let svg_out = repair_sheet(FileFormat::Svg, svg.as_bytes());
        assert_ne!(svg_out.report.status, RepairStatus::Unrecoverable);

        let json = "{\"name\":\"அரவிந்த்\",\"city\":\"சென்னை\"}";
        let json_out = repair_sheet(FileFormat::Json, json.as_bytes());
        assert_ne!(json_out.report.status, RepairStatus::Unrecoverable);
    }

    #[test]
    fn zero_page_pdf_rebuild_is_only_partially_repaired() {
        // Catalog + page tree with `/Count 0`: the xref can be rebuilt, but there is no page
        // to show, so it must not be reported as fully Repaired.
        let broken = b"%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [] /Count 0 >>\nendobj\n";
        let outcome = repair_sheet(FileFormat::Pdf, broken);
        assert_eq!(outcome.report.status, RepairStatus::PartiallyRepaired);
        assert_ne!(outcome.report.verification_status, VerificationStatus::VerifiedDecodable);
        assert!(outcome.report.issues_found.iter().any(|i| i.contains("/Count")));
    }

    #[test]
    fn encrypted_pdf_and_ai_are_not_repaired() {
        let pdf = b"%PDF-1.7\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Count 1 >>\nendobj\n3 0 obj\n<< /Filter /Standard /V 2 /R 3 >>\nendobj\ntrailer\n<< /Root 1 0 R /Encrypt 3 0 R >>\n";
        for fmt in [FileFormat::Pdf, FileFormat::Ai] {
            let outcome = repair_sheet(fmt, pdf);
            assert_eq!(outcome.report.status, RepairStatus::Unrecoverable, "{fmt:?}");
            assert!(outcome.report.notes.iter().any(|n| n.contains("password")));
            assert_eq!(outcome.data, pdf.to_vec());
        }
        // `/EncryptMetadata` alone must not trigger the encrypted path.
        assert!(!pdf_has_encrypt(b"<< /EncryptMetadata false >>"));
    }

    #[test]
    fn healthy_classic_pdf_is_verified_decodable() {
        let body = "%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R >>\nendobj\n";
        let o1 = body.find("1 0 obj").unwrap();
        let o2 = body.find("2 0 obj").unwrap();
        let o3 = body.find("3 0 obj").unwrap();
        let xref = body.len();
        let pdf = format!("{body}xref\n0 4\n0000000000 65535 f \n{o1:010} 00000 n \n{o2:010} 00000 n \n{o3:010} 00000 n \ntrailer\n<< /Size 4 /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n");
        let outcome = repair_sheet(FileFormat::Pdf, pdf.as_bytes());
        assert_eq!(outcome.report.status, RepairStatus::Healthy);
        assert_eq!(outcome.report.verification_status, VerificationStatus::VerifiedDecodable);
    }

    fn stored_entry_with_crc(name: &[u8], payload: &[u8], flags: u16) -> Vec<u8> {
        let mut e = build_local_entry(name, 0, payload);
        e[6..8].copy_from_slice(&flags.to_le_bytes());
        e[14..18].copy_from_slice(&crc32fast::hash(payload).to_le_bytes());
        e
    }

    #[test]
    fn deflated_zip_entries_are_crc_verified() {
        let payload = b"sample sample sample sample sample text";
        let deflated = miniz_oxide::deflate::compress_to_vec(payload, 6);
        let mut entry = build_local_entry(b"a.txt", 8, &deflated);
        entry[14..18].copy_from_slice(&crc32fast::hash(payload).to_le_bytes());
        entry[22..26].copy_from_slice(&(payload.len() as u32).to_le_bytes());
        let good = repair_sheet(FileFormat::Zip, &entry);
        assert_eq!(good.report.status, RepairStatus::Repaired);
        assert_eq!(good.report.verification_status, VerificationStatus::VerifiedDecodable);

        // Corrupt the declared CRC: rebuild must be downgraded.
        let mut bad = entry.clone();
        bad[14..18].copy_from_slice(&0x1234_5678u32.to_le_bytes());
        let out = repair_sheet(FileFormat::Zip, &bad);
        assert_eq!(out.report.status, RepairStatus::PartiallyRepaired);
        assert_ne!(out.report.verification_status, VerificationStatus::VerifiedDecodable);
    }

    #[test]
    fn encrypted_zip_entry_is_unrecoverable_with_note() {
        let zip = stored_entry_with_crc(b"secret.txt", b"0123456789", 0x0001);
        for fmt in [FileFormat::Zip, FileFormat::Docx, FileFormat::Epub] {
            let out = repair_sheet(fmt, &zip);
            assert_eq!(out.report.status, RepairStatus::Unrecoverable, "{fmt:?}");
            assert!(out.report.notes.iter().any(|n| n.contains("encrypted")), "{fmt:?}");
        }
    }

    #[test]
    fn plain_zip_as_docx_is_unrecoverable_but_complete_docx_is_verified() {
        let plain = stored_entry_with_crc(b"notes.txt", b"sample", 0);
        assert_eq!(repair_sheet(FileFormat::Zip, &plain).report.status, RepairStatus::Repaired);
        assert_eq!(repair_sheet(FileFormat::Docx, &plain).report.status, RepairStatus::Unrecoverable);
        assert_eq!(repair_sheet(FileFormat::Pptx, &plain).report.status, RepairStatus::Unrecoverable);

        let mut docx = Vec::new();
        docx.extend_from_slice(&stored_entry_with_crc(b"[Content_Types].xml", br#"<?xml version="1.0"?><Types></Types>"#, 0));
        docx.extend_from_slice(&stored_entry_with_crc(b"_rels/.rels", b"<Relationships></Relationships>", 0));
        docx.extend_from_slice(&stored_entry_with_crc(b"word/document.xml", b"<w:document><w:body/></w:document>", 0));
        let out = repair_sheet(FileFormat::Docx, &docx);
        assert_eq!(out.report.status, RepairStatus::Repaired);
        assert_eq!(out.report.verification_status, VerificationStatus::VerifiedDecodable);

        // Unbalanced main part: never fully Repaired.
        let mut broken = Vec::new();
        broken.extend_from_slice(&stored_entry_with_crc(b"[Content_Types].xml", b"<Types></Types>", 0));
        broken.extend_from_slice(&stored_entry_with_crc(b"_rels/.rels", b"<Relationships></Relationships>", 0));
        broken.extend_from_slice(&stored_entry_with_crc(b"word/document.xml", b"<w:document><w:body>", 0));
        assert_eq!(repair_sheet(FileFormat::Docx, &broken).report.status, RepairStatus::PartiallyRepaired);
    }

    #[test]
    fn rejects_html_pages_and_prose_in_text_formats() {
        let html = b"<!DOCTYPE html>\n<html>\n<head><title>Error</title></head>\n<body>\n<h1>404 Not Found</h1>\n</body>\n</html>\n";
        for fmt in [FileFormat::Csv, FileFormat::Json, FileFormat::Xml, FileFormat::Svg] {
            assert_eq!(repair_sheet(fmt, html).report.status, RepairStatus::Unrecoverable, "{fmt:?}");
        }
        let xml_decl_page = b"<?xml version=\"1.0\"?><error><code>404</code></error>";
        assert_eq!(repair_sheet(FileFormat::Json, xml_decl_page).report.status, RepairStatus::Unrecoverable);
        assert_eq!(repair_sheet(FileFormat::Csv, xml_decl_page).report.status, RepairStatus::Unrecoverable);
        let json_err = b"{\"error\": \"not found\", \"code\": 404}\n";
        assert_eq!(repair_sheet(FileFormat::Csv, json_err).report.status, RepairStatus::Unrecoverable);
        let prose = b"This is a short note about the sample.\nIt has a few sentences, written as plain text.\nNothing here is tabular data at all.\n";
        assert_eq!(repair_sheet(FileFormat::Csv, prose).report.status, RepairStatus::Unrecoverable);
        assert_eq!(repair_sheet(FileFormat::Json, prose).report.status, RepairStatus::Unrecoverable);
        // Legit single-column CSV still accepted.
        let single = b"item\napple\nbanana\ncherry\n";
        assert_eq!(repair_sheet(FileFormat::Csv, single).report.status, RepairStatus::Healthy);
        // Well-formed XHTML is valid XML and stays accepted as XML (not as SVG).
        let xhtml = br#"<html xmlns="http://www.w3.org/1999/xhtml"><body><p>ok</p></body></html>"#;
        assert_eq!(repair_sheet(FileFormat::Xml, xhtml).report.status, RepairStatus::Healthy);
        assert_eq!(repair_sheet(FileFormat::Svg, xhtml).report.status, RepairStatus::Unrecoverable);
    }

    #[test]
    fn valid_json_xml_svg_report_verified_decodable() {
        let json = repair_sheet(FileFormat::Json, br#"{"a":[1,2,3]}"#);
        assert_eq!(json.report.status, RepairStatus::Healthy);
        assert_eq!(json.report.verification_status, VerificationStatus::VerifiedDecodable);
        let fixed = repair_sheet(FileFormat::Json, br#"{"a":[1,2,],"#);
        assert_eq!(fixed.report.status, RepairStatus::Repaired);
        assert_eq!(fixed.report.verification_status, VerificationStatus::VerifiedDecodable);
        let svg = repair_sheet(FileFormat::Svg, br#"<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg"><rect width="1" height="1"/></svg>"#);
        assert_eq!(svg.report.status, RepairStatus::Healthy);
        assert_eq!(svg.report.verification_status, VerificationStatus::VerifiedDecodable);
    }

    /// Writes a valid, empty table-leaf B-tree header for the schema table on page 1.
    fn write_empty_schema_leaf(db: &mut [u8], page_size: usize) {
        db[100] = 0x0D;
        db[101..103].copy_from_slice(&0u16.to_be_bytes());
        db[103..105].copy_from_slice(&0u16.to_be_bytes());
        db[105..107].copy_from_slice(&((page_size % 65_536) as u16).to_be_bytes());
        db[107] = 0;
    }

    #[test]
    fn sqlite_header_with_invalid_page1_btree_is_not_repaired() {
        // Valid-looking header but page 1 has no B-tree (all zeros): header-only stub.
        let mut db = vec![0u8; 4096];
        db[0..16].copy_from_slice(SQLITE_MAGIC);
        db[16..18].copy_from_slice(&4096u16.to_be_bytes());
        db[18] = 1;
        db[19] = 1;
        db[21..24].copy_from_slice(&[64, 32, 32]);
        db[28..32].copy_from_slice(&1u32.to_be_bytes());
        db[56..60].copy_from_slice(&1u32.to_be_bytes());
        assert_eq!(repair_sheet(FileFormat::Sqlite, &db).report.status, RepairStatus::Unrecoverable);

        // Page 1 leaf with a cell pointer outside the page.
        write_empty_schema_leaf(&mut db, 4096);
        db[103..105].copy_from_slice(&1u16.to_be_bytes());
        db[105..107].copy_from_slice(&4000u16.to_be_bytes());
        db[108..110].copy_from_slice(&5000u16.to_be_bytes());
        assert_eq!(repair_sheet(FileFormat::Sqlite, &db).report.status, RepairStatus::Unrecoverable);

        // Fixing the pointer makes it Healthy.
        db[108..110].copy_from_slice(&4000u16.to_be_bytes());
        assert_eq!(repair_sheet(FileFormat::Sqlite, &db).report.status, RepairStatus::Healthy);
    }

    #[test]
    fn rejects_all_zero_zip_local_header() {
        let mut buf = vec![0x50, 0x4B, 0x03, 0x04];
        buf.resize(40, 0);
        let outcome = repair_sheet(FileFormat::Zip, &buf);
        assert_eq!(outcome.report.status, RepairStatus::Unrecoverable);
    }

    #[test]
    fn literal_pk0606_in_stored_payload_is_not_treated_as_zip64() {
        let payload = b"literal PK\x06\x06 marker inside user data";
        let name = b"note.txt";
        let crc = crc32fast::hash(payload);
        let mut zip = Vec::new();
        zip.extend_from_slice(&LOCAL_FILE_SIG);
        zip.extend_from_slice(&20u16.to_le_bytes()); // version needed
        zip.extend_from_slice(&0u16.to_le_bytes()); // flags
        zip.extend_from_slice(&0u16.to_le_bytes()); // method = store
        zip.extend_from_slice(&0u16.to_le_bytes()); // mod time
        zip.extend_from_slice(&0u16.to_le_bytes()); // mod date
        zip.extend_from_slice(&crc.to_le_bytes());
        zip.extend_from_slice(&(payload.len() as u32).to_le_bytes());
        zip.extend_from_slice(&(payload.len() as u32).to_le_bytes());
        zip.extend_from_slice(&(name.len() as u16).to_le_bytes());
        zip.extend_from_slice(&0u16.to_le_bytes());
        zip.extend_from_slice(name);
        zip.extend_from_slice(payload);
        // Truncate EOCD so repair_zip_container_structure runs past the ZIP64 guard
        let outcome = repair_sheet(FileFormat::Zip, &zip);
        assert_eq!(outcome.report.status, RepairStatus::Repaired);
        assert!(outcome.report.plain_summary.contains("1 file entry"));
    }

    #[test]
    fn pdf_name_tokens_ignore_strings_comments_and_streams() {
        let pdf = b"%PDF-1.4\n\
            1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n\
            2 0 obj\n<< /Type /Pages /Count 1 /Kids [] >>\nendobj\n\
            3 0 obj\n<< /Title (/Encrypt guide and /XRef) >>\nendobj\n\
            % this stream note\n";
        assert!(!pdf_has_encrypt(pdf));
        assert!(!pdf_has_name_token(pdf, b"/XRef"));
        let outcome = repair_sheet(FileFormat::Pdf, pdf);
        assert_ne!(outcome.report.status, RepairStatus::Unrecoverable);
        assert!(!String::from_utf8_lossy(&outcome.data).contains("endstream\nendobj\n"));
    }
}
