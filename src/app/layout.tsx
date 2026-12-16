import type { Metadata } from "next";
import localFont from "next/font/local";
import { GoogleTagManagerNoScript, GoogleTagManagerScript } from "@/components/common/GoogleTagManager";
import MagneticButtons from "@/components/common/MagneticButtons";
import { siteUrl } from "@/lib/seo";
import { getSiteSettings } from "@/sanity/lib/fetch";
import { SanityLive } from "@/sanity/lib/live";
import "./globals.css";

// Only the four Britti styles the design uses (Regular, Regular Italic, Semibold, Semibold Italic).
const britti = localFont({
  variable: "--font-britti",
  display: "swap",
  src: [
    { path: "../fonts/BrittiSans-Regular.woff2", weight: "400", style: "normal" },
    { path: "../fonts/BrittiSans-RegularItalic.woff2", weight: "400", style: "italic" },
    { path: "../fonts/BrittiSans-Semibold.woff2", weight: "600", style: "normal" },
    { path: "../fonts/BrittiSans-SemiboldItalic.woff2", weight: "600", style: "italic" },
  ],
});

// Inter Tight (SIL Open Font License), variable weight axis, trimmed to the characters the site uses
// (basic Latin + common punctuation): ~22 KB per file instead of ~46 KB from Google Fonts.
const interTight = localFont({
  variable: "--font-inter-tight",
  display: "swap",
  src: [
    { path: "../fonts/InterTight-Variable.woff2", weight: "100 900", style: "normal" },
    { path: "../fonts/InterTight-Italic-Variable.woff2", weight: "100 900", style: "italic" },
  ],
});

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteSettings();
  const ogImage = site.seo.ogImage?.src
    ? [{ url: site.seo.ogImage.src, width: site.seo.ogImage.width, height: site.seo.ogImage.height, alt: site.seo.ogImage.alt || site.siteTitle }]
    : undefined; // falls back to src/app/opengraph-image.tsx

  return {
    metadataBase: new URL(siteUrl),
    title: { default: site.siteTitle, template: `%s | Farukh Khan` },
    description: site.siteDescription,
    keywords: site.seo.keywords,
    applicationName: "Farukh Khan",
    authors: [{ name: "Farukh Khan" }],
    creator: "Farukh Khan",
    category: "Accounting",
    openGraph: {
      type: "website",
      siteName: "Farukh Khan",
      title: site.siteTitle,
      description: site.siteDescription,
      locale: "en_IN",
      ...(ogImage ? { images: ogImage } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: site.siteTitle,
      description: site.siteDescription,
      ...(ogImage ? { images: ogImage.map((i) => i.url) } : {}),
    },
    // Google Search Console HTML-tag verification (set NEXT_PUBLIC_GSC_VERIFICATION; DNS verification needs nothing here).
    ...(process.env.NEXT_PUBLIC_GSC_VERIFICATION ? { verification: { google: process.env.NEXT_PUBLIC_GSC_VERIFICATION } } : {}),
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
    },
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className={`${britti.variable} ${interTight.variable} antialiased`}>
      <head>
        {/* Images come from Sanity's CDN: open the connection early. */}
        <link rel="preconnect" href="https://cdn.sanity.io" crossOrigin="" />
      </head>
      <body className="min-h-screen overflow-x-hidden">
        <GoogleTagManagerNoScript />
        {children}
        <MagneticButtons />
        <SanityLive />
        <GoogleTagManagerScript />
      </body>
    </html>
  );
}
