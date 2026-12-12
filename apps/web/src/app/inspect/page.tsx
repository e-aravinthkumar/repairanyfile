import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, FileSearch } from "lucide-react";
import { FileInspector } from "@/components/FileInspector";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Inspect File Structure Free (Local WASM) - RepairAnyFile",
  description:
    "Read-only browser file structure inspector for JPEG markers, PNG chunks, WebP/WAV RIFF chunks, MP4/MOV atoms, and ZIP entries.",
  path: "/inspect",
});

export default function InspectPage() {
  return (
    <>
      <Header />

      <main id="main-content" tabIndex={-1} className="flex-1 px-4 py-12 sm:px-6 focus:outline-none">
        <div className="mx-auto max-w-4xl space-y-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to RepairAnyFile
          </Link>

          <div className="flex items-center gap-3">
            <FileSearch className="h-7 w-7 text-emerald-600" aria-hidden="true" />
            <h1 className="text-3xl font-bold tracking-tight">
              File Structure Inspector
            </h1>
          </div>

          <FileInspector />
        </div>
      </main>

      <Footer />
    </>
  );
}
