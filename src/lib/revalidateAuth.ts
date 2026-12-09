import { createHash, timingSafeEqual } from "node:crypto";

const digest = (value: string) => createHash("sha256").update(value).digest();

/**
 * The shared secret may arrive as `Authorization: Bearer <secret>` or `x-revalidate-secret: <secret>` (never in the
 * address, which ends up in logs). Compared in constant time. With no secret configured nothing is ever accepted.
 */
export function isAuthorized(headers: Pick<Headers, "get">, secret: string | undefined): boolean {
  if (!secret) return false;
  const bearer = headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  const given = (headers.get("x-revalidate-secret") ?? bearer ?? "").trim();
  if (!given) return false;
  return timingSafeEqual(digest(given), digest(secret));
}
