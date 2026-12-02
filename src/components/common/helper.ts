/** Join class names, skipping falsy values. */
export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

/** Convert a width/height pair to a CSS aspect-ratio string. */
export function ratio(width: number, height: number) {
  return `${width} / ${height}`;
}
