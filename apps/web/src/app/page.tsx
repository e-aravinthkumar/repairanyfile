import Link from "next/link";
import { FileAudio, FileImage, FileSpreadsheet, Heart, Lock } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { RepairDropzone } from "@/components/RepairDropzone";
import { FORMAT_SEO_PAGES } from "@/data/formats";

export default function HomePage() {
  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-emerald-600 focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to main content
      </a>

      <header className="border-b border-slate-200 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <BrandLogo className="h-8 w-8" />
            <span className="text-lg font-bold tracking-tight">RepairAnyFile</span>
          </div>
          <nav aria-label="Primary" className="flex items-center gap-5 text-sm font-medium text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
              <Lock className="h-4 w-4" aria-hidden="true" />
              100% Local WASM
            </span>
          </nav>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1 px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-3xl text-center mb-10">
          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">
            Repair Corrupted Files Without Uploading Them
          </h1>
          <p className="mt-4 text-base text-slate-600 dark:text-slate-400 sm:text-lg">
            Free, open-source file recovery powered by Rust and WebAssembly. Your
            photos, audio recordings, and spreadsheets never leave your device.
          </p>
        </div>

        <RepairDropzone />

        <section
          aria-labelledby="supported-formats-heading"
          className="mx-auto mt-16 max-w-4xl"
        >
          <h2 id="supported-formats-heading" className="sr-only">
            Supported file categories
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <FileImage className="h-6 w-6 text-emerald-600 mb-3" aria-hidden="true" />
              <h3 className="font-semibold">Images</h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                JPEG, PNG, and WebP header, marker, and CRC32 chunk recovery.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <FileAudio className="h-6 w-6 text-emerald-600 mb-3" aria-hidden="true" />
              <h3 className="font-semibold">Audio</h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                WAV RIFF/data size repair and MP3 frame resynchronization.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <FileSpreadsheet className="h-6 w-6 text-emerald-600 mb-3" aria-hidden="true" />
              <h3 className="font-semibold">Spreadsheets</h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                XLSX ZIP/XML salvage and malformed CSV encoding cleanup.
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap justify-center gap-2">
            {FORMAT_SEO_PAGES.map((item) => (
              <Link
                key={item.slug}
                href={`/repair/${item.slug}`}
                className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:border-emerald-500 hover:text-emerald-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
              >
                Repair {item.name}
              </Link>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 py-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <p className="inline-flex items-center gap-1.5">
          Open source &amp; free forever • Powered by voluntary contributions
          <Heart className="h-4 w-4 text-rose-500" aria-hidden="true" />
        </p>
      </footer>
    </>
  );
}
