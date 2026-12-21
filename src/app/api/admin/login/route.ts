import { NextResponse } from "next/server";
import { SESSION_COOKIE, SESSION_DAYS, createSessionToken, safeEqual } from "@/server/admin/session";
import { getSettings } from "@/server/admin/store";

export const dynamic = "force-dynamic";

// Best-effort brake on guessing (per Worker instance): 6 wrong passwords per 15 minutes per address.
const failures = new Map<string, { count: number; first: number }>();
const WINDOW_MS = 15 * 60_000;
const MAX_FAILS = 6;

export async function POST(request: Request) {
  const ip = request.headers.get("cf-connecting-ip") ?? request.headers.get("x-forwarded-for") ?? "unknown";
  const now = Date.now();
  const rec = failures.get(ip);
  if (rec && now - rec.first < WINDOW_MS && rec.count >= MAX_FAILS) {
    return NextResponse.json({ error: "Too many attempts. Try again in a few minutes." }, { status: 429 });
  }

  let input = "";
  try {
    input = String(((await request.json()) as { password?: unknown }).password ?? "");
  } catch {
    return NextResponse.json({ error: "Enter the password." }, { status: 400 });
  }

  let password: string | undefined;
  try {
    password = (await getSettings(true)).password;
  } catch (error) {
    console.error("[admin] login could not read settings", error);
    return NextResponse.json({ error: "The admin is not set up on the server yet." }, { status: 500 });
  }
  if (!password) {
    return NextResponse.json(
      { error: "No admin password is set. Open Sanity Studio → Admin settings, type a password and Publish." },
      { status: 503 },
    );
  }

  await new Promise((r) => setTimeout(r, 400)); // slows down guessing
  if (!input || !safeEqual(input, password)) {
    failures.set(ip, rec && now - rec.first < WINDOW_MS ? { count: rec.count + 1, first: rec.first } : { count: 1, first: now });
    return NextResponse.json({ error: "Wrong password." }, { status: 401 });
  }
  failures.delete(ip);

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, await createSessionToken(password), {
    httpOnly: true,
    secure: new URL(request.url).protocol === "https:",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 86_400,
  });
  return res;
}
