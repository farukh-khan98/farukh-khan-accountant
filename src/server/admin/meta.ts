/**
 * Meta's Graph API. Versions are switched off about two years after release (v21.0 on 21 January 2027);
 * dates: https://developers.facebook.com/docs/graph-api/changelog
 */
export const GRAPH = "https://graph.facebook.com/v27.0";

export interface GraphErrorBody {
  message?: string;
  code?: number;
  error_subcode?: number;
  error_user_msg?: string;
}

/** What the owner has to do about an error from Facebook or Instagram. Never contains a token. */
export function explainGraphError(platform: string, status: number, e: GraphErrorBody): string {
  const code = e.code ?? 0;
  const detail = (e.error_user_msg || e.message || "no reason given").replace(/EA[A-Za-z0-9]{20,}/g, "[token]").slice(0, 220);
  if (code === 190 || code === 102) return `${platform}: the access token has expired or was cancelled. Put a new one in Sanity → Admin settings. (${detail})`;
  if (code === 10 || code === 3 || (code >= 200 && code < 300)) return `${platform}: the access token is missing a permission. Make a new one with every permission ticked. (${detail})`;
  if (code === 9 || code === 4 || code === 17 || code === 32 || code === 613) return `${platform}: too many posts or requests for now. Try again later. (${detail})`;
  if (code === 100 && e.error_subcode === 33) return `${platform}: the ID is wrong, or this token may not use it. Check the ID in Sanity → Admin settings. (${detail})`;
  return `${platform} said no (${status}${code ? `, code ${code}` : ""}): ${detail}`;
}

export async function graphError(platform: string, res: Response): Promise<string> {
  const text = await res.text().catch((e: unknown) => {
    console.error(`[admin] could not read the ${platform} error`, e);
    return "";
  });
  let body: GraphErrorBody = {};
  try {
    body = (JSON.parse(text) as { error?: GraphErrorBody }).error ?? {};
  } catch {
    body = { message: text.slice(0, 200) }; // not JSON: show what came back
  }
  return explainGraphError(platform, res.status, body);
}
