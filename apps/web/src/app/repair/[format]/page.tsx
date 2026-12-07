import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Info,
} from "lucide-react";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { JsonLd } from "@/components/JsonLd";
import { RepairDropzone } from "@/components/RepairDropzone";
import { fixGuidesForFormat } from "@/data/fixGuides";
import { FORMAT_SEO_PAGES } from "@/data/formats";
import { isSampleKind } from "@/lib/sampleKinds";
import { breadcrumbList, faqPage } from "@/lib/structuredData";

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
  return {
    title: entry.metaTitle,
    description: entry.metaDescription,
    alternates: {
      canonical: `/repair/${entry.slug}`,
    },
    openGraph: {
      title: entry.metaTitle,
      description: entry.metaDescription,
      url: `/repair/${entry.slug}`,
      siteName: "RepairAnyFile",
      type: "website",
    },
    twitter: {
      card: "summary",
      title: entry.metaTitle,
      description: entry.metaDescription,
    },
  };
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
        { name: `${entry.name} repair`, path: `/repair/${entry.slug}` },
      ]),
    ],
  };

  return (
    <>
      <JsonLd data={jsonLd} />

      <Header />

      <main id="main-content" className="flex-1 px-4 py-10 sm:px-6">
        <div className="mx-auto max-w-3xl">
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
              <li>
                <Link
                  href="/#supported-formats"
                  className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  All formats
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

        <section
          aria-label="Symptoms and repair coverage"
          className="mx-auto mt-14 grid max-w-3xl gap-6 sm:grid-cols-2"
        >
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-semibold">
              {entry.name} Errors You Might See
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
              {entry.symptoms.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <AlertCircle
                    className="h-4 w-4 shrink-0 text-amber-500 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-semibold">
              What We Repair Locally
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
              {entry.repairs.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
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
                  {step.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section
          aria-labelledby="limitations-heading"
          className="mx-auto mt-10 max-w-3xl rounded-2xl border border-sky-200 bg-sky-50/60 p-6 dark:border-sky-900/50 dark:bg-sky-950/20"
        >
          <h2
            id="limitations-heading"
            className="flex items-center gap-2 text-base font-semibold text-sky-950 dark:text-sky-200"
          >
            <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
            What Cannot Be Repaired Automatically
          </h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-sky-900 dark:text-sky-300">
            {entry.cannotFix.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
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
          <dl className="mt-4 space-y-4">
            {entry.faqs.map((faq) => (
              <div
                key={faq.question}
                className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <dt className="font-semibold text-slate-900 dark:text-slate-100">
                  {faq.question}
                </dt>
                <dd className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                  {faq.answer}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </main>

      <Footer />
    </>
  );
}
