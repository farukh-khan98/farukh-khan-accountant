import type { ContactData } from "./home";

export interface ContactSeo {
  title: string;
  description: string;
}

export interface ContactPageData {
  seo: ContactSeo;
  contact: ContactData;
}
