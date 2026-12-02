/** Image shape shared by static data and Sanity queries. */
export interface Media {
  src: string;
  alt: string;
  width: number;
  height: number;
}

export interface Cta {
  label: string;
  href: string;
}

/** Heading with an italic accent part: "Beyond Numbers," + "Financial Confidence." */
export interface AccentHeading {
  lead: string;
  accent: string;
  /** Optional text after the accent */
  tail?: string;
}
