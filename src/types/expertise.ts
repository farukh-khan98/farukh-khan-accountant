import type { AccentHeading, Cta, Media } from "./common";

export interface ToolLogo {
  /** Logo shown in a white circle on the orbit (alt text = tool name) */
  image: Media;
}

export interface UsedToolChip {
  label: string;
}

export interface ExpertiseHeroData {
  /** Faint leaf-shadow texture behind the hero (decorative) */
  texture: Media;
  heading: AccentHeading;
  description: string;
  cta: Cta;
  /** Logos that glide along the big arc */
  logos: ToolLogo[];
  usedTools: { title: string; chips: UsedToolChip[] };
}

export interface ServiceTab {
  /** Short label on the tab, e.g. "Income Tax" */
  tab: string;
  number: string;
  title: string;
  text: string;
  checklist: string[];
  image: Media;
  ctaLabel: string;
  ctaHref: string;
}

export interface ServicesTabsData {
  heading: AccentHeading;
  description: string;
  items: ServiceTab[];
}

export interface ProcessStepData {
  label: string;
  title: string;
  text: string;
}

export interface ExpertiseProcessData {
  rays: Media;
  heading: AccentHeading;
  description: string;
  /** Folded paper icon that travels along the path (decorative) */
  paper: Media;
  paperBadge: Media;
  /** Icons that replace the paper at stops 2, 3 and 4 */
  icons: Media[];
  steps: ProcessStepData[];
}

export interface NotepadQuestion {
  question: string;
  answer: string;
}

export interface NotepadFaqData {
  heading: AccentHeading;
  description: string;
  items: NotepadQuestion[];
  footerLink: Cta;
}

export interface ExpertiseSeo {
  title: string;
  description: string;
}

export interface ExpertisePageData {
  seo: ExpertiseSeo;
  hero: ExpertiseHeroData;
  services: ServicesTabsData;
  process: ExpertiseProcessData;
  faq: NotepadFaqData;
}
