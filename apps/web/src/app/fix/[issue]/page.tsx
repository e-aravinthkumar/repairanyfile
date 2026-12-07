import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileWarning,
  Info,
} from "lucide-react";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { JsonLd } from "@/components/JsonLd";
import { RepairDropzone } from "@/components/RepairDropzone";
import { FIX_ISSUE_PAGES, relatedFixGuides } from "@/data/fixGuides";
import { FORMAT_SEO_PAGES } from "@/data/formats";
import { isSampleKind } from "@/lib/sampleKinds";
import {
  absoluteUrl,
  breadcrumbList,
  faqPage,
} from "@/lib/structuredData";

export function generateStaticParams() {
  return FIX_ISSUE_PAGES.map((item) => ({ issue: item.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ issue: string }>;
}): Promise<Metadata> {
  const { issue } = await params;
  const entry = FIX_ISSUE_PAGES.find((item) => item.slug === issue);
  if (!entry) return {};
  return {
    title: entry.metaTitle,
    description: entry.metaDescription,
    alternates: {
      canonical: `/fix/${entry.slug}`,
    },
    openGraph: {
      title: entry.metaTitle,
      description: entry.metaDescription,
      url: `/fix/${entry.slug}`,
      siteName: "RepairAnyFile",
      type: "article",
    },
  };
}

export default async function FixIssuePage({
  params,
}: {
  params: Promise<{ issue: string }>;
}) {
  const { issue } = await params;
  const entry = FIX_ISSUE_PAGES.find((item) => item.slug === issue);
  if (!entry) notFound();

  const formatEntry = FORMAT_SEO_PAGES.find((f) => f.slug === entry.formatSlug);
  const formatName = formatEntry?.name ?? entry.formatSlug.toUpperCase();
  const otherFormats = (entry.alsoAppliesTo ?? [])
    .map((slug) => FORMAT_SEO_PAGES.find((f) => f.slug === slug))
    .filter((f): f is NonNullable<typeof f> => f !== undefined);
  const related = relatedFixGuides(entry);
  const pagePath = `/fix/${entry.slug}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "HowTo",
        name: entry.headline,
        description: entry.metaDescription,
        url: absoluteUrl(pagePath),
        tool: { "@type": "HowToTool", name: `RepairAnyFile ${formatName} repair tool` },
        totalTime: "PT2M",
        step: entry.steps.map((step, index) => ({
          "@type": "HowToStep",
          position: index + 1,
          name: step.title,
          text: step.detail,
          url: `${absoluteUrl(pagePath)}#step-${index + 1}`,
        })),
      },
      faqPage(entry.faqs),
      breadcrumbList([
        { name: "Home", path: "/" },
        { name: `${formatName} repair`, path: `/repair/${entry.formatSlug}` },
        { name: entry.headline, path: pagePath },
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
                <Link href="/" className="hover:text-slate-900 dark:hover:text-white">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link
                  href={`/repair/${entry.formatSlug}`}
                  className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  {formatName} repair
                </Link>
              </li>
            </ol>
          </nav>

          <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
            {entry.headline}
          </h1>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
            {entry.symptom}
          </p>
        </div>

        <div className="mt-8">
          <RepairDropzone
            targetFormatName={formatName}
            accept={formatEntry?.extensions.join(",")}
            defaultSample={isSampleKind(entry.formatSlug) ? entry.formatSlug : undefined}
          />
        </div>

        <article className="mx-auto mt-12 max-w-3xl space-y-10">
          <section aria-labelledby="what-it-means">
            <h2 id="what-it-means" className="text-xl font-semibold">
              What This Error Means
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {entry.intro}
            </p>
          </section>

          <section aria-labelledby="causes">
            <h2 id="causes" className="text-xl font-semibold">
              Common Causes
            </h2>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
              {entry.causes.map((cause) => (
                <li key={cause} className="flex items-start gap-2.5">
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-amber-500"
                    aria-hidden="true"
                  />
                  <span>{cause}</span>
                </li>
              ))}
            </ul>
          </section>

          <section
            aria-labelledby="how-to-fix"
            className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
          >
            <h2 id="how-to-fix" className="text-xl font-semibold">
              How to Fix It With RepairAnyFile
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              {entry.howWeFixIt}
            </p>
            <ol className="mt-5 space-y-4">
              {entry.steps.map((step, index) => (
                <li key={step.title} id={`step-${index + 1}`} className="flex gap-3">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
                    {index + 1}
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold">{step.title}</h3>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                      {step.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
            {formatEntry && (
              <div className="mt-6 border-t border-slate-200 pt-4 dark:border-slate-800">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Everything the {formatEntry.name} engine checks
                </p>
                <ul className="mt-2 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
                  {formatEntry.repairs.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <section
            aria-labelledby="cannot-recover"
            className="rounded-2xl border border-sky-200 bg-sky-50/60 p-6 dark:border-sky-900/50 dark:bg-sky-950/20"
          >
            <h2
              id="cannot-recover"
              className="flex items-center gap-2 text-base font-semibold text-sky-950 dark:text-sky-200"
            >
              <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
              What Can&apos;t Be Recovered
            </h2>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-sky-900 dark:text-sky-300">
              {entry.cannotRecover.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="faq-heading">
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

          {related.length > 0 && (
            <section aria-labelledby="related-errors">
              <h2 id="related-errors" className="text-xl font-semibold">
                Related Errors
              </h2>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {related.map((guide) => (
                  <li key={guide.slug}>
                    <Link
                      href={`/fix/${guide.slug}`}
                      className="group flex h-full items-start gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm hover:border-emerald-500 dark:border-slate-800 dark:bg-slate-900"
                    >
                      <FileWarning
                        className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                        aria-hidden="true"
                      />
                      <span className="flex-1">
                        <span className="block font-medium text-slate-800 group-hover:text-emerald-700 dark:text-slate-200 dark:group-hover:text-emerald-300">
                          {guide.headline}
                        </span>
                        <span className="mt-0.5 block font-mono text-xs uppercase text-slate-500">
                          {guide.formatSlug}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-label="Format repair tools" className="flex flex-wrap gap-2">
            {formatEntry && (
              <Link
                href={`/repair/${formatEntry.slug}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                Open the {formatEntry.name} repair tool &amp; FAQs
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
            {otherFormats.map((format) => (
              <Link
                key={format.slug}
                href={`/repair/${format.slug}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-emerald-500 hover:text-emerald-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
              >
                Repair {format.name}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ))}
          </section>
        </article>
      </main>

      <Footer />
    </>
  );
}
