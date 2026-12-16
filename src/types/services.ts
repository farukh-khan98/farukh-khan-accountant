import type { AccentHeading, Media } from "./common";

export interface ServicePageData {
  /** URL part: /services/<slug> */
  slug: string;
  /** Matches the option in the contact form's service list */
  contactService: string;
  /** Short name used in menus, breadcrumbs and links */
  name: string;
  number: string;
  seo: { title: string; description: string; keywords: string[] };
  hero: {
    heading: AccentHeading;
    description: string;
    /** Floating chips around the picture */
    chips: string[];
    /** Three short facts under the hero */
    stats: { value: string; label: string }[];
    image: Media;
  };
  overview: {
    heading: AccentHeading;
    paragraphs: string[];
    whoForHeading: string;
    whoFor: string[];
  };
  included: { heading: AccentHeading; description: string; items: { title: string; text: string }[] };
  documents: { heading: AccentHeading; description: string; items: string[]; note: string };
  /** Short line on the "Explore other services" cards (defaults to the start of the hero text) */
  summary?: string;
  /** Small fixed texts on the page; all editable */
  labels: {
    breadcrumbServices: string;
    heroBadge: string;
    ctaLabel: string;
    whatsappLabel: string;
    toolsHeading: string;
    toolsText: string;
    faqHeading: AccentHeading;
    faqDescription: string;
    faqLinkLabel: string;
    otherHeading: AccentHeading;
    learnMoreLabel: string;
  };
  /** Slugs of free tools that help with this service */
  toolSlugs: string[];
  faq: { question: string; answer: string }[];
}
