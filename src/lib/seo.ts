/** Public address of the site: explicit setting → local dev. */
function resolveSiteUrl() {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");
  return "http://localhost:3000";
}

export const siteUrl = resolveSiteUrl();

/** Makes a relative or absolute URL absolute against the site address. */
export const absoluteUrl = (path = "/") => new URL(path, `${siteUrl}/`).toString();

/** Social-share image used when a page has none of its own (the generated card from src/app/opengraph-image.tsx). */
export const defaultOgImage = [{ url: absoluteUrl("/opengraph-image"), width: 1200, height: 630, alt: "Farukh Khan — Accountant in Hisar" }];

/** JSON for a <script type="application/ld+json">; "<" is escaped so content can never close the tag. */
export const jsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");
