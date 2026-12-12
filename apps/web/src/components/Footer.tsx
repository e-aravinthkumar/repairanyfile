import Link from "next/link";
import { Bug, FileText, Heart, Shield } from "lucide-react";
import { GITHUB_REPO_URL } from "@/lib/structuredData";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white/60 py-8 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 px-4 text-center sm:flex-row sm:px-6 sm:text-left">
        <p className="inline-flex items-center gap-1.5">
          Built by an independent developer • MIT License • 0 bytes uploaded
          <Heart className="h-4 w-4 text-rose-500" aria-hidden="true" />
        </p>
        <nav aria-label="Footer" className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium">
          <Link
            href="/about"
            className="py-1 hover:text-slate-900 dark:hover:text-white"
          >
            About
          </Link>
          <Link
            href="/verify"
            className="py-1 hover:text-slate-900 dark:hover:text-white"
          >
            Verify Privacy
          </Link>
          <Link
            href="/changelog"
            className="py-1 hover:text-slate-900 dark:hover:text-white"
          >
            Changelog
          </Link>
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
            className="inline-flex items-center gap-1 py-1 hover:text-slate-900 dark:hover:text-white"
          >
            <svg
              viewBox="0 0 24 24"
              fill="currentColor"
              className="h-3.5 w-3.5"
              aria-hidden="true"
            >
              <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
            </svg>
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
