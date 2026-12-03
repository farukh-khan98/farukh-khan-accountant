import type { AccentHeading, Cta, Media } from "./common";

export interface AboutHeroData {
  /** Soft ledger-numbers + swirl texture behind the whole hero (decorative) */
  texture: Media;
  /** Light rays at the top right (decorative) */
  rays: Media;
  heading: AccentHeading;
  description: string;
  cta: Cta;
  portrait: Media;
  /** Hand-drawn arrow pointing at the "currently" card (decorative) */
  arrow: Media;
  experience: { label: string; value: string; text: string };
  current: { label: string; title: string; text: string };
}

export interface TickerData {
  items: string[];
  /** Four-point star between the items (decorative) */
  star: Media;
}

export interface StoryData {
  heading: AccentHeading;
  quote: string;
  body: string;
  whyLabel: string;
  howLabel: string;
  whyArrow: Media;
  howArrow: Media;
  signature: string;
  role: string;
  photo: Media;
}

export interface LearningCard {
  title: string;
  text: string;
  image: Media;
  /** The middle card shows its text first and the photo below */
  imagePosition: "top" | "bottom";
}

export interface LearningData {
  heading: AccentHeading;
  description: string;
  cards: LearningCard[];
}

export interface ExpertiseItem {
  number: string;
  title: string;
  text: string;
}

export interface ExpertiseData {
  image: Media;
  heading: AccentHeading;
  description: string;
  items: ExpertiseItem[];
}

export interface ProcessStep {
  number: string;
  title: string;
  text: string;
  icon: Media;
}

export interface ProcessData {
  rays: Media;
  heading: AccentHeading;
  description: string;
  /** Three stacked blue triangles (SVG) */
  triangle: Media;
  steps: ProcessStep[];
}

export interface TrustValue {
  title: string;
  text: string;
}

export interface LearnCardData {
  logo: Media;
  eyebrow: string;
  heading: AccentHeading;
  text: string;
  cta: Cta;
  /** Small underlined link at the bottom of the envelope */
  link: Cta;
}

export interface TrustData {
  heading: AccentHeading;
  description: string;
  values: TrustValue[];
  learn: LearnCardData;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface FaqData {
  heading: AccentHeading;
  badge: { avatar: Media; text: string; linkLabel: string; href: string };
  items: FaqItem[];
}

export interface AboutSeo {
  title: string;
  description: string;
}

export interface AboutPageData {
  seo: AboutSeo;
  hero: AboutHeroData;
  ticker: TickerData;
  story: StoryData;
  learning: LearningData;
  expertise: ExpertiseData;
  process: ProcessData;
  trust: TrustData;
  faq: FaqData;
}

export type { Cta };
