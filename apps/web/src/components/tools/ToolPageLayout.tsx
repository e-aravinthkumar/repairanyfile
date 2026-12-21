import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, ChevronRight, Lock } from "lucide-react";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { InspectionTag } from "@/components/InspectionTag";
import { JsonLd } from "@/components/JsonLd";
import { PageWorkspaceActions } from "@/components/PageWorkspaceActions";
import {
  absoluteUrl,
  breadcrumbList,
  faqPage,
  SITE_NAME,
} from "@/lib/structuredData";

interface ToolPageLayoutProps {
  title: string;
  subtitle: string;
  path: string;
  howItWorks?: { heading: string; body: string }[];
  faqs: { question: string; answer: string }[];
  children: ReactNode;
}

/** Shared server layout for /tools/* pages with BreadcrumbList, SoftwareApplication, and FAQPage JSON-LD. */
export function ToolPageLayout({
  title,
  subtitle,
  path,
  howItWorks,
  faqs,
  children,
}: ToolPageLayoutProps) {
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      breadcrumbList([
        { name: "Home", path: "/" },
        { name: "Tools", path: "/tools" },
        { name: title, path },
      ]),
      {
        "@type": "SoftwareApplication",
        name: `${title} - ${SITE_NAME}`,
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Any (WebAssembly Browser)",
        url: absoluteUrl(path),
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      },
      faqPage(faqs),
    ],
  };

  return (
    <>
      <JsonLd data={schema} />
      <Header />

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 px-4 py-8 sm:px-6 sm:py-12 focus:outline-none"
      >
        <div className="mx-auto max-w-4xl space-y-8">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400"
          >
            <Link href="/" className="hover:text-emerald-700 hover:underline dark:hover:text-emerald-300">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <Link href="/tools" className="hover:text-emerald-700 hover:underline dark:hover:text-emerald-300">
              Tools
            </Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span aria-current="page" className="font-medium text-slate-900 dark:text-white">
              {title}
            </span>
          </nav>

          <header className="space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/60 dark:text-emerald-300">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              100% Local WebAssembly • 0 Bytes Uploaded
            </span>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
              {title}
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
              {subtitle}
            </p>
            <PageWorkspaceActions
              entry={{
                href: path,
                title,
                kind: "tool",
                category: "Browser Tools",
              }}
              parentHref="/tools"
              parentLabel="All tools"
            />
          </header>

          <InspectionTag engine="Browser / WASM" modeLabel="Offline Ready" />

          {children}

          {howItWorks && howItWorks.length > 0 && (
            <section
              className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-[#111113]"
              aria-labelledby="tool-how-heading"
            >
              <h2
                id="tool-how-heading"
                className="text-xl font-bold tracking-tight text-slate-900 dark:text-white"
              >
                How It Works
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {howItWorks.map((item) => (
                  <div
                    key={item.heading}
                    className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/40"
                  >
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {item.heading}
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {item.body}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="space-y-3" aria-labelledby="tool-faq-heading">
            <h2
              id="tool-faq-heading"
              className="text-xl font-bold tracking-tight text-slate-900 dark:text-white"
            >
              Frequently Asked Questions
            </h2>
            <div className="space-y-2">
              {faqs.map((item) => (
                <details
                  key={item.question}
                  className="group rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-[#111113]"
                >
                  <summary className="cursor-pointer list-none font-semibold text-slate-900 marker:hidden dark:text-white">
                    {item.question}
                  </summary>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {item.answer}
                  </p>
                </details>
              ))}
            </div>
          </section>

          <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 dark:border-emerald-900/50 dark:bg-emerald-950/30">
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Need full structural file repair?
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Repair corrupted photos, videos, audio, PDFs, Office documents, and archives locally.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/tools"
                className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                All Browser Tools
              </Link>
              <Link
                href="/"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                Open File Repair
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </>
  );
}
