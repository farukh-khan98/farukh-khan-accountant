import { absoluteUrl } from "@/lib/seo";
import { portableTextToMarkdown } from "@/lib/llms";
import { getPost, getPosts } from "@/sanity/lib/fetch";

// Built once at deploy time, so it costs the Worker nothing per visit.
export const dynamic = "force-static";

/** /llms-full.txt: every article as Markdown in one file, for AI assistants. */
export async function GET() {
  const posts = await getPosts();
  const full = await Promise.all(posts.map((p) => getPost(p.slug)));
  const sections = full
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .map((p) => `# ${p.title}\n\nURL: ${absoluteUrl(`/insights/${p.slug}`)}\nCategory: ${p.category}\nPublished: ${p.publishedAt.slice(0, 10)}${p.updatedAt ? `\nUpdated: ${p.updatedAt.slice(0, 10)}` : ""}\n\n${p.excerpt ? `${p.excerpt}\n\n` : ""}${portableTextToMarkdown(p.body)}`);
  const body = `# Farukh Khan: articles (full text)\n\nSource: ${absoluteUrl("/insights")}. Estimates and general information only, not professional advice.\n\n${sections.join("\n\n---\n\n")}\n`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
