/** Safe client-only localStorage helpers. Nothing is ever sent to a server. */

export function readLocalJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch (err) {
    console.debug(`[storage] Failed reading ${key}`, err);
    return fallback;
  }
}

export function hasLocalKey(key: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(key) !== null;
  } catch (err) {
    console.debug(`[storage] Failed checking ${key}`, err);
    return false;
  }
}

export function writeLocalJson(key: string, value: unknown): boolean {
  if (typeof window === "undefined") return false;
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.debug(`[storage] Failed writing ${key}`, err);
    return false;
  }
}

export function removeLocalKey(key: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(key);
  } catch (err) {
    console.debug(`[storage] Failed removing ${key}`, err);
  }
}
