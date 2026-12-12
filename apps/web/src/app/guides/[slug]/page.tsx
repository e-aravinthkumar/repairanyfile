import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen } from "lucide-react";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { JsonLd } from "@/components/JsonLd";
import { TECH_GUIDES } from "@/data/techGuides";
import { pageMetadata } from "@/lib/seo";
import { absoluteUrl, breadcrumbList, SITE_NAME } from "@/lib/structuredData";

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
  return TECH_GUIDES.map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const guide = TECH_GUIDES.find((g) => g.slug === slug);
  if (!guide) return {};
  return pageMetadata({
    title: guide.metaTitle,
    description: guide.metaDescription,
    path: `/guides/${guide.slug}`,
    type: "article",
  });
}

export default async function TechGuidePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const currentIndex = TECH_GUIDES.findIndex((g) => g.slug === slug);
  const guide = currentIndex >= 0 ? TECH_GUIDES[currentIndex] : undefined;
  if (!guide) notFound();
  const prevGuide = currentIndex > 0 ? TECH_GUIDES[currentIndex - 1] : null;
  const nextGuide =
    currentIndex < TECH_GUIDES.length - 1 ? TECH_GUIDES[currentIndex + 1] : null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: guide.title,
        description: guide.metaDescription,
        mainEntityOfPage: absoluteUrl(`/guides/${guide.slug}`),
        publisher: {
          "@type": "Organization",
          name: SITE_NAME,
          url: absoluteUrl("/"),
        },
      },
      breadcrumbList([
        { name: "Home", path: "/" },
        { name: "Technical Guides", path: "/guides" },
        { name: guide.title, path: `/guides/${guide.slug}` },
      ]),
    ],
  };

  return (
    <>
      <JsonLd data={jsonLd} />
      <Header />

      <main id="main-content" tabIndex={-1} className="flex-1 px-4 py-8 sm:px-6 sm:py-12 focus:outline-none">
        <article className="mx-auto max-w-3xl space-y-6">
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
                  href="/guides"
                  className="hover:text-slate-900 dark:hover:text-white"
                >
                  Technical Guides
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="text-slate-700 dark:text-slate-300">
                {guide.title}
              </li>
            </ol>
          </nav>

          <div className="flex items-start gap-3">
            <BookOpen className="mt-1 h-7 w-7 shrink-0 text-emerald-600" aria-hidden="true" />
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {guide.title}
            </h1>
          </div>

          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {renderInlineCode(guide.summary)}
          </p>

          {guide.sections.map((section) => (
            <section
              key={section.heading}
              className="space-y-2 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
            >
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                {section.heading}
              </h2>
              <p>{renderInlineCode(section.body)}</p>
            </section>
          ))}

          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 dark:border-emerald-900/50 dark:bg-emerald-950/30">
            <Link
              href={`/repair/${guide.formatSlug}`}
              className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-800 hover:underline dark:text-emerald-300"
            >
              Try the local {guide.formatSlug.toUpperCase()} Repair Tool
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {(prevGuide || nextGuide) && (
            <nav
              aria-label="Guide pagination"
              className="grid gap-3 pt-2 sm:grid-cols-2"
            >
              {prevGuide ? (
                <Link
                  href={`/guides/${prevGuide.slug}`}
                  className="group flex min-w-0 items-center gap-2 rounded-xl border border-slate-200 bg-white p-4 text-sm hover:border-emerald-500 dark:border-slate-800 dark:bg-slate-900"
                >
                  <ArrowLeft
                    className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-emerald-600"
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs text-slate-500 dark:text-slate-400">
                      Previous guide
                    </span>
                    <span className="block break-words font-medium text-slate-800 group-hover:text-emerald-700 dark:text-slate-200 dark:group-hover:text-emerald-300">
                      {prevGuide.title}
                    </span>
                  </span>
                </Link>
              ) : (
                <div className="hidden sm:block" aria-hidden="true" />
              )}
              {nextGuide && (
                <Link
                  href={`/guides/${nextGuide.slug}`}
                  className="group flex min-w-0 items-center justify-end gap-2 rounded-xl border border-slate-200 bg-white p-4 text-right text-sm hover:border-emerald-500 dark:border-slate-800 dark:bg-slate-900"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs text-slate-500 dark:text-slate-400">
                      Next guide
                    </span>
                    <span className="block break-words font-medium text-slate-800 group-hover:text-emerald-700 dark:text-slate-200 dark:group-hover:text-emerald-300">
                      {nextGuide.title}
                    </span>
                  </span>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-emerald-600"
                    aria-hidden="true"
                  />
                </Link>
              )}
            </nav>
          )}
        </article>
      </main>

      <Footer />
    </>
  );
}
