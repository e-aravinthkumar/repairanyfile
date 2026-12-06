import Link from "next/link";
import { Heart } from "lucide-react";

const GITHUB_REPO_URL = "https://github.com/e-aravinthkumar/repairanyfile";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white/60 py-8 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
        <p className="inline-flex items-center gap-1.5">
          Open source &amp; free forever • 0 bytes uploaded
          <Heart className="h-4 w-4 text-rose-500" aria-hidden="true" />
        </p>
        <nav aria-label="Footer" className="flex flex-wrap items-center gap-5 text-xs font-medium">
          <Link
            href="/privacy"
            className="hover:text-slate-900 dark:hover:text-white"
          >
            Privacy Policy
          </Link>
          <Link
            href="/terms"
            className="hover:text-slate-900 dark:hover:text-white"
          >
            Terms
          </Link>
          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-slate-900 dark:hover:text-white"
          >
            GitHub
          </a>
          <a
            href={`${GITHUB_REPO_URL}/issues`}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-slate-900 dark:hover:text-white"
          >
            Report an Issue
          </a>
        </nav>
      </div>
    </footer>
  );
}
