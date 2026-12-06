import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Lock } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { RepairDropzone } from "@/components/RepairDropzone";
import { FORMAT_SEO_PAGES } from "@/data/formats";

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
      {
        "@type": "FAQPage",
        mainEntity: entry.faqs.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer,
          },
        })),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <header className="border-b border-slate-200 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 font-bold">
            <BrandLogo className="h-8 w-8" />
            <span className="text-lg tracking-tight">RepairAnyFile</span>
          </Link>
          <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 dark:text-emerald-400">
            <Lock className="h-4 w-4" aria-hidden="true" />
            100% Local WASM
          </span>
        </div>
      </header>

      <main className="flex-1 px-4 py-10 sm:px-6">
        <div className="mx-auto max-w-3xl">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            All supported formats
          </Link>

          <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
            {entry.headline}
          </h1>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
            {entry.summary}
          </p>
        </div>

        <div className="mt-8">
          <RepairDropzone />
        </div>

        <section
          aria-labelledby="what-we-fix"
          className="mx-auto mt-14 max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          <h2 id="what-we-fix" className="text-xl font-semibold">
            Common {entry.name} Issues Fixed Locally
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
        </section>

        <section aria-labelledby="faq-heading" className="mx-auto mt-10 max-w-3xl">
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
    </>
  );
}
