# RepairAnyFile — Brand & Logo Usage Guide

Unified brand kit built around the **Mended Page** mark (Concept A): a solid emerald rounded square (`#059669`) housing a crisp white folded page with a negative-space 45° checkmark cut and mint corner flap (`#A7F3D0`).

Every SVG, PNG, favicon, app icon, and Open Graph image in this kit is generated from the **same master geometry** so every page on `repairanyfile.com` stays 100% consistent.

---

## 1. Colour Palette

| Role | Name | Hex | RGB | Usage |
| :--- | :--- | :--- | :--- | :--- |
| Primary Brand | Emerald 600 | `#059669` | `5, 150, 105` | Icon tile fill, primary brand mark, buttons, `theme_color` |
| Accent Highlight | Mint 200 | `#A7F3D0` | `167, 243, 208` | Folded corner flap inside the emerald tile |
| Light Accent | Emerald 400 | `#34D399` | `52, 211, 153` | Dark-mode headline accent / highlights |
| Page White | Pure White | `#FFFFFF` | `255, 255, 255` | Page mark inside emerald tile, light canvas |
| Dark Text | Zinc 950 | `#09090B` | `9, 9, 11` | `RepairAnyFile` wordmark on light backgrounds |
| Dark Surface | Obsidian | `#0B0F0E` | `11, 15, 14` | Dark-mode canvas, `background_color` |
| Light Text | Zinc 50 | `#FAFAFA` | `250, 250, 250` | `RepairAnyFile` wordmark on dark backgrounds |

---

## 2. File Inventory

### `svg/` (Vector Masters)
- `logo-mark.svg` — **Primary mark** (emerald `#059669` rounded box, white page, mint corner flap). Use everywhere: navbar, footer, docs, badges.
- `logo-mark-standalone.svg` — Mark without container box (for subtle watermarks or inline icons).
- `logo-mark-black.svg` / `logo-mark-white.svg` — Single-colour monochrome variants for print or flat overlays.
- `logo-light-transparent.svg` / `logo-dark-transparent.svg` — Horizontal lockups on transparent background.
- `logo-light.svg` / `logo-dark.svg` — Horizontal lockups on solid `#FFFFFF` / `#0B0F0E` cards.

### `png/` (Raster Exports)
- `logo-mark-1024.png` — 1024×1024 transparent PNG
- `logo-mark-standalone-512.png` — 512×512 transparent PNG
- `logo-light-transparent.png` / `logo-dark-transparent.png` — 1200×307 transparent lockups
- `logo-light.png` / `logo-dark.png` — 1200×373 solid lockups

### `web-icons/` (Drop into `/public` on your site)
- `favicon.svg` — Tightly framed, razor-sharp SVG favicon
- `favicon.ico` — Multi-resolution ICO (`16×16`, `32×32`, `48×48`)
- `apple-touch-icon.png` — `180×180` opaque `#059669` background (iOS-ready)
- `icon-192.png` / `icon-512.png` — PWA / Android icons
- `site.webmanifest` — Web App Manifest (`theme_color: #059669`)
- `og-image.png` — `1200×630` Open Graph / social preview card

---

## 3. Drop-In HTML Snippets

### `<head>` Icons & Social Meta
```html
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<meta name="theme-color" content="#059669">

<meta property="og:image" content="https://repairanyfile.com/og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="https://repairanyfile.com/og-image.png">
```

### Navbar Logo (Recommended: Mark SVG + Real Site Text)
Keeping `RepairAnyFile` as real HTML text in your navbar guarantees crisp rendering with your site's loaded webfont (`Inter` or system sans) and zero font-fallback drift:

```html
<a href="/" style="display:inline-flex;align-items:center;gap:10px;text-decoration:none;">
  <img src="/logo-mark.svg" alt="" width="32" height="32" style="display:block;">
  <span style="font-family:Inter,system-ui,sans-serif;font-weight:700;font-size:18px;letter-spacing:-0.025em;color:currentColor;">
    RepairAnyFile
  </span>
</a>
```

---

## 4. Clear Space & Sizing Rules
- **Clear space:** Maintain at least `25%` of the icon width around all sides of `logo-mark.svg`.
- **Minimum size:** `16×16 px` for `favicon.svg` / `favicon.ico`; `24×24 px` for UI navbar usage.
- **Do not:** recolour the emerald box outside the palette, stretch/skew the mark, add drop shadows behind the mark, or mix back in the old dark-slate favicon.

> **Typography note:** The horizontal lockup SVGs (`logo-light*.svg`, `logo-dark*.svg`) use live `<text font-family="Inter, 'Helvetica Neue', Arial, sans-serif">` matching your original files. For print/press kits where Inter may not be installed, use the PNG lockups or convert the text to outlines in Figma/Inkscape.
