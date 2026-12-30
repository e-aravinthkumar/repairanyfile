import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Script from "next/script";
import "./globals.css";
import { AppProviders } from "@/components/AppProviders";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { WorkbenchShell } from "@/components/WorkbenchShell";
import { HOME_META_DESCRIPTION } from "@/data/formatLabels";
import { SIDEBAR_COUNTS } from "@/data/searchIndex";
import { GITHUB_REPO_URL, SITE_URL } from "@/lib/structuredData";

const ibmPlexSans = localFont({
  src: [
    { path: "../../node_modules/@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../node_modules/@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../../node_modules/@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "../../node_modules/@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-ibm-plex-sans",
  display: "swap",
  adjustFontFallback: "Arial",
});

const ibmPlexMono = localFont({
  src: [
    { path: "../../node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../../node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "../../node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-ibm-plex-mono",
  display: "swap",
  adjustFontFallback: false,
});

const CF_ANALYTICS_TOKEN = process.env.NEXT_PUBLIC_CF_ANALYTICS_TOKEN;

export const viewport: Viewport = {
  colorScheme: "light dark",
  // Same colours as the Workbench header bar in each theme.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAFAFA" },
    { media: "(prefers-color-scheme: dark)", color: "#09090B" },
  ],
};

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

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('raf_theme');var d=t?t==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;if(d){document.documentElement.classList.add('dark');document.documentElement.style.colorScheme='dark';}else{document.documentElement.classList.remove('dark');document.documentElement.style.colorScheme='light';}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${ibmPlexSans.variable} ${ibmPlexMono.variable} h-full antialiased`}>
      <head>
        <link rel="ard" href="/.well-known/ard.json" type="application/json" />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col bg-[#FAFAFA] text-[#09090B] dark:bg-[#09090B] dark:text-[#FAFAFA]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-zinc-950 focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:ring-offset-2 dark:focus:bg-white dark:focus:text-zinc-950"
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
              isAccessibleForFree: true,
              license: "https://opensource.org/licenses/MIT",
              sameAs: [GITHUB_REPO_URL],
              offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
              description:
                "Repair corrupted images, audio, and documents 100% locally in your browser using WebAssembly.",
            }),
          }}
        />
        <ServiceWorkerRegister />
        <AppProviders>
          <WorkbenchShell counts={SIDEBAR_COUNTS}>{children}</WorkbenchShell>
        </AppProviders>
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
