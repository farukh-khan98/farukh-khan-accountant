import { revalidateTag } from "next/cache";
import { isAuthorized } from "@/lib/revalidateAuth";

/**
 * Secured webhook: the video automation (or a Sanity webhook) calls it after adding or changing a video, and every
 * Videos page and the sitemap refresh on the next visit.
 *
 *   curl -X POST https://<site>/api/revalidate -H "Authorization: Bearer $REVALIDATE_SECRET"
 */
export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET?.trim();
  if (!secret) return Response.json({ revalidated: false, error: "Revalidation is not configured" }, { status: 503 });
  if (!isAuthorized(request.headers, secret)) return Response.json({ revalidated: false, error: "Unauthorized" }, { status: 401 });

  // { expire: 0 }: no stale copy is served, the next visitor gets the fresh list straight away.
  revalidateTag("videos", { expire: 0 });
  return Response.json({ revalidated: true, tag: "videos", now: Date.now() });
}
