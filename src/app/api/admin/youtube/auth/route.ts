import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/admin/session";
import { getSettings } from "@/server/admin/store";

export const dynamic = "force-dynamic";

/** Starts "Connect YouTube": sends the admin to Google's consent screen. */
export async function GET(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return NextResponse.redirect(new URL("/admin/login", request.url));
  const origin = new URL(request.url).origin;
  const { youtubeClientId } = await getSettings(true);
  if (!youtubeClientId) return NextResponse.redirect(`${origin}/admin?yt=missing_client`);

  const state = crypto.randomUUID();
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", youtubeClientId);
  url.searchParams.set("redirect_uri", `${origin}/api/admin/youtube/callback`);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube https://www.googleapis.com/auth/youtube.readonly");
  url.searchParams.set("access_type", "offline");
  url.searchParams.set("prompt", "consent");
  url.searchParams.set("state", state);

  const res = NextResponse.redirect(url.toString());
  res.cookies.set("fk_yt_state", state, {
    httpOnly: true,
    secure: origin.startsWith("https:"),
    sameSite: "lax",
    path: "/api/admin/youtube",
    maxAge: 600,
  });
  return res;
}
