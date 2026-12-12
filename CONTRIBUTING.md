# Contributing to RepairAnyFile

Thanks for helping! Small, focused PRs are easiest to review.

## Before you start

- For a new format or a bigger change, open an issue first so we can agree on the approach.
- **Never attach a real user file** to an issue or PR. Describe the error message, the app that produced the file, and the file size. If you need a sample, make a synthetic broken file and add it under a test fixture.

## Setup

```bash
cargo test --workspace
./scripts/build-wasm.sh
cd apps/web && npm ci && npm run dev
```

## Before opening a PR

Run all of these. CI runs the same checks:

```bash
cargo test --workspace
cd apps/web
npm test
npm run lint
npm run build
npm run check:seo
```

## Guidelines

- Repairs must be honest: never invent content, and label partial results as **Partial Recovery**.
- Everything must run client-side. No network calls with file data, ever.
- Keep site copy accurate to what the Rust engine actually does.
- Add a Rust unit test for every new repair path.
- Use clear commit messages, e.g. `feat(video): ...`, `fix(pdf): ...`.

By contributing, you agree your contribution is licensed under the MIT License.
