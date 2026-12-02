/** Deep-merge CMS data over defaults. `null`/`undefined` values and empty arrays in the CMS fall back to defaults. */
export function mergeDefaults<T>(defaults: T, override: unknown): T {
  if (override === null || override === undefined) return defaults;
  if (Array.isArray(defaults)) {
    if (!Array.isArray(override) || !override.length) return defaults;
    // Merge item-by-item so a CMS item missing a newer field still gets the default for it.
    return override.map((item, i) => (defaults[i] === undefined ? item : mergeDefaults(defaults[i], item))) as T;
  }
  if (typeof defaults === "object" && defaults !== null) {
    if (typeof override !== "object") return defaults;
    const out: Record<string, unknown> = { ...(defaults as Record<string, unknown>) };
    for (const key of Object.keys(override as object)) {
      out[key] = mergeDefaults((defaults as Record<string, unknown>)[key], (override as Record<string, unknown>)[key]);
    }
    return out as T;
  }
  return override as T;
}
