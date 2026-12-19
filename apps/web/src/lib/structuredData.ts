import { stripInlineCode } from "@/lib/inlineCode";

export const SITE_URL = "https://repairanyfile.com";
export const SITE_NAME = "RepairAnyFile";
export const GITHUB_REPO_URL = "https://github.com/e-aravinthkumar/repairanyfile";

export interface BreadcrumbItem {
  name: string;
  /** Site-relative path, e.g. "/repair/jpeg". */
  path: string;
}

export function absoluteUrl(path: string): string {
  return path === "/" ? SITE_URL : `${SITE_URL}${path}`;
}

export function breadcrumbList(items: BreadcrumbItem[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function faqPage(faqs: { question: string; answer: string }[]) {
  return {
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: stripInlineCode(faq.question),
      acceptedAnswer: { "@type": "Answer", text: stripInlineCode(faq.answer) },
    })),
  };
}

export function organization() {
  return {
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: SITE_NAME,
    url: SITE_URL,
    logo: {
      "@type": "ImageObject",
      url: `${SITE_URL}/icons/icon-512.png`,
      width: 512,
      height: 512,
    },
    sameAs: [GITHUB_REPO_URL],
  };
}

/** Serialize JSON-LD for an inline <script>, escaping "<" so content can never close the tag. */
export function serializeJsonLd(data: unknown): string {
  // Content strings mark code with `backticks`; search engines should get plain text.
  return JSON.stringify(data, (_key, value) =>
    typeof value === "string" ? stripInlineCode(value) : value,
  ).replace(/</g, "\\u003c");
}
