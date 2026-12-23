import { cookies } from "next/headers";
import { hmacHex, safeEqual } from "./crypto";
import { credentialOf, getLogin } from "./login";

export const SESSION_COOKIE = "fk_admin";
export const SESSION_DAYS = 7;

/**
 * The cookie is `<expiry>.<HMAC(expiry + current login)>`. Because the email and password are part of the signed
 * text, changing either in Sanity signs every device out.
 */
export async function createSessionToken(credential: string): Promise<string> {
  const exp = Date.now() + SESSION_DAYS * 86_400_000;
  return `${exp}.${await hmacHex(`${exp}|${credential}`)}`;
}

export async function verifySessionToken(token: string | undefined | null): Promise<boolean> {
  if (!token) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig || !/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  const credential = credentialOf(await getLogin());
  if (!credential) return false;
  return safeEqual(sig, await hmacHex(`${exp}|${credential}`));
}

/** For pages (server components). */
export async function isAdminSession(): Promise<boolean> {
  try {
    return await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  } catch (error) {
    console.error("[admin] session check failed", error);
    return false;
  }
}

function cookieFrom(request: Request, name: string): string | undefined {
  for (const part of (request.headers.get("cookie") ?? "").split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return v.join("=");
  }
  return undefined;
}

/** For API routes: returns an error Response when the caller is not the signed-in admin, else null. */
export async function requireAdmin(request: Request): Promise<Response | null> {
  const unauthorized = () => Response.json({ error: "Please sign in again." }, { status: 401 });
  try {
    if (!(await verifySessionToken(cookieFrom(request, SESSION_COOKIE)))) return unauthorized();
  } catch (error) {
    console.error("[admin] auth check failed", error);
    return unauthorized();
  }
  if (!["GET", "HEAD", "OPTIONS"].includes(request.method)) {
    const origin = request.headers.get("origin");
    if (origin && new URL(origin).host !== new URL(request.url).host) {
      return Response.json({ error: "Cross-site request blocked." }, { status: 403 });
    }
  }
  return null;
}
