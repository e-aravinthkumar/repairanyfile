# RepairAnyFile — Design System & Taste Guide (`DESIGN.md`)

> Purpose: Preserve the **Precision Utility Workbench** aesthetic of `repairanyfile.com` as new formats, tools, and guides are added. Every token, component pattern, and constraint below is grounded in the live codebase.

---

## 1. Design Philosophy

RepairAnyFile should feel like a **calm, tactile, trustworthy desktop workbench running in the browser** — closer to an instrument panel or engineering notebook than a marketing SaaS landing page.

Core principles:
1. **Honest utility over hype.** Show real proof (engine name, WASM version, hex bytes, byte offsets, CRC32 verdicts, "0 bytes uploaded") instead of vague marketing claims.
2. **Tactile precision.** Crisp hairlines, small radii (`4px–6px` on cards/tiles), hard offset shadows (`press-card`), and high-contrast borders give interactive elements a physical, machined feel.
3. **Calm density.** Generous breathing room around primary dropzones and headings, paired with compact monospace metadata strips where technical users want facts fast.
4. **Local-first trust cues.** Emerald is reserved for verified local execution, healthy verdicts, and primary actions. Amber warns about partial scans, mismatches, or caveats. Rose flags unrecoverable corruption or removed bytes.
5. **Respect user preferences.** Every surface works natively in light and dark mode, respects `prefers-reduced-motion`, and avoids layout shifts (CLS).

---

## 2. Color System

Defined in [`apps/web/src/app/globals.css`](apps/web/src/app/globals.css) and synced with `viewport.themeColor` in [`apps/web/src/app/layout.tsx`](apps/web/src/app/layout.tsx).

### Neutrals (Zinc-based)
| Token / Role | Light Mode | Dark Mode | Usage |
| :--- | :--- | :--- | :--- |
| `--background` | `#FAFAFA` | `#09090B` | Page canvas, `viewport.themeColor`, header bar |
| `--surface` | `#FFFFFF` | `#111113` | Cards, panels, dropzones, `InspectionTag` |
| `--border-hairline` | `#E4E4E7` | `#27272A` | Subtle dividers, shell borders, table rules |
| Card border (`press-card`) | `#D4D4D8` | `#3F3F46` | Tactile card resting outline |
| `--foreground` | `#09090B` | `#FAFAFA` | Headings, primary copy |
| `--muted-foreground` | `#52525B` | `#A1A1AA` | Supporting copy, metadata, captions |

### Brand & Semantic Accents
| Token / Color | Hex | Usage |
| :--- | :--- | :--- |
| Brand Emerald (Logo tile) | `#059669` | `BrandLogo` background, `icon.svg` |
| Brand Mint (Logo flap) | `#A7F3D0` | `BrandLogo` folded corner accent only |
| `--accent-emerald` | `#10B981` | Local-verified stripes, healthy status, active indicators |
| Primary CTA Button | `emerald-700` / `emerald-800` hover | High-contrast white-text action buttons (`Repair`, `Download`) |
| `--accent-amber` | `#F59E0B` | Partial scans, extension mismatches, digital signature warnings |
| `--accent-rose` | `#EF4444` | Unrecoverable verdicts, errors, removed hex diff bytes |
| `--accent-blue` | `#2563EB` | Subtle secondary radial hero glow, informational tones |

### Tone Pairing (`IconTile`)
- **Light mode:** soft pastel fill (`*-200`) with deep ink (`*-950` / `zinc-900`) inside a `2px solid zinc-900` frame.
- **Dark mode:** crisp vivid fill (`*-400`) with `#09090B` (`zinc-950`) ink inside a `2px solid zinc-950` frame.
- Allowed tones: `emerald`, `blue`, `amber`, `zinc`.

---

## 3. Typography

Self-hosted via `@fontsource` (zero Google Fonts runtime requests, privacy-first, no FOIT/CLS surprises):
- **Sans (`--font-sans`):** `"IBM Plex Sans"`, latin weights `400, 500, 600, 700` — headings, body copy, labels, navigation.
- **Mono (`--font-mono`):** `"IBM Plex Mono"`, latin weights `400, 500, 600, 700` — hex bytes, byte offsets, engine names, WASM versions, timestamps, keyboard shortcuts (`⌘K` / `Ctrl K`), `InspectionTag` labels, sidebar counts.

**Usage rules:**
- Never put full paragraphs of marketing copy in monospace.
- Use `uppercase tracking-wider` on compact mono labels (`10px–11px`) inside tags, table headers, and proof cards.
- Use `break-all` or `truncate` on user filenames and hex strings so long inputs never blow out mobile layouts.

---

## 4. Brand Mark ("Mended Page")

Source of truth: [`apps/web/src/components/BrandLogo.tsx`](apps/web/src/components/BrandLogo.tsx) (mirrors `apps/web/src/app/icon.svg`).

- Rounded-square container: `viewBox="0 0 256 256"`, `rx="56"`, fill `#059669`.
- Inner white folded page (`#FFFFFF`, `fillRule="evenodd"`) scaled to `0.76` centered inside the tile, with a negative-space checkmark cut cleanly through the page body.
- Folded corner flap in mint `#A7F3D0`.
- **Keep it intact:** Do not add drop shadows, gradients, outlines, or extra badges to the logo mark. Pair it with normal UI text (`RepairAnyFile`) in the header/sidebar rather than baking a wordmark into the SVG.

---

## 5. Atmosphere & Surfaces

