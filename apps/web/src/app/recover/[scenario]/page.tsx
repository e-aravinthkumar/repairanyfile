import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  LifeBuoy,
  Wrench,
  XCircle,
} from "lucide-react";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { JsonLd } from "@/components/JsonLd";
import { RepairDropzone } from "@/components/RepairDropzone";
import { FORMAT_SEO_PAGES } from "@/data/formats";
import { RECOVERY_SCENARIOS } from "@/data/recoveryScenarios";
import { isSampleKind } from "@/lib/sampleKinds";
import { pageMetadata } from "@/lib/seo";
import { breadcrumbList, faqPage } from "@/lib/structuredData";
import { renderInlineCode } from "@/lib/inlineCode";

export function generateStaticParams() {
  return RECOVERY_SCENARIOS.map((item) => ({ scenario: item.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ scenario: string }>;
}): Promise<Metadata> {
  const { scenario } = await params;
  const entry = RECOVERY_SCENARIOS.find((item) => item.slug === scenario);
  if (!entry) return {};
  return pageMetadata({
    title: entry.metaTitle,
    description: entry.metaDescription,
    path: `/recover/${entry.slug}`,
    type: "article",
  });
}

export default async function RecoverScenarioPage({
  params,
}: {
  params: Promise<{ scenario: string }>;
}) {
  const { scenario } = await params;
  const entry = RECOVERY_SCENARIOS.find((item) => item.slug === scenario);
  if (!entry) notFound();

  const relatedFormats = FORMAT_SEO_PAGES.filter((f) =>
    entry.recommendedFormats.includes(f.slug),
  );
  const otherScenarios = RECOVERY_SCENARIOS.filter((s) => s.slug !== entry.slug).slice(0, 4);

  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      breadcrumbList([
        { name: "Home", path: "/" },
        { name: "Recovery Scenarios", path: `/recover/${entry.slug}` },
      ]),
      faqPage(entry.faqs),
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
        <div className="mx-auto max-w-4xl space-y-10">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400"
          >
            <Link href="/" className="hover:text-emerald-700 hover:underline dark:hover:text-emerald-300">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span aria-current="page" className="font-medium text-slate-900 dark:text-white">
              {entry.headline}
            </span>
          </nav>

          <header className="space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/60 dark:text-emerald-300">
              <LifeBuoy className="h-3.5 w-3.5" aria-hidden="true" />
              Local Recovery Workflow • 0 Bytes Uploaded
            </span>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
              {entry.headline}
            </h1>
            <p className="rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 text-sm text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
              <strong>Scenario:</strong> {renderInlineCode(entry.situation)}
            </p>
          </header>

          <RepairDropzone
            defaultSample={
              isSampleKind(entry.primaryFormatSlug) ? entry.primaryFormatSlug : undefined
            }
          />

          <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {entry.recommendedTool.label}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {renderInlineCode(entry.recommendedTool.description)}
              </p>
            </div>
            <Link
              href={entry.recommendedTool.href}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-800 hover:border-emerald-500 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
              Open Tool
            </Link>
          </section>

          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Why Files Break in This Scenario
            </h2>
            <p>{renderInlineCode(entry.intro)}</p>
            <p className="font-medium text-slate-900 dark:text-white">
              How RepairAnyFile handles it: {renderInlineCode(entry.howWeFixIt)}
            </p>
          </section>

          <section className="grid gap-6 md:grid-cols-2">
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                <AlertCircle className="h-4 w-4 text-amber-600" aria-hidden="true" />
                Common Causes
              </h2>
              <ul className="list-disc space-y-2 pl-5 text-sm text-slate-700 dark:text-slate-300">
                {entry.causes.map((cause) => (
                  <li key={cause}>{renderInlineCode(cause)}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-3 rounded-2xl border border-rose-200 bg-rose-50/50 p-6 dark:border-rose-900/50 dark:bg-rose-950/20">
              <h2 className="flex items-center gap-2 text-base font-bold text-rose-900 dark:text-rose-200">
                <XCircle className="h-4 w-4 text-rose-600" aria-hidden="true" />
                Honest Recovery Limits
              </h2>
              <ul className="list-disc space-y-2 pl-5 text-sm text-rose-900/90 dark:text-rose-200/90">
                {entry.cannotRecover.map((limit) => (
                  <li key={limit}>{renderInlineCode(limit)}</li>
                ))}
              </ul>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              Step-by-Step Recovery
            </h2>
            <ol className="space-y-3">
              {entry.steps.map((step, i) => (
                <li
                  key={step.title}
                  className="flex gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    {i + 1}
                  </span>
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {renderInlineCode(step.title)}
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {renderInlineCode(step.detail)}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {relatedFormats.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Supported Format Repair Tools
              </h2>
              <div className="flex flex-wrap gap-2">
                {relatedFormats.map((fmt) => (
                  <Link
                    key={fmt.slug}
                    href={`/repair/${fmt.slug}`}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:border-emerald-500 hover:text-emerald-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    Repair {fmt.name}
                  </Link>
                ))}
              </div>
            </section>
          )}

          <section className="space-y-3">
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              Frequently Asked Questions
            </h2>
            <div className="space-y-2">
              {entry.faqs.map((item) => (
                <details
                  key={item.question}
                  className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                >
                  <summary className="cursor-pointer list-none font-semibold text-slate-900 marker:hidden dark:text-white">
                    {renderInlineCode(item.question)}
                  </summary>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {renderInlineCode(item.answer)}
                  </p>
                </details>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Other Recovery Scenarios
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {otherScenarios.map((other) => (
                <Link
                  key={other.slug}
                  href={`/recover/${other.slug}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-4 text-xs font-semibold text-slate-800 hover:border-emerald-500 hover:text-emerald-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                >
                  <span>{other.headline}</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </>
  );
}
