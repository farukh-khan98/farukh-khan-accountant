import { defaultTools } from "@/data/tools";
import { absoluteUrl } from "@/lib/seo";
import { getContactPage, getPosts, getServicePages, getSiteSettings } from "@/sanity/lib/fetch";

// Built once at deploy time, so it costs the Worker nothing per visit.
export const dynamic = "force-static";

/** /llms.txt: a short, Markdown guide to the site for AI assistants (llmstxt.org format). */
export async function GET() {
  const [site, posts, contact, servicePages] = await Promise.all([getSiteSettings(), getPosts(), getContactPage(), getServicePages()]);
  const details = contact.contact.details.map((d) => `- ${d.label}: ${d.value}`).join("\n");
  const tools = defaultTools
    .filter((t) => t.status !== "hidden")
    .map((t) => `- [${t.title}](${absoluteUrl(`/tools/${t.slug}`)}): ${t.shortDescription}`)
    .join("\n");
  const serviceLinks = servicePages.map((s) => `- [${s.name}](${absoluteUrl(`/services/${s.slug}`)}): ${s.seo.description}`).join("\n");
  const articles = posts.map((p) => `- [${p.title}](${absoluteUrl(`/insights/${p.slug}`)})${p.excerpt ? `: ${p.excerpt}` : ""}`).join("\n");

  const body = `# Farukh Khan

> ${site.siteDescription}

Farukh Khan is an accountant based in ${site.seo.locality}, ${site.seo.region}, ${site.seo.country}, offering income tax (ITR), GST, TDS, bookkeeping and accounting services. This site has service information, free calculators and plain-language articles on Indian tax and compliance. Figures in the calculators are estimates, not professional advice.

## Main pages
- [Home](${absoluteUrl("/")}): overview of services and experience
- [About](${absoluteUrl("/about")}): background and approach
- [Services](${absoluteUrl("/services")}): all services, process and FAQs
- [Free tools](${absoluteUrl("/tools")}): calculators and utilities
- [Insights](${absoluteUrl("/insights")}): articles
- [Contact](${absoluteUrl("/contact")}): send a message or call

## Contact
${details}
${site.seo.phone ? `- Phone: ${site.seo.phone}\n` : ""}- WhatsApp: https://wa.me/917876408306

## Service pages
${serviceLinks}

## Free tools
${tools}

## Articles
${articles}

## Optional
- [Full text of all articles](${absoluteUrl("/llms-full.txt")})
- [Sitemap](${absoluteUrl("/sitemap.xml")})
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
