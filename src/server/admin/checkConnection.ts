import type { AdminSettings, Channel, ConnectionCheck } from "@/types/admin";
import { GRAPH, graphError } from "./meta";

/** Tries the saved keys of one platform without posting anything, and says in plain words what it found. */

const POST_PERMISSIONS: Record<"facebook" | "instagram", string[]> = {
  facebook: ["pages_show_list", "pages_read_engagement", "pages_manage_posts"],
  instagram: ["instagram_basic", "instagram_content_publish", "pages_read_engagement"],
};

const day = (seconds: number) => new Date(seconds * 1000).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
const graph = (path: string, params: Record<string, string>, token: string) =>
  fetch(`${GRAPH}/${path}?${new URLSearchParams({ ...params, access_token: token })}`);

interface TokenInfo {
  scopes?: string[];
  expires_at?: number;
  data_access_expires_at?: number;
}

/** Permissions and expiry of a token. Meta does not promise this answer for every token, so null means "unknown". */
async function tokenInfo(token: string): Promise<TokenInfo | null> {
  const res = await graph("debug_token", { input_token: token }, token);
  if (!res.ok) {
    console.warn("[admin] token details not available", res.status);
    return null;
  }
  return ((await res.json()) as { data?: TokenInfo }).data ?? null;
}

async function verdict(platform: "facebook" | "instagram", token: string, found: string): Promise<ConnectionCheck> {
  const info = await tokenInfo(token);
  if (!info?.scopes) return { state: "warning", message: `${found} Meta did not say which permissions the token has or when it expires, so only a test post proves that posting works.` };
  const missing = POST_PERMISSIONS[platform].filter((p) => !info.scopes!.includes(p));
  if (missing.length) return { state: "error", message: `${found} But the token cannot post: it is missing ${missing.join(", ")}. Make a new token with these ticked.` };
  if (info.expires_at) {
    return { state: "warning", message: `${found} It can post, but the token stops working on ${day(info.expires_at)}. Use a long-lived Page token, which has no end date.` };
  }
  const review = info.data_access_expires_at ? ` Meta may ask for a new token after ${day(info.data_access_expires_at)}.` : "";
  return { state: "ok", message: `${found} The token has every permission needed and no end date.${review}` };
}

async function checkFacebook(s: AdminSettings): Promise<ConnectionCheck> {
  const id = s.facebookPageId;
  const token = s.facebookPageToken;
  if (!id || !token) return { state: "missing", message: `Missing: ${[!id && "Facebook Page ID", !token && "Facebook Page access token"].filter(Boolean).join(" and ")}.` };
  // "me" is the owner of the token: for a Page token that is the Page itself.
  const res = await graph("me", { fields: "id,name" }, token);
  if (!res.ok) return { state: "error", message: await graphError("Facebook", res) };
  const me = (await res.json()) as { id?: string; name?: string };
  if (me.id !== id) {
    return { state: "error", message: `The token belongs to “${me.name ?? "someone else"}” (ID ${me.id ?? "unknown"}), not to the Page ID you entered. Either the ID is wrong, or this is a personal token instead of a Page token.` };
  }
  return verdict("facebook", token, `Found the Page “${me.name}”.`);
}

/** The Instagram account linked to the Facebook Page, so nobody has to hunt for its ID. */
async function findInstagramId(s: AdminSettings): Promise<ConnectionCheck> {
  if (!s.facebookPageId || !s.facebookPageToken) return { state: "missing", message: "Missing: Instagram account ID. Fill in the Facebook keys first, then check again and the ID is shown here." };
  const res = await graph(s.facebookPageId, { fields: "instagram_business_account{id,username}" }, s.facebookPageToken);
  if (!res.ok) return { state: "error", message: await graphError("Facebook", res) };
  const linked = ((await res.json()) as { instagram_business_account?: { id: string; username?: string } }).instagram_business_account;
  return linked
    ? { state: "missing", message: `The Instagram account linked to your Page is @${linked.username ?? "unknown"}. Paste this into “Instagram account ID” in Sanity: ${linked.id}` }
    : { state: "missing", message: "No Instagram account was found on your Facebook Page. Link a Business or Creator account to the Page, make a new token with the Instagram permissions ticked, then check again." };
}

async function checkInstagram(s: AdminSettings): Promise<ConnectionCheck> {
  const id = s.instagramUserId;
  const token = s.instagramToken;
  if (!token) return { state: "missing", message: "Missing: the access token. Fill in the Facebook Page access token; it works for Instagram too." };
  if (!id) return findInstagramId(s);
  const res = await graph(id, { fields: "username" }, token);
  if (!res.ok) return { state: "error", message: await graphError("Instagram", res) };
  const { username } = (await res.json()) as { username?: string };
  return verdict("instagram", token, `Found the account @${username ?? id}.`);
}

async function checkYouTube(s: AdminSettings): Promise<ConnectionCheck> {
  if (!s.youtubeClientId || !s.youtubeClientSecret) return { state: "missing", message: "Missing: the Google client ID and secret." };
  if (!s.youtubeRefreshToken) return { state: "missing", message: "The Google keys are there. Press Connect YouTube to finish." };
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: s.youtubeClientId, client_secret: s.youtubeClientSecret, refresh_token: s.youtubeRefreshToken, grant_type: "refresh_token" }),
  });
  if (!res.ok) return { state: "error", message: "Google no longer accepts this connection. Press Reconnect YouTube." };
  const { access_token: accessToken = "" } = (await res.json()) as { access_token?: string };
  const ch = await fetch("https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true", { headers: { Authorization: `Bearer ${accessToken}` } });
  if (!ch.ok) return { state: "error", message: `YouTube did not answer the check (${ch.status}). Try again, then press Reconnect YouTube.` };
  const title = ((await ch.json()) as { items?: { snippet?: { title?: string } }[] }).items?.[0]?.snippet?.title;
  if (!title) return { state: "error", message: "This Google account has no YouTube channel. Reconnect with the account that owns the channel." };
  return { state: "ok", message: `Working. Videos go to the channel “${title}”.` };
}

export async function checkConnection(channel: Channel, s: AdminSettings): Promise<ConnectionCheck> {
  if (channel === "youtube") return checkYouTube(s);
  return channel === "facebook" ? checkFacebook(s) : checkInstagram(s);
}
