import Link from "next/link";
import { Bug, FileText, Heart, Mail, Shield } from "lucide-react";
import { GitHubIcon } from "@/components/GitHubIcon";
import { SUPPORT_EMAIL } from "@/config/site";
import { GITHUB_REPO_URL } from "@/lib/structuredData";

export function Footer() {
  return (
    <footer className="border-t border-zinc-200 bg-white py-10 text-sm text-zinc-600 dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-400">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-xs space-y-2">
            <p className="font-semibold text-zinc-950 dark:text-zinc-50">
              RepairAnyFile
            </p>
            <p className="inline-flex flex-wrap items-center gap-1.5 text-xs leading-relaxed">
              Built by{" "}
              <a
                href="https://aravinthkumar.in/"
                className="underline underline-offset-2 hover:text-slate-900 dark:hover:text-white"
              >
                Aravinth Kumar
              </a>{" "}
              • MIT License • 0 bytes uploaded
              <Heart className="h-3.5 w-3.5 text-rose-500" aria-hidden="true" />
            </p>
          </div>

          <nav
            aria-label="Footer"
            className="grid grid-cols-2 gap-8 text-xs font-medium sm:grid-cols-3"
          >
            <div className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-slate-200">
                Tools
              </h2>
              <ul className="space-y-1">
                <li>
                  <Link
                    href="/tools"
                    className="inline-flex min-h-[36px] items-center hover:text-slate-900 dark:hover:text-white"
                  >
                    All Browser Tools
                  </Link>
                </li>
                <li>
                  <Link
                    href="/inspect"
                    className="inline-flex min-h-[36px] items-center hover:text-slate-900 dark:hover:text-white"
                  >
                    Inspect File
                  </Link>
                </li>
                <li>
                  <Link
                    href="/tools/file-identifier"
                    className="inline-flex min-h-[36px] items-center hover:text-slate-900 dark:hover:text-white"
                  >
                    Magic Bytes ID
                  </Link>
                </li>
                <li>
                  <Link
                    href="/tools/exif-privacy"
                    className="inline-flex min-h-[36px] items-center hover:text-slate-900 dark:hover:text-white"
                  >
                    EXIF Stripper
                  </Link>
                </li>
                <li>
                  <Link
                    href="/tools/zip-salvage"
                    className="inline-flex min-h-[36px] items-center hover:text-slate-900 dark:hover:text-white"
                  >
                    ZIP Entry Extractor
                  </Link>
                </li>
                <li>
                  <Link
                    href="/benchmark"
                    className="inline-flex min-h-[36px] items-center hover:text-slate-900 dark:hover:text-white"
                  >
                    Benchmark
                  </Link>
                </li>
                <li>
                  <Link
                    href="/#supported-formats"
                    className="inline-flex min-h-[36px] items-center hover:text-slate-900 dark:hover:text-white"
                  >
                    Supported Formats
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-slate-200">
                Trust &amp; Guides
              </h2>
              <ul className="space-y-1">
                <li>
                  <Link
                    href="/guides"
                    className="inline-flex min-h-[36px] items-center hover:text-slate-900 dark:hover:text-white"
                  >
                    Tech Guides
                  </Link>
                </li>
                <li>
                  <Link
                    href="/verify"
                    className="inline-flex min-h-[36px] items-center hover:text-slate-900 dark:hover:text-white"
                  >
                    Verify Privacy
                  </Link>
                </li>
                <li>
                  <Link
                    href="/about"
                    className="inline-flex min-h-[36px] items-center hover:text-slate-900 dark:hover:text-white"
                  >
                    About
                  </Link>
                </li>
                <li>
                  <Link
                    href="/changelog"
                    className="inline-flex min-h-[36px] items-center hover:text-slate-900 dark:hover:text-white"
                  >
                    Changelog
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-slate-200">
                Legal &amp; Repo
              </h2>
              <ul className="space-y-1">
                <li>
                  <Link
                    href="/privacy"
                    className="inline-flex min-h-[36px] items-center gap-1.5 hover:text-slate-900 dark:hover:text-white"
                  >
                    <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link
                    href="/terms"
                    className="inline-flex min-h-[36px] items-center gap-1.5 hover:text-slate-900 dark:hover:text-white"
                  >
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    Terms
                  </Link>
                </li>
                <li>
                  <a
                    href={GITHUB_REPO_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[36px] items-center gap-1.5 hover:text-slate-900 dark:hover:text-white"
                  >
                    <GitHubIcon className="h-3.5 w-3.5" />
                    GitHub
                  </a>
                </li>
                <li>
                  <a
                    href={`mailto:${SUPPORT_EMAIL}`}
                    className="inline-flex min-h-[36px] items-center gap-1.5 hover:text-slate-900 dark:hover:text-white"
                  >
                    <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    Contact ({SUPPORT_EMAIL})
                  </a>
                </li>
                <li>
                  <a
                    href={`${GITHUB_REPO_URL}/issues`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[36px] items-center gap-1.5 hover:text-slate-900 dark:hover:text-white"
                  >
                    <Bug className="h-3.5 w-3.5" aria-hidden="true" />
                    Report an Issue
                  </a>
                </li>
              </ul>
            </div>
          </nav>
        </div>
      </div>
    </footer>
  );
}
