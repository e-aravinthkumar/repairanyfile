#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT_DIR="$ROOT_DIR/apps/web/public/wasm"

if [ -f "$HOME/.cargo/env" ]; then
  # shellcheck disable=SC1091
  source "$HOME/.cargo/env"
fi

mkdir -p "$OUT_DIR"

wasm-pack build "$ROOT_DIR/crates/repair-wasm" \
  --target web \
  --release \
  --out-dir "$OUT_DIR" \
  --out-name repair_wasm

# Remove wasm-pack generated .gitignore so Next.js/Cloudflare Pages serves the built artifacts
rm -f "$OUT_DIR/.gitignore"

echo "Built WASM bundle into $OUT_DIR"
