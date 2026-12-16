import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
];

const nextConfig: NextConfig = {
  cacheComponents: false,
  poweredByHeader: false,
  experimental: {
    // Put the (small) stylesheet in the HTML so it never blocks the first paint.
    inlineCss: true,
  },
  images: {
    // Sanity images are resized by Sanity's CDN (see the loader); local /public images use Next's optimiser.
    loaderFile: "./src/sanity/lib/imageLoader.ts",
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    qualities: [50, 65, 75],
    remotePatterns: [new URL("https://cdn.sanity.io/images/**")],
  },
  async redirects() {
    // Expertise became Services; keep every old link working.
    // One address only: www.farukhkhan.com goes to farukhkhan.com (keeps the path and query), so Google sees no duplicate site.
    return [
      { source: "/expertise", destination: "/services", permanent: true },
      // Service pages first went live with "-hisar" in the address; send those old links to the clean ones.
      { source: "/services/income-tax-return-filing-hisar", destination: "/services/income-tax-return-filing", permanent: true },
      { source: "/services/gst-registration-and-return-filing-hisar", destination: "/services/gst-registration-and-return-filing", permanent: true },
      { source: "/services/tds-return-filing-hisar", destination: "/services/tds-return-filing", permanent: true },
      { source: "/services/bookkeeping-services-hisar", destination: "/services/bookkeeping-services", permanent: true },
      { source: "/services/accounts-payable-services-hisar", destination: "/services/accounts-payable-services", permanent: true },
      { source: "/services/accounts-receivable-services-hisar", destination: "/services/accounts-receivable-services", permanent: true },
      { source: "/:path*", has: [{ type: "host", value: "www.farukhkhan.com" }], destination: "https://farukhkhan.com/:path*", permanent: true },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        // Design assets rarely change: cache a day, then revalidate in the background for a week.
        source: "/images/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
    ];
  },
  turbopack: {
    rules: {
      // Drop Next's polyfill bundle (see scripts/empty-loader.cjs).
      "**/next/dist/build/polyfills/polyfill-module.js": {
        loaders: ["./scripts/empty-loader.cjs"],
        as: "*.js",
      },
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
