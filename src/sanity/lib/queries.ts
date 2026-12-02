import { defineQuery } from "next-sanity";

/** Projection that turns a Sanity image into the site's `Media` shape ({ src, alt, width, height }). */
const MEDIA = `{
  "src": asset->url,
  "alt": coalesce(alt, ""),
  "width": asset->metadata.dimensions.width,
  "height": asset->metadata.dimensions.height
}`;

export const HOME_QUERY = defineQuery(`*[_id == "homePage"][0]{
  hero{
    heading, description, cta, stats, badge, survey, chat,
    "bgImage": bgImage${MEDIA},
    "portrait": portrait${MEDIA}
  },
  logoStrip{ "logos": logos[]${MEDIA} },
  about{
    heading, intro, body, points,
    "bgImage": bgImage${MEDIA},
    "photo": photo${MEDIA}
  },
  services{
    heading, description, cta,
    "ringImage": ringImage${MEDIA},
    "items": items[]{ title, text, "image": image${MEDIA} }
  },
  experience{
    heading, description, education, accountant,
    "chartImage": chartImage${MEDIA},
    headOfFinance{ title, subtitle, description, cta, "image": image${MEDIA} }
  },
  tools{
    heading,
    "ringImage": ringImage${MEDIA},
    "groups": groups[]{ title, tone, chips, "background": background${MEDIA} }
  },
  blog{
    heading, description, cta, readMoreLabel,
    "posts": posts[]{ tag, title, href, "image": image${MEDIA} }
  },
  contact{
    heading, description, details, serviceOptions, form,
    "bgImage": bgImage${MEDIA}
  }
}`);

export const SITE_QUERY = defineQuery(`*[_id == "siteSettings"][0]{
  siteTitle, siteDescription, logoAlt, nav, cvLabel, cvHref, copyright,
  errorPages,
  seo{ keywords, businessType, locality, region, country, phone, sameAs, areaServed, "ogImage": ogImage${MEDIA} },
  "logo": logo${MEDIA},
  "footerWordmark": footerWordmark${MEDIA},
  ctaBand{
    heading, description, primary, secondary,
    "secondaryIcon": secondaryIcon${MEDIA},
    "ringLeft": ringLeft${MEDIA},
    "ringRight": ringRight${MEDIA}
  }
}`);
