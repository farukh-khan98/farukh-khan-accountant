import { createClient } from "next-sanity";
import { defineLive } from "next-sanity/live";
import { apiVersion, dataset, projectId } from "../env";

const client = createClient({
  projectId: projectId || "missing-project-id",
  dataset,
  apiVersion,
  useCdn: true,
  perspective: "published",
});

/**
 * Sanity Live Content API: `<SanityLive />` listens for published changes and refreshes the
 * cached pages, so edits appear on the site seconds after you hit Publish (no redeploy, no webhook).
 */
export const { sanityFetch, SanityLive } = defineLive({ client, serverToken: false, browserToken: false });
