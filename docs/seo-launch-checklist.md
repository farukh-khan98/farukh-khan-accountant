# SEO launch checklist (Hisar accountant)

No one can guarantee position #1. What decides local rankings is mostly Google Business Profile, reviews and relevance;
the site's job is to be fast, crawlable, clearly about "accountant in Hisar", and consistent with those profiles.

## Already done in the code
- Per-page title, description, canonical, Open Graph and Twitter cards; `lang="en-IN"`; robots rules.
- `sitemap.xml` (home, About, Expertise, Contact, Insights, Tools, every tool, every article) and `robots.txt`.
- Structured data: WebSite, Person, AccountingService (Hisar, Haryana, area served, offer catalog), BlogPosting, BreadcrumbList,
  Breadcrumbs on articles.
- Fast pages: trimmed fonts, optimised images, static rendering.

## Needed from the owner (not guessable, must be real)
1. Business phone number, full address (or "service area only"), opening hours. Then fill the SEO fields in Sanity
   (Site settings > SEO): phone, sameAs links. Do not publish an address that is not real.
2. Same name, address and phone everywhere (website, Google profile, directories).

## The day the domain is bought
1. Cloudflare > Workers & Pages > farukh-khan-accountant > Settings > Domains & Routes: add the custom domain.
2. Put `NEXT_PUBLIC_SITE_URL=https://yourdomain.com` in `.env.production`, then run `npm run deploy`.
   (Canonicals, sitemap, robots and structured data all follow this one setting.)
3. Add the domain to Resend and verify DNS, then set `CONTACT_FROM_EMAIL` to an address on it.
4. Google Search Console: add the domain property, verify by DNS, submit `https://yourdomain.com/sitemap.xml`.
5. Redirect the old *.workers.dev address to the new domain (Cloudflare redirect rule), or disable workers.dev.
6. Bing Webmaster Tools: import from Search Console.

## Off-site work (biggest ranking levers)
- Google Business Profile: category "Accountant" (add "Tax consultant", "Tax preparation service"), service area Hisar,
  website link, photos, services list, posts. Verify it.
- Ask real clients for Google reviews; reply to every review.
- Listings with identical name/address/phone: JustDial, Sulekha, IndiaMART, LinkedIn, ICAI/professional directories.
- Publish helpful articles regularly in Insights (GST due-date explainers, ITR guides for Hisar businesses).
- Link from LinkedIn and any local business pages to the site.
