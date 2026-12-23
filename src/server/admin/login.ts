import { hmacHex, safeEqual } from "./crypto";
import { SETTINGS_ID, clearSettingsCache, sanityWriteClient } from "./store";

/**
 * Who may sign in to /admin.
 *
 * The owner types an email and a password in Sanity Studio → Admin settings. The typed password is only a hand-over:
 * at the next sign-in or cron run (every 5 minutes) the live site replaces it with a salted fingerprint and empties the
 * field. The fingerprint is keyed with ADMIN_SESSION_SECRET, so somebody who can read Sanity cannot test guesses on it.
 * (A slow hash such as PBKDF2 would go over the 10 ms of CPU time a request gets on Cloudflare's free plan.)
 */
interface LoginDoc {
  _rev?: string;
  loginEmail?: string;
  password?: string;
  passwordHash?: string;
}

export interface Login {
  /** Missing until somebody sets it: then the password alone decides, so nobody is locked out by the update. */
  email?: string;
  /** Typed in Sanity (or ADMIN_PASSWORD) and not protected yet. Wins over the fingerprint: it is newer. */
  password?: string;
  passwordHash?: string;
  rev?: string;
}

export const normalizeEmail = (s: string) => s.trim().toLowerCase();

const isLive = () => process.env.NODE_ENV === "production";

let cache: { at: number; value: Login } | null = null;
const TTL_MS = 10_000;

/** Throws when Sanity cannot be read, so an outage never falls back to an older password. */
export async function getLogin(fresh = false): Promise<Login> {
  const envEmail = normalizeEmail(process.env.ADMIN_EMAIL ?? "") || undefined;
  const envPassword = process.env.ADMIN_PASSWORD?.trim() || undefined;
  // On a developer's computer ADMIN_PASSWORD replaces the live login, which stays untouched.
  if (!isLive() && envPassword) return { email: envEmail, password: envPassword };

  if (!fresh && cache && Date.now() - cache.at < TTL_MS) return cache.value;
  const doc = (await sanityWriteClient().getDocument<LoginDoc>(SETTINGS_ID)) ?? ({} as LoginDoc);
  const typed = doc.password?.trim() || undefined;
  const value: Login = {
    email: normalizeEmail(doc.loginEmail ?? "") || envEmail,
    password: typed ?? (doc.passwordHash ? undefined : envPassword),
    passwordHash: typed ? undefined : doc.passwordHash,
    rev: typed ? doc._rev : undefined,
  };
  cache = { at: Date.now(), value };
  return value;
}

export async function hashPassword(password: string, salt: string = crypto.randomUUID()): Promise<string> {
  return `v1$${salt}$${await hmacHex(`admin-password|${salt}|${password}`)}`;
}

async function matchesHash(input: string, stored: string): Promise<boolean> {
  const [version, salt] = stored.split("$");
  return version === "v1" && Boolean(salt) && safeEqual(stored, await hashPassword(input, salt));
}

export async function checkLogin(login: Login, email: string, password: string): Promise<boolean> {
  const emailOk = !login.email || safeEqual(normalizeEmail(email), login.email);
  let passwordOk = false;
  if (password && login.password) passwordOk = safeEqual(password, login.password);
  else if (password && login.passwordHash) passwordOk = await matchesHash(password, login.passwordHash);
  return emailOk && passwordOk;
}

/** Part of every signed session: changing the email or the password signs every device out. */
export function credentialOf(login: Login): string | null {
  const secret = login.passwordHash ?? login.password;
  return secret ? `${login.email ?? ""}|${secret}` : null;
}

/**
 * Replaces a password typed in Sanity with its fingerprint. Only on the live site: a developer's computer has another
 * ADMIN_SESSION_SECRET, so a fingerprint made there would not work live. If saving fails, the typed one keeps working.
 */
export async function protectTypedPassword(login: Login): Promise<Login> {
  if (!isLive() || !login.password || !login.rev) return login;
  const passwordHash = await hashPassword(login.password);
  try {
    await sanityWriteClient()
      .patch(SETTINGS_ID, { ifRevisionID: login.rev }) // never wipes a password typed a moment later
      .set({ passwordHash, passwordChangedAt: new Date().toISOString() })
      .unset(["password"])
      .commit();
  } catch (error) {
    console.error("[admin] could not protect the typed password yet", error);
    return login;
  }
  cache = null;
  clearSettingsCache();
  return { email: login.email, passwordHash };
}
