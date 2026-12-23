import { NextResponse } from "next/server";
import { safeEqual } from "@/server/admin/crypto";
import { requireAdmin } from "@/server/admin/session";
import { getSettings, saveYoutubeConnection } from "@/server/admin/store";

export const dynamic = "force-dynamic";

/** Google sends the admin back here; the one-time code is swapped for a long-lived refresh token. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = url.origin;
  const back = (code: string) => {
    const res = NextResponse.redirect(`${origin}/admin?yt=${code}`);
    res.cookies.set("fk_yt_state", "", { path: "/api/admin/youtube", maxAge: 0 });
    return res;
  };

  if (await requireAdmin(request)) return NextResponse.redirect(`${origin}/admin/login`);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state") ?? "";
  const expected = /(?:^|;\s*)fk_yt_state=([^;]+)/.exec(request.headers.get("cookie") ?? "")?.[1] ?? "";
  if (!code) return back("cancelled");
  if (!expected || !safeEqual(state, expected)) return back("invalid_state");

  const s = await getSettings(true);
  if (!s.youtubeClientId || !s.youtubeClientSecret) return back("missing_client");

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: s.youtubeClientId,
      client_secret: s.youtubeClientSecret,
      redirect_uri: `${origin}/api/admin/youtube/callback`,
      grant_type: "authorization_code",
    }),
  });
  if (!tokenRes.ok) {
    console.error("[admin] YouTube token exchange failed", tokenRes.status, (await tokenRes.text()).slice(0, 200));
    return back("token_error");
  }
  const tokens = (await tokenRes.json()) as { access_token?: string; refresh_token?: string };
  const refreshToken = tokens.refresh_token || s.youtubeRefreshToken;
  if (!refreshToken) return back("no_refresh_token");

  let channel = "";
  if (tokens.access_token) {
    const ch = await fetch("https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    }).catch((e) => {
      console.error("[admin] YouTube channel lookup failed", e);
      return null;
    });
    if (ch?.ok) {
      const sn = ((await ch.json()) as { items?: { snippet?: { title?: string; customUrl?: string } }[] }).items?.[0]?.snippet;
      channel = sn?.customUrl || sn?.title || "";
    }
  }
  try {
    await saveYoutubeConnection(refreshToken, channel);
  } catch (error) {
    console.error("[admin] could not save YouTube connection", error);
    return back("save_error");
  }
  return back("connected");
}
