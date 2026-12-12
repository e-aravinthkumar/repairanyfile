import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  XCircle,
} from "lucide-react";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { JsonLd } from "@/components/JsonLd";
import { RepairDropzone } from "@/components/RepairDropzone";
import { fixGuidesForFormat } from "@/data/fixGuides";
import { FORMAT_SEO_PAGES } from "@/data/formats";
import { isSampleKind } from "@/lib/sampleKinds";
import { pageMetadata } from "@/lib/seo";
import { breadcrumbList, faqPage } from "@/lib/structuredData";

function renderInlineCode(text: string): React.ReactNode {
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, i) =>
    part.startsWith("`") && part.endsWith("`") && part.length > 2 ? (
      <code
        key={i}
        className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[0.85em] text-slate-800 dark:bg-slate-800 dark:text-slate-200"
      >
        {part.slice(1, -1)}
      </code>
    ) : (
      part
    ),
  );
}

export function generateStaticParams() {
  return FORMAT_SEO_PAGES.map((item) => ({ format: item.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ format: string }>;
}): Promise<Metadata> {
  const { format } = await params;
  const entry = FORMAT_SEO_PAGES.find((item) => item.slug === format);
  if (!entry) return {};
  return pageMetadata({
    title: entry.metaTitle,
    description: entry.metaDescription,
    path: `/repair/${entry.slug}`,
  });
}

export default async function RepairFormatPage({
  params,
}: {
  params: Promise<{ format: string }>;
}) {
  const { format } = await params;
  const entry = FORMAT_SEO_PAGES.find((item) => item.slug === format);
  if (!entry) notFound();

  const relatedIssues = fixGuidesForFormat(entry.slug);
  const siblingFormats = FORMAT_SEO_PAGES.filter(
    (item) => item.category === entry.category && item.slug !== entry.slug,
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: `RepairAnyFile ${entry.name} Repair`,
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Any",
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
        description: entry.metaDescription,
      },
      faqPage(entry.faqs),
      breadcrumbList([
        { name: "Home", path: "/" },
        { name: "Formats", path: "/#supported-formats" },
        { name: `${entry.name} repair`, path: `/repair/${entry.slug}` },
      ]),
    ],
  };

  return (
    <>
      <JsonLd data={jsonLd} />

      <Header />

      <main id="main-content" tabIndex={-1} className="flex-1 px-4 py-10 sm:px-6 focus:outline-none">
        <div className="mx-auto max-w-3xl">
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
              <li>
                <Link
                  href="/"
                  className="hover:text-slate-900 dark:hover:text-white"
                >
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link
                  href="/#supported-formats"
                  className="hover:text-slate-900 dark:hover:text-white"
                >
                  Formats
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="text-slate-700 dark:text-slate-300">
                {entry.name} repair
              </li>
            </ol>
          </nav>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
              {entry.category}
            </span>
            {entry.extensions.map((ext) => (
              <span
                key={ext}
                className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 font-mono text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
              >
                {ext}
              </span>
            ))}
          </div>

          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            {entry.headline}
          </h1>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
            {entry.summary}
          </p>
          {relatedIssues.length > 0 && (
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
              Seeing a specific error?{" "}
              {relatedIssues.map((issue, index) => (
                <span key={issue.slug}>
                  {index > 0 && " · "}
                  <Link
                    href={`/fix/${issue.slug}`}
                    className="font-medium text-emerald-700 underline-offset-2 hover:underline dark:text-emerald-400"
                  >
                    {issue.headline}
                  </Link>
                </span>
              ))}
            </p>
          )}
        </div>

        <div className="mt-8">
          <RepairDropzone
            targetFormatName={entry.name}
            accept={entry.extensions.join(",")}
            defaultSample={isSampleKind(entry.slug) ? entry.slug : undefined}
          />
        </div>

        <section aria-labelledby="how-format-breaks" className="mx-auto mt-14 max-w-3xl">
          <h2 id="how-format-breaks" className="text-xl font-semibold">
            How {entry.name} Files Break
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {renderInlineCode(entry.intro)}
          </p>
          <ul className="mt-4 space-y-2 text-sm text-slate-600 dark:text-slate-300">
            {entry.symptoms.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-amber-500"
                  aria-hidden="true"
                />
                <span>{renderInlineCode(item)}</span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="error-messages" className="mx-auto mt-10 max-w-3xl">
          <h2 id="error-messages" className="text-xl font-semibold">
            {entry.name} Error Messages You Might See
          </h2>
          <ul className="mt-4 space-y-3">
            {entry.errorMessages.map((item) => (
              <li
                key={item.message}
                className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <q className="block font-mono text-xs leading-relaxed text-slate-800 before:content-none after:content-none dark:text-slate-200">
                  {item.message}
                </q>
                <span className="mt-1.5 block text-xs text-slate-500 dark:text-slate-400">
                  {item.source}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section
          aria-labelledby="can-cannot-repair"
          className="mx-auto mt-10 max-w-3xl"
        >
          <h2 id="can-cannot-repair" className="text-xl font-semibold">
            What This {entry.name} Tool Can and Cannot Repair
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-emerald-200 bg-white p-5 dark:border-emerald-900/50 dark:bg-slate-900">
              <h3 className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                Can repair
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                {entry.repairs.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                    <span>{renderInlineCode(item)}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-rose-200 bg-white p-5 dark:border-rose-900/50 dark:bg-slate-900">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-rose-800 dark:text-rose-300">
                <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                Cannot repair
              </h3>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate-600 dark:text-slate-300">
                {entry.cannotFix.map((item) => (
                  <li key={item}>{renderInlineCode(item)}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section
          aria-labelledby="how-format-works"
          className="mx-auto mt-10 max-w-3xl"
        >
          <h2 id="how-format-works" className="text-xl font-semibold">
            How {entry.name} Repair Works
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {entry.steps.map((step, idx) => (
              <div
                key={step.title}
                className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
                  {idx + 1}
                </span>
                <h3 className="mt-3 text-sm font-semibold">{step.title}</h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  {renderInlineCode(step.detail)}
                </p>
              </div>
            ))}
          </div>
        </section>

        {(relatedIssues.length > 0 || siblingFormats.length > 0) && (
          <section className="mx-auto mt-10 max-w-3xl space-y-4">
            {relatedIssues.length > 0 && (
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Related {entry.name} Error Guides
                </h2>
                <div className="mt-2 flex flex-wrap gap-2">
                  {relatedIssues.map((issue) => (
                    <Link
                      key={issue.slug}
                      href={`/fix/${issue.slug}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:border-emerald-500 hover:text-emerald-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                    >
                      <span>{issue.headline}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {siblingFormats.length > 0 && (
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Other {entry.category} Formats
                </h2>
                <div className="mt-2 flex flex-wrap gap-2">
                  {siblingFormats.map((item) => (
                    <Link
                      key={item.slug}
                      href={`/repair/${item.slug}`}
                      className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:border-emerald-500 hover:text-emerald-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                    >
                      Repair {item.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        <section aria-labelledby="faq-heading" className="mx-auto mt-12 max-w-3xl">
          <h2 id="faq-heading" className="text-xl font-semibold">
            Frequently Asked Questions
          </h2>
          <div className="mt-4 space-y-3">
            {entry.faqs.map((faq) => (
              <details
                key={faq.question}
                className="group rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
              >
                <summary className="flex cursor-pointer list-none items-center gap-2.5 p-5 font-semibold text-slate-900 dark:text-slate-100 [&::-webkit-details-marker]:hidden">
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 group-open:rotate-90 motion-reduce:transition-none dark:text-slate-400"
                    aria-hidden="true"
                  />
                  <span>{faq.question}</span>
                </summary>
                <div className="px-5 pb-5 pl-11.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {renderInlineCode(faq.answer)}
                </div>
              </details>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