Subtle background textures live in `globals.css` and are used sparingly (primarily hero / workbench headers):
- **`.bg-dot-grid`:** `1px` radial dots at `22px × 22px` spacing (`rgb(161 161 170 / 0.28)` light, `0.16` dark).
- **`.bg-hero-glow`:** layered soft radial gradients of emerald (`0.12` light / `0.14` dark) and blue (`0.08` light / `0.10` dark).

Avoid heavy glassmorphism, neon glows, or full-page animated backgrounds.

---

## 6. Signature UI Patterns

### Tactile Card (`.press-card`)
Defined as a single Tailwind `@utility` in `globals.css` so hub cards stay consistent:
- `border-radius: 6px`, `1px solid` border (`#D4D4D8` light / `#3F3F46` dark).
- Resting hard shadow: `2px 2px 0 0 #18181B` (dark: `#3F3F46`).
- Hover: shifts `translate(-1px, -1px)`, shadow grows to `3px 3px 0 0`, border darkens.
- Active: presses in `translate(2px, 2px)`, shadow collapses to `none`.
- Respects `prefers-reduced-motion: reduce` (disables transition and transform).

### `IconTile`
Solid `2px`-bordered square (`6px` radius) with `Lucide` icon at `strokeWidth={2.25}`. Tilts `-6deg` on parent `.group:hover` (guarded with `motion-safe:`). Sizes: `sm` (`32px`) and `md` (`40px`).

### `InspectionTag`
The signature trust card (`border-l-4 border-l-emerald-500`) used on repair and tool pages to display:
- Mono header: `INSPECTION TAG · VERIFIED LOCALLY` + `Verify in DevTools →` link.
- 3-column `<dl>` proof grid: `Engine`, `Suite Updated`, `Execution` (`Local WASM`).

### Hex / Terminal Panels
For binary magic bytes, hex diffs, and command snippets:
- Always dark (`bg-slate-950`) regardless of theme, with crisp monospace text (`text-emerald-300` for valid/after, `text-rose-200` for before/removed, `text-slate-400` for ASCII).

### Shell & Navigation (`WorkbenchShell`)
- Persistent collapsible left sidebar (state stored in `raf_sidebar_open_v1`), mobile slide-over drawer.
- Keyboard-first `CommandPalette` (`⌘K` on macOS/iOS, `Ctrl K` elsewhere).
- Theme initialized synchronously via inline `THEME_INIT_SCRIPT` reading `raf_theme` to prevent flash of wrong theme.
- Visible `Skip to main content` link targeting `#main-content` with high-contrast focus ring.

---

## 7. Motion & Animation

All animations are GPU-composited (`transform`, `opacity`, `stroke-dashoffset`) and disabled under `prefers-reduced-motion: reduce`:
- **`.animate-scanner-sweep`:** `1.35s cubic-bezier(0.4, 0, 0.2, 1) infinite` horizontal scan bar for active processing states.
- **`.animate-svg-flow` / `.animate-svg-flow-slow`:** dashed SVG connector flow (`1.2s` / `2.6s linear infinite`) for trust diagrams.
- **Native `<dialog>`:** `opacity` + subtle `scale(0.95) → 1` using `@starting-style` and `transition-behavior: allow-discrete` (`0.25s ease-out`), backdrop fading to `rgb(9 9 11 / 0.65)`.

Do not add gratuitous scroll-jacking, bouncing badges, or continuous idle motion on text/buttons.

---

## 8. Accessibility, Responsive & Performance Rules

- **Touch targets:** Keep primary interactive buttons at `min-h-[44px]` (secondary compact buttons `min-h-[38px]`–`40px`).
- **Live regions & alerts:** Use `aria-live="polite"` for async completion announcements and `role="alert"` on privacy/truncation/security warning banners.
- **File downloads:** Always revoke object URLs with a short delay (`window.setTimeout(() => URL.revokeObjectURL(url), 1000)`) so Safari doesn't produce 0-byte downloads.
- **Zero-CLS discipline:** **Do not** add `content-visibility: auto` with fixed `contain-intrinsic-size` on major sections above/around `#supported-formats` — this previously caused real-user CLS shifts up to `0.54` in Cloudflare RUM.
- **Icons:** Use `lucide-react` exclusively for UI icons (`aria-hidden="true"` when decorative). Keep SVG brand marks and diagrams self-contained with explicit `viewBox`.

---

## 9. Quick Do / Don't Checklist

**Do:**
- Reuse `press-card`, `IconTile`, `InspectionTag`, and `ToolDropzone` instead of inventing one-off card styles.
- Pair `IBM Plex Sans` headings/prose with `IBM Plex Mono` technical proof values.
- Use emerald for local verification & healthy outcomes, amber for partial/caveat warnings, rose for errors/unrecoverable files.
- Keep the intentional thick semantic accent bars (`border-t-4 border-t-emerald-500` / `border-t-amber-500` on comparison cards, `border-l-4 border-l-emerald-500` on `InspectionTag` and provenance callouts) — they are part of the workbench identity, not defects to replace with plain full borders.
- Test new UI in both light and dark modes, narrow mobile widths, and with reduced motion enabled.

**Don't:**
- Don't replace the `#FAFAFA` / `#09090B` zinc workbench palette with saturated gradients or generic indigo/purple SaaS themes.
- Don't soften `press-card` into blurry glassmorphic drop shadows (`shadow-xl backdrop-blur`).
- Don't hide caveats (e.g., partial scans, digital signature warnings, unrecoverable verdicts) behind reassuring green badges.
- Don't load external web fonts or third-party UI scripts at runtime.
