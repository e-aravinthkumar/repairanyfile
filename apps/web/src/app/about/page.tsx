import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Code2, Heart, Mail, ShieldCheck, Users } from "lucide-react";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { DONATION_RAILS } from "@/config/donations";
import { SUPPORT_EMAIL } from "@/config/site";
import { SUPPORTERS } from "@/data/supporters";
import { pageMetadata } from "@/lib/seo";
import { GITHUB_REPO_URL } from "@/lib/structuredData";

export const metadata: Metadata = pageMetadata({
  title: "About & Maintainer - RepairAnyFile",
  description:
    "Learn about RepairAnyFile, its independent maintainer, MIT open-source license, and why client-side WebAssembly file repair stays 100% free.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <>
      <Header />

      <main id="main-content" tabIndex={-1} className="flex-1 px-4 py-8 sm:px-6 sm:py-12 focus:outline-none">
        <article className="mx-auto max-w-3xl space-y-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to RepairAnyFile
          </Link>

          <div className="flex items-center gap-3">
            <ShieldCheck className="h-7 w-7 shrink-0 text-emerald-600" aria-hidden="true" />
            <h1 className="text-3xl font-bold tracking-tight">
              About RepairAnyFile
            </h1>
          </div>

          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Why RepairAnyFile Exists
            </h2>
            <p>
              Most online file-repair tools force you to upload private photos,
              recordings, or documents to a remote server—and then charge per
              file or cap sizes. RepairAnyFile runs its Rust recovery engine
              inside your browser via WebAssembly so there are no upload queues,
              no server storage costs, and no file-size paywalls.
            </p>
          </section>

          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Maintainer &amp; Open-Source License
            </h2>
            <p>
              Built and maintained by an independent developer (Aravinth Kumar).
              All Rust crates and web app source code are open-source under the{" "}
              <a
                href={`${GITHUB_REPO_URL}/blob/main/LICENSE`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-emerald-700 underline hover:text-emerald-800 dark:text-emerald-400"
              >
                MIT License
              </a>
              .
            </p>
            <div className="flex flex-wrap gap-4 pt-2 text-xs">
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-medium text-slate-700 hover:text-emerald-700 dark:text-slate-200"
              >
                <Code2 className="h-4 w-4" aria-hidden="true" />
                GitHub Repository
              </a>
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="inline-flex items-center gap-1.5 font-medium text-slate-700 hover:text-emerald-700 dark:text-slate-200"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
                {SUPPORT_EMAIL}
              </a>
            </div>
          </section>

          <section
            id="supporters"
            className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
          >
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Contributors &amp; Sponsors
              </h2>
            </div>

            {SUPPORTERS.length > 0 ? (
              <ul className="grid gap-3 pt-1 sm:grid-cols-2">
                {SUPPORTERS.map((person) => (
                  <li
                    key={`${person.role}-${person.name}`}
                    className="flex items-start justify-between gap-3 rounded-xl border border-zinc-200 bg-zinc-50/70 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-950/60"
                  >
                    <div className="min-w-0">
                      {person.url ? (
                        <a
                          href={person.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-zinc-950 underline decoration-emerald-500/40 underline-offset-2 hover:text-emerald-700 dark:text-zinc-50 dark:hover:text-emerald-400"
                        >
                          {person.name}
                        </a>
                      ) : (
                        <p className="font-semibold text-zinc-950 dark:text-zinc-50">
                          {person.name}
                        </p>
                      )}
                      {person.note && (
                        <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400">
                          {person.note}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                      {person.role}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p>
                Opted-in sponsors and open-source contributors who help keep
                RepairAnyFile free and ad-free are listed here. If you tip via
                Razorpay or GitHub Sponsors and include your public name or
                GitHub handle, we&rsquo;ll add you here with your permission.
              </p>
            )}

            <div className="flex flex-wrap gap-3 pt-2 text-xs">
              {DONATION_RAILS.map((rail) => (
                <a
                  key={rail.id}
                  href={rail.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 font-medium text-zinc-800 transition-colors hover:border-emerald-500 hover:text-emerald-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-emerald-500 dark:hover:text-emerald-400"
                >
                  <Heart className="h-3.5 w-3.5 text-rose-500/80" aria-hidden="true" />
                  {rail.label}
                </a>
              ))}
              <a
                href={`${GITHUB_REPO_URL}/graphs/contributors`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 font-medium text-zinc-800 transition-colors hover:border-emerald-500 hover:text-emerald-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-emerald-500 dark:hover:text-emerald-400"
              >
                <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                GitHub Contributors
              </a>
            </div>
          </section>

          <nav aria-label="Related trust and legal pages" className="flex flex-wrap gap-3 pt-2 text-xs text-slate-600 dark:text-slate-400">
            <Link href="/verify" className="font-medium hover:text-emerald-700 hover:underline dark:hover:text-emerald-400">
              Verify 0 Bytes Uploaded
            </Link>
            <span aria-hidden="true">•</span>
            <Link href="/privacy" className="font-medium hover:text-emerald-700 hover:underline dark:hover:text-emerald-400">
              Privacy Policy
            </Link>
            <span aria-hidden="true">•</span>
            <Link href="/terms" className="font-medium hover:text-emerald-700 hover:underline dark:hover:text-emerald-400">
              Terms of Use
            </Link>
          </nav>
        </article>
      </main>

      <Footer />
    </>
  );
}
