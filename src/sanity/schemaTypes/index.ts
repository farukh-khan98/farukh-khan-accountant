import type { SchemaTypeDefinition } from "sanity";
import { adminSettings } from "./documents/adminSettings";
import { adminVideo } from "./documents/adminVideo";
import { aboutPage } from "./documents/aboutPage";
import { contactPage } from "./documents/contactPage";
import { expertisePage } from "./documents/expertisePage";
import { complianceDate } from "./documents/complianceDate";
import { contactSubmission } from "./documents/contactSubmission";
import { homePage } from "./documents/homePage";
import { insightsPage } from "./documents/insightsPage";
import { newsletterSubscriber } from "./documents/newsletterSubscriber";
import { postDocument } from "./documents/post";
import { postCategory } from "./documents/postCategory";
import { servicePage } from "./documents/servicePage";
import { siteSettings } from "./documents/siteSettings";
import { taxConfig } from "./documents/taxConfig";
import { toolDocument } from "./documents/tool";
import { toolsHub } from "./documents/toolsHub";
import { accentHeading, cta, mediaImage } from "./objects/shared";
import { aboutSection } from "./sections/about";
import { aboutPageSections } from "./sections/aboutPage";
import { expertisePageSections } from "./sections/expertisePage";
import { blogSection } from "./sections/blog";
import { contactSection } from "./sections/contact";
import { experienceSection } from "./sections/experience";
import { heroSection } from "./sections/hero";
import { logoStripSection } from "./sections/logoStrip";
import { servicesSection } from "./sections/services";
import { toolsSection } from "./sections/tools";

export const schemaTypes: SchemaTypeDefinition[] = [
  // documents
  homePage,
  aboutPage,
  expertisePage,
  contactPage,
  servicePage,
  insightsPage,
  postDocument,
  postCategory,
  siteSettings,
  contactSubmission,
  newsletterSubscriber,
  toolsHub,
  toolDocument,
  taxConfig,
  complianceDate,
  adminSettings,
  adminVideo,
  // shared objects
  accentHeading,
  cta,
  mediaImage,
  // homepage sections
  heroSection,
  logoStripSection,
  aboutSection,
  servicesSection,
  experienceSection,
  toolsSection,
  blogSection,
  contactSection,
  // about-page sections
  ...aboutPageSections,
  // expertise-page sections
  ...expertisePageSections,
];
