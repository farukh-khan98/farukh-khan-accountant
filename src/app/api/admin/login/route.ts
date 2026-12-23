import { NextResponse } from "next/server";
import { readJson } from "@/server/admin/http";
import { checkLogin, credentialOf, getLogin, protectTypedPassword, type Login } from "@/server/admin/login";
import { SESSION_COOKIE, SESSION_DAYS, createSessionToken } from "@/server/admin/session";

export const dynamic = "force-dynamic";

// Best-effort brake on guessing (per Worker instance): 6 wrong attempts per 15 minutes per address.
const failures = new Map<string, { count: number; first: number }>();
const WINDOW_MS = 15 * 60_000;
const MAX_FAILS = 6;

interface RateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

/** Second brake, shared by all Worker instances in a Cloudflare location (wrangler.jsonc → ratelimits). */
async function overCloudflareLimit(ip: string): Promise<boolean> {
  if (process.env.NODE_ENV !== "production") return false;
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const limiter = (getCloudflareContext().env as { ADMIN_LOGIN_RATE_LIMITER?: RateLimiter }).ADMIN_LOGIN_RATE_LIMITER;
    if (!limiter) {
      console.error("[admin] ADMIN_LOGIN_RATE_LIMITER is missing (wrangler.jsonc).");
      return false;
    }
    return !(await limiter.limit({ key: `admin-login:${ip}` })).success;
  } catch (error) {
    console.error("[admin] login rate limit check failed", error);
    return false;
  }
}

export async function POST(request: Request) {
  const ip = request.headers.get("cf-connecting-ip") ?? request.headers.get("x-forwarded-for") ?? "unknown";
  const now = Date.now();
  const rec = failures.get(ip);
  if ((rec && now - rec.first < WINDOW_MS && rec.count >= MAX_FAILS) || (await overCloudflareLimit(ip))) {
    return NextResponse.json({ error: "Too many attempts. Try again in 15 minutes." }, { status: 429 });
  }

  const body = await readJson(request);
  const email = String(body?.email ?? "");
  const password = String(body?.password ?? "");
  if (!email.trim() || !password) return NextResponse.json({ error: "Enter your email and password." }, { status: 400 });

  let login: Login;
  try {
    login = await getLogin(true);
  } catch (error) {
    console.error("[admin] login could not read settings", error);
    return NextResponse.json({ error: "Could not check your login right now. Try again in a minute." }, { status: 503 });
  }
  if (!credentialOf(login)) {
    return NextResponse.json(
      { error: "No admin password is set. Open Sanity Studio → Admin settings, type a password and Publish." },
      { status: 503 },
    );
  }

  await new Promise((r) => setTimeout(r, 400)); // slows down guessing
  if (!(await checkLogin(login, email, password))) {
    const cur = failures.get(ip); // read again: other attempts may have finished meanwhile
    failures.set(ip, cur && now - cur.first < WINDOW_MS ? { count: cur.count + 1, first: cur.first } : { count: 1, first: now });
    return NextResponse.json({ error: "Wrong email or password." }, { status: 401 });
  }
  failures.delete(ip);

  // Protect a freshly typed password first, so this session is already signed with the lasting fingerprint.
  const credential = credentialOf(await protectTypedPassword(login))!;
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, await createSessionToken(credential), {
    httpOnly: true,
    secure: new URL(request.url).protocol === "https:",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 86_400,
  });
  return res;
}
