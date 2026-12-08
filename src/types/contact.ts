import type { AccentHeading } from "./common";
import type { ContactData } from "./home";

export interface ContactSeo {
  title: string;
  description: string;
}

/** The /contact/thank-you page shown after the form is sent. */
export interface ThankYouData {
  heading: AccentHeading;
  description: string;
  buttonLabel: string;
}

export interface ContactPageData {
  seo: ContactSeo;
  contact: ContactData;
  thankYou: ThankYouData;
}
