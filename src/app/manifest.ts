import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Farukh Khan — Accountant in Hisar",
    short_name: "Farukh Khan",
    description: "GST, income tax (ITR), TDS and bookkeeping services in Hisar, Haryana, plus free accounting tools.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#1256ff",
    lang: "en-IN",
    icons: [{ src: "/favicon.ico", sizes: "any", type: "image/x-icon" }],
  };
}
