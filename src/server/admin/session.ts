import { cookies } from "next/headers";
import { getSettings } from "./store";

export const SESSION_COOKIE = "fk_admin";
export const SESSION_DAYS = 7;

function secret(): string {
  const s = process.env.ADMIN_SESSION_SECRET?.trim() || process.env.SANITY_API_WRITE_TOKEN?.trim();
  if (!s) throw new Error("Set ADMIN_SESSION_SECRET (or SANITY_API_WRITE_TOKEN) to sign admin sessions.");
  return s;
}

async function hmacHex(message: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Constant-time string comparison. */
export function safeEqual(a: string, b: string): boolean {
  const len = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < len; i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

/**
 * The cookie is `<expiry>.<HMAC(expiry + current password)>`. Because the password is part of the signed
 * text, changing it in Sanity signs every device out at once.
 */
export async function createSessionToken(password: string): Promise<string> {
  const exp = Date.now() + SESSION_DAYS * 86_400_000;
  return `${exp}.${await hmacHex(`${exp}|${password}`)}`;
}

export async function verifySessionToken(token: string | undefined | null): Promise<boolean> {
  if (!token) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig || !/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  const { password } = await getSettings();
  if (!password) return false;
  return safeEqual(sig, await hmacHex(`${exp}|${password}`));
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
