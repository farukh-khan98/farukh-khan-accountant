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
  }
}`);

export const CONTACT_QUERY = defineQuery(`*[_id == "contactPage"][0]{
  seo,
  thankYou,
  contact{
    heading, description, details, serviceOptions, form,
    "bgImage": bgImage${MEDIA},
    help{ heading, "cards": cards[]{ label, value, href, "image": image${MEDIA} } }
  }
}`);

export const ABOUT_QUERY = defineQuery(`*[_id == "aboutPage"][0]{
  seo,
  hero{
    heading, description, cta, experience, current,
    "texture": texture${MEDIA},
    "rays": rays${MEDIA},
    "portrait": portrait${MEDIA},
    "arrow": arrow${MEDIA}
  },
  ticker{ items, "star": star${MEDIA} },
  story{
    heading, quote, body, whyLabel, howLabel, signature, role,
    "whyArrow": whyArrow${MEDIA},
    "howArrow": howArrow${MEDIA},
    "photo": photo${MEDIA}
  },
  learning{
    heading, description,
    "cards": cards[]{ title, text, imagePosition, "image": image${MEDIA} }
  },
  expertise{
    heading, description, items,
    "image": image${MEDIA}
  },
  process{
    heading, description,
    "rays": rays${MEDIA},
    "triangle": triangle${MEDIA},
    "steps": steps[]{ number, title, text, "icon": icon${MEDIA} }
  },
  trust{
    heading, description, values,
    learn{ eyebrow, heading, text, cta, link, "logo": logo${MEDIA} }
  },
  faq{
    heading, items,
    badge{ text, linkLabel, href, "avatar": avatar${MEDIA} }
  }
}`);

export const EXPERTISE_QUERY = defineQuery(`*[_id == "expertisePage"][0]{
  seo,
  hero{
    heading, description, cta, usedTools,
    "texture": texture${MEDIA},
    "logos": logos[]{ "image": image${MEDIA} }
  },
  services{
    heading, description,
    "items": items[]{ tab, number, title, text, checklist, ctaLabel, ctaHref, "image": image${MEDIA} }
  },
  process{
    heading, description,
    "rays": rays${MEDIA},
    "paper": paper${MEDIA},
    "paperBadge": paperBadge${MEDIA},
    "icons": icons[]${MEDIA},
    steps
  },
  faq{ heading, description, items, footerLink }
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

export const TOOLS_HUB_QUERY = defineQuery(`*[_id == "toolsHub"][0]{
  seo, heading, intro, trustChips, groups, faqs, disclaimer,
  "heroTexture": heroTexture${MEDIA},
  "heroRays": heroRays${MEDIA}
}`);

export const TOOLS_LIST_QUERY = defineQuery(`*[_type == "tool" && status != "hidden"]{
  title, slug, shortDescription, icon, badge, seo, heading, lead,
  howItWorks, formulaText, workedExample, faqs, relatedSlugs,
  ctaText, ctaLabel, updatedAt, status, usesTaxConfig, isFileTool
}`);

export const TOOL_BY_SLUG_QUERY = defineQuery(`*[_type == "tool" && slug == $slug][0]{
  title, slug, shortDescription, icon, badge, seo, heading, lead,
  howItWorks, formulaText, workedExample, faqs, relatedSlugs,
  ctaText, ctaLabel, updatedAt, status, usesTaxConfig, isFileTool
}`);

export const TAX_CONFIG_QUERY = defineQuery(`*[_id == "taxConfig"][0]{
  meta, gstRates, gstCessNotes, gstStates, tdsSections,
  incomeTaxYears, interestFeeRules, depreciation, disclaimer
}`);

export const COMPLIANCE_DATES_QUERY = defineQuery(`*[_type == "complianceDate"] | order(dueDate asc){
  id, title, form, category, appliesTo, dueDate, period, extendedTo, notes, source
}`);

export const INSIGHTS_PAGE_QUERY = defineQuery(`*[_id == "insightsPage"][0]{
  seo,
  hero{ heading, description, cta, "texture": texture${MEDIA} },
  list,
  detail
}`);

/** Card fields shared by the list, related posts and the homepage. Reading time is about 200 words a minute. */
const POST_SUMMARY = `{
  title,
  "slug": slug.current,
  "category": coalesce(category->title, ""),
  "categoryOrder": category->order,
  excerpt,
  "image": coverImage${MEDIA},
  publishedAt,
  "readTime": coalesce(readTimeMinutes, math::max([1, round(length(string::split(pt::text(body), " ")) / 200)]))
}`;

export const POSTS_QUERY = defineQuery(`*[_type == "post" && defined(slug.current) && defined(coverImage.asset)] | order(publishedAt desc)[0...200]${POST_SUMMARY}`);

export const POST_BY_SLUG_QUERY = defineQuery(`*[_type == "post" && slug.current == $slug][0]{
  ...${POST_SUMMARY},
  updatedAt,
  seo,
  "relatedPosts": relatedPosts[]->${POST_SUMMARY},
  body[]{
    ...,
    _type == "mediaImage" => {
      "src": asset->url,
      "alt": coalesce(alt, ""),
      "width": asset->metadata.dimensions.width,
      "height": asset->metadata.dimensions.height
    }
  }
}`);

export const VIDEOS_PAGE_QUERY = defineQuery(`*[_id == "videosPage"][0]{
  seo,
  channel{ name, handle, url, subscribeLabel, tagline, bannerTopics, videosLabel, "photo": photo${MEDIA}, "avatar": avatar${MEDIA} },
  hero{ description },
  tabs,
  shorts,
  list,
  detail
}`);

/** Card fields for a video. The picture comes from YouTube, so there is no image to resolve. */
const VIDEO_SUMMARY = `{
  youtubeId,
  title,
  "slug": slug.current,
  "description": coalesce(description, ""),
  publishedAt,
  "format": coalesce(format, "video"),
  "level": coalesce(level, "basic"),
  "topics": coalesce(topics, []),
  "featured": coalesce(featured, false),
  durationSeconds,
  episode,
  "series": series->{ title, "slug": slug.current }
}`;

export const VIDEOS_QUERY = defineQuery(`*[_type == "video" && defined(slug.current) && defined(youtubeId)] | order(featured desc, publishedAt desc)[0...300]${VIDEO_SUMMARY}`);

export const VIDEO_BY_SLUG_QUERY = defineQuery(`*[_type == "video" && slug.current == $slug][0]{
  ...${VIDEO_SUMMARY},
  summary, transcript, dayType, seo
}`);

export const VIDEO_SERIES_QUERY = defineQuery(`*[_type == "videoSeries" && defined(slug.current)] | order(order asc, title asc){
  title,
  "slug": slug.current,
  description,
  "level": coalesce(level, "basic"),
  "order": coalesce(order, 100),
  "count": count(*[_type == "video" && references(^._id)])
}`);
