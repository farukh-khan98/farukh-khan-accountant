function secret(): string {
  const s = process.env.ADMIN_SESSION_SECRET?.trim() || process.env.SANITY_API_WRITE_TOKEN?.trim();
  if (!s) throw new Error("Set ADMIN_SESSION_SECRET (or SANITY_API_WRITE_TOKEN) to sign admin sessions.");
  return s;
}

/** Keyed fingerprint (HMAC-SHA256) of a text: signs sessions and protects the stored password. */
export async function hmacHex(message: string): Promise<string> {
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
