# Real-world benchmark files

Small damaged files from the Open Preservation Foundation format-corpus
(https://github.com/openpreserve/format-corpus), used as honest benchmark cases
in `examples/benchmark.rs`. Files are renamed with an `opf-` prefix.

| File | Source path | What is wrong | License |
| --- | --- | --- | --- |
| `opf-corruptionOneByteMissing.pdf` | `pdfCabinetOfHorrors/corruptionOneByteMissing.pdf` | One byte missing from the comment line after the header, so every xref offset is off by one | CC0 (folder readme) |
| `opf-PDF-HUL-137-appledouble.pdf` | `jhove-errors/PDF-HUL-137/124307818233765780864869607481066113457.pdf` | Not a PDF at all: a 213-byte macOS AppleDouble (`._`) metadata stub with a `.pdf` name | CC0 (corpus default) |
| `opf-XML-HUL-1-monitors.xml` | `jhove-errors/XML-HUL-1/monitors.xml` | A second UTF-8 BOM between the XML declaration and the root element, so the file is not well-formed | CC0 (corpus default) |

The corpus README states: "All items are CC0 licenced unless otherwise stated."
