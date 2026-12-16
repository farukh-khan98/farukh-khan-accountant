import type { AccentHeading, Cta, Media } from "./common";
import type { CtaBandData } from "@/components/common/CtaBand";

export interface Stat {
  value: string;
  label: string;
}

export interface SurveyRow {
  label: string;
  /** 0–100, width of the bar */
  percent: number;
  color: string;
}

export interface HeroData {
  /** Decorative light-ray background */
  bgImage: Media;
  heading: AccentHeading;
  description: string;
  cta: Cta;
  stats: Stat[];
  portrait: Media;
  badge: string;
  survey: { title: string; rows: SurveyRow[] };
  chat: { title: string; message: string };
}

export interface LogoStripData {
  logos: Media[];
}

export interface ExperienceCard {
  /** Timeline label shown on mobile, e.g. "2017-2021" */
  period: string;
  title: string;
  subtitle: string;
  description: string;
  image?: Media;
  cta?: Cta;
}

export interface ExperienceData {
  /** Desktop career-chart artwork (SVG) */
  chartImage: Media;
  heading: AccentHeading;
  description: string;
  education: ExperienceCard;
  accountant: ExperienceCard;
  headOfFinance: ExperienceCard;
}

export type AboutIcon = "countdown" | "clock" | "report";

export interface AboutPoint {
  icon: AboutIcon;
  title: string;
  text: string;
}

export interface AboutData {
  bgImage: Media;
  heading: AccentHeading;
  intro: string;
  photo: Media;
  body: string;
  points: AboutPoint[];
}

export interface ServiceItem {
  title: string;
  text: string;
  image: Media;
}

export interface ServicesData {
  ringImage: Media;
  heading: AccentHeading;
  description: string;
  cta: Cta;
  items: ServiceItem[];
}

export interface ToolChip {
  label: string;
  /** center of the chip inside the card as % of card width/height */
  x: number;
  y: number;
  rotate: number;
}

export interface ToolGroup {
  title: string;
  background: Media;
  tone: "solid" | "glass";
  chips: ToolChip[];
}

export interface ToolsData {
  /** Decorative ring (two arcs) behind the cards */
  ringImage: Media;
  heading: AccentHeading;
  groups: ToolGroup[];
}

export interface BlogPost {
  tag: string;
  title: string;
  href: string;
  image: Media;
}

export interface BlogData {
  readMoreLabel: string;
  heading: AccentHeading;
  description: string;
  cta: Cta;
  posts: BlogPost[];
}

export interface ContactDetail {
  type: "email" | "linkedin" | "location";
  label: string;
  value: string;
  href?: string;
}

export interface ContactFormCopy {
  nameLabel: string;
  emailLabel: string;
  phoneLabel: string;
  serviceLabel: string;
  servicePlaceholder: string;
  messageLabel: string;
  submitLabel: string;
  sendingLabel: string;
  successMessage: string;
  errorMessage: string;
  invalidMessage: string;
  namePlaceholder: string;
  emailPlaceholder: string;
  phonePlaceholder: string;
  messagePlaceholder: string;
  nameError: string;
  emailError: string;
  phoneError: string;
  serviceError: string;
  messageError: string;
}

/** One card in the "We're here to help" row (Email, WhatsApp, Location, Phone). */
export interface HelpCard {
  image: Media;
  label: string;
  value: string;
  /** Makes the whole card a link (mailto:, tel:, WhatsApp...) */
  href?: string;
}

export interface ContactData {
  bgImage: Media;
  heading: AccentHeading;
  description: string;
  details: ContactDetail[];
  serviceOptions: string[];
  form: ContactFormCopy;
  help: { heading: AccentHeading; cards: HelpCard[] };
}

export interface NavLink {
  label: string;
  href: string;
}

export interface SeoSettings {
  keywords: string[];
  /** Optional social-share image; a generated one is used when empty. */
  ogImage?: Media | null;
  businessType: string;
  locality: string;
  region: string;
  country: string;
  phone: string;
  streetAddress?: string;
  postalCode?: string;
  openingHours?: string[];
  priceRange?: string;
  mapUrl?: string;
  sameAs: string[];
  areaServed: string[];
}

export interface ErrorPageCopy {
  /** Big number shown behind the heading, e.g. "404" */
  code: string;
  heading: AccentHeading;
  description: string;
  primaryLabel: string;
  secondaryLabel: string;
}

export interface ErrorPagesSettings {
  notFound: ErrorPageCopy & { primaryHref: string; secondaryHref: string };
  error: ErrorPageCopy & { primaryHref: string };
}

export interface SiteSettings {
  seo: SeoSettings;
  errorPages: ErrorPagesSettings;
  siteTitle: string;
  siteDescription: string;
  logo: Media;
  logoAlt: string;
  nav: NavLink[];
  cvLabel: string;
  cvHref: string;
  footerWordmark: Media;
  copyright: string;
  ctaBand: CtaBandData;
}

export interface HomePageData {
  hero: HeroData;
  logoStrip: LogoStripData;
  about: AboutData;
  services: ServicesData;
  experience: ExperienceData;
  tools: ToolsData;
  blog: BlogData;
  site: SiteSettings;
}

export type { AccentHeading };
