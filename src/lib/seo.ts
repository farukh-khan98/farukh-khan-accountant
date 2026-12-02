/** Public address of the site: explicit setting → Vercel production URL → local dev. */
function resolveSiteUrl() {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() || process.env.VERCEL_URL?.trim();
  if (vercel) return `https://${vercel.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  return "http://localhost:3000";
}

export const siteUrl = resolveSiteUrl();

/** Makes a relative or absolute URL absolute against the site address. */
export const absoluteUrl = (path = "/") => new URL(path, `${siteUrl}/`).toString();

/** JSON for a <script type="application/ld+json">; "<" is escaped so content can never close the tag. */
export const jsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");
