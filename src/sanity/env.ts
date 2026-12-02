// Next.js reads NEXT_PUBLIC_*; the hosted Sanity Studio build (`sanity deploy`) reads SANITY_STUDIO_*.
export const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID ?? process.env.SANITY_STUDIO_PROJECT_ID ?? "";
export const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET ?? process.env.SANITY_STUDIO_DATASET ?? "production";
export const apiVersion = process.env.NEXT_PUBLIC_SANITY_API_VERSION ?? "2025-01-01";
export const isSanityConfigured = Boolean(projectId);
