/** Join class names, skipping falsy values. */
export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

/** Convert a width/height pair to a CSS aspect-ratio string. */
export function ratio(width: number, height: number) {
  return `${width} / ${height}`;
}

export type RevealVariant = "up" | "left" | "right" | "card" | "image" | "rise" | "fade";

/** Spread onto an element to fade/slide it in when it scrolls into view (see ScrollReveal). `delay` is in ms, for staggering. */
export function reveal(variant: RevealVariant = "up", delay = 0) {
  return { "data-reveal": variant, ...(delay ? { "data-reveal-delay": String(delay) } : {}) } as const;
}
