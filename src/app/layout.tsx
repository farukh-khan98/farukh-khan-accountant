import type { Metadata } from "next";
import { Inter_Tight } from "next/font/google";
import localFont from "next/font/local";
import { getSiteSettings } from "@/sanity/lib/fetch";
import { SanityLive } from "@/sanity/lib/live";
import "./globals.css";

const britti = localFont({
  variable: "--font-britti",
  display: "swap",
  src: [
    { path: "../fonts/BrittiSans-Light.woff2", weight: "300", style: "normal" },
    { path: "../fonts/BrittiSans-LightItalic.woff2", weight: "300", style: "italic" },
    { path: "../fonts/BrittiSans-Regular.woff2", weight: "400", style: "normal" },
    { path: "../fonts/BrittiSans-RegularItalic.woff2", weight: "400", style: "italic" },
    { path: "../fonts/BrittiSans-Semibold.woff2", weight: "600", style: "normal" },
    { path: "../fonts/BrittiSans-SemiboldItalic.woff2", weight: "600", style: "italic" },
    { path: "../fonts/BrittiSans-Bold.woff2", weight: "700", style: "normal" },
    { path: "../fonts/BrittiSans-BoldItalic.woff2", weight: "700", style: "italic" },
  ],

});

const interTight = Inter_Tight({
  variable: "--font-inter-tight",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteSettings();
  return { title: site.siteTitle, description: site.siteDescription };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${britti.variable} ${interTight.variable} antialiased`}>
      <body className="min-h-screen overflow-x-hidden">
        {children}
        <SanityLive />
      </body>
    </html>
  );
}
