import Link from "next/link";
import { Bug, FileText, Heart, Shield } from "lucide-react";

const GITHUB_REPO_URL = "https://github.com/e-aravinthkumar/repairanyfile";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white/60 py-8 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 px-4 text-center sm:flex-row sm:px-6 sm:text-left">
        <p className="inline-flex items-center gap-1.5">
          Open source &amp; free forever • 0 bytes uploaded
          <Heart className="h-4 w-4 text-rose-500" aria-hidden="true" />
        </p>
        <nav aria-label="Footer" className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium">
          <Link
            href="/privacy"
            className="inline-flex items-center gap-1 py-1 hover:text-slate-900 dark:hover:text-white"
          >
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            Privacy Policy
          </Link>
          <Link
            href="/terms"
            className="inline-flex items-center gap-1 py-1 hover:text-slate-900 dark:hover:text-white"
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            Terms
          </Link>
          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="py-1 hover:text-slate-900 dark:hover:text-white"
          >
            GitHub
          </a>
          <a
            href={`${GITHUB_REPO_URL}/issues`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 py-1 hover:text-slate-900 dark:hover:text-white"
          >
            <Bug className="h-3.5 w-3.5" aria-hidden="true" />
            Report an Issue
          </a>
        </nav>
      </div>
    </footer>
  );
}
