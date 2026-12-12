import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { HOME_META_DESCRIPTION } from "@/data/formatLabels";
import { SITE_URL } from "@/lib/structuredData";

const CF_ANALYTICS_TOKEN = process.env.NEXT_PUBLIC_CF_ANALYTICS_TOKEN;

export const viewport: Viewport = {
  colorScheme: "light dark",
};

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "RepairAnyFile — Free Client-Side File Repair via WebAssembly",
  description: HOME_META_DESCRIPTION,
  // No site-wide canonical or og:url here: a layout-level canonical would be
  // inherited by pages that forget to set their own (and by the 404 page).
  // Every indexable page sets both through pageMetadata() in src/lib/seo.ts.
  metadataBase: new URL(SITE_URL),
  openGraph: {
    title: "RepairAnyFile — Free Client-Side File Repair via WebAssembly",
    description:
      "Fix corrupted photos, audio recordings, PDFs, and spreadsheets locally in your browser. Zero uploads, open source, privacy first.",
    siteName: "RepairAnyFile",
    type: "website",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "RepairAnyFile — Free Client-Side File Repair",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "RepairAnyFile — Free Client-Side File Repair",
    description:
      "100% client-side file recovery powered by Rust & WebAssembly. Zero bytes uploaded.",
    images: ["/og-image.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-slate-900 focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:ring-offset-2 dark:focus:bg-white dark:focus:text-slate-900"
        >
          Skip to main content
        </a>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebApplication",
              name: "RepairAnyFile",
              url: "https://repairanyfile.com",
              applicationCategory: "UtilitiesApplication",
              operatingSystem: "Any",
              offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
              description:
                "Repair corrupted images, audio, and documents 100% locally in your browser using WebAssembly.",
            }),
          }}
        />
        {children}
        {CF_ANALYTICS_TOKEN && (
          <Script
            defer
            src="https://static.cloudflareinsights.com/beacon.min.js"
            data-cf-beacon={JSON.stringify({ token: CF_ANALYTICS_TOKEN })}
            strategy="afterInteractive"
          />
        )}
      </body>
    </html>
  );
}
