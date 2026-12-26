import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FigmaCalendarIcon, FigmaClockIcon } from "@/components/insights/InsightIcons";
import JsonLd from "@/components/common/JsonLd";
import MediaImage from "@/components/common/MediaImage";
import SectionHeading from "@/components/common/SectionHeading";
import { after, reveal } from "@/components/common/helper";
import ArticleBody from "@/components/insights/ArticleBody";
import ArticleSkeleton from "@/components/insights/ArticleSkeleton";
import ArticleSidebar, { MobileToc, ShareButtons, ShareIconButton } from "@/components/insights/ArticleSidebar";
import NewsletterBox from "@/components/insights/NewsletterBox";
import PostCard from "@/components/insights/PostCard";
import { buildToc, formatDate, INTRO_ID } from "@/lib/insights";
import { absoluteUrl, siteUrl, defaultOgImage } from "@/lib/seo";
import { getInsightsPage, getPost, getPosts, getSiteSettings } from "@/sanity/lib/fetch";

export async function generateStaticParams() {
  const posts = await getPosts();
  return posts.map((p) => ({ slug: p.slug }));
}

/** Sanity images can be cropped to the social-card shape by the CDN. */
const social = (src: string) => (src.startsWith("https://cdn.sanity.io/") ? `${src}?w=1200&h=630&fit=crop&auto=format` : src);

export async function generateMetadata({ params }: PageProps<"/insights/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const [post, site] = await Promise.all([getPost(slug), getSiteSettings()]);
  if (!post) return { title: "Article not found", robots: { index: false } };

  const title = post.seo?.title || post.title;
  const description = post.seo?.description || post.excerpt || undefined;
  const path = `/insights/${post.slug}`;
  const cover = post.image?.src ? [{ url: social(post.image.src), width: 1200, height: 630, alt: post.image.alt || post.title }] : site.seo.ogImage?.src ? [{ url: site.seo.ogImage.src }] : defaultOgImage;

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "article",
      siteName: "Farukh Khan",
      title,
      description,
      locale: "en_IN",
      url: path,
      publishedTime: post.publishedAt,
      ...(post.updatedAt ? { modifiedTime: post.updatedAt } : {}),
      authors: ["Farukh Khan"],
      ...(cover ? { images: cover } : {}),
    },
    twitter: { card: "summary_large_image", title, description, ...(cover ? { images: cover.map((i) => i.url) } : {}) },
  };
}

export default function InsightPage({ params }: PageProps<"/insights/[slug]">) {
  // `params` is read inside <Suspense> so a freshly published article can open without a redeploy.
  return (
    <Suspense fallback={<ArticleSkeleton />}>
      <Article params={params} />
    </Suspense>
  );
}

async function Article({ params }: { params: PageProps<"/insights/[slug]">["params"] }) {
  const { slug } = await params;
  const [post, page, posts] = await Promise.all([getPost(slug), getInsightsPage(), getPosts()]);
  if (!post) notFound();

  const { detail, list } = page;
  // Figma: the contents list starts with "Introduction", then the headings, all numbered 1, 2, 3...
  const toc = [{ id: INTRO_ID, number: "1", title: detail.introLabel }, ...buildToc(post.body).map((t, i) => ({ ...t, number: String(i + 2) }))];
  // Same category first, then the newest others
  const others = posts.filter((p) => p.slug !== post.slug);
  const picked = (post.relatedPosts ?? []).filter((p) => p?.slug && p.slug !== post.slug);
  const related = picked.length ? picked.slice(0, 3) : [...others.filter((p) => p.category === post.category), ...others.filter((p) => p.category !== post.category)].slice(0, 3);
  const labels = { tocLabel: detail.tocLabel, shareLabel: detail.shareLabel, copyLabel: detail.copyLabel, copiedLabel: detail.copiedLabel, shareOnLabel: detail.shareOnLabel };
  const url = absoluteUrl(`/insights/${post.slug}`);

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        "@id": `${url}#article`,
        mainEntityOfPage: url,
        headline: post.title,
        description: post.seo?.description || post.excerpt || undefined,
        image: post.image?.src ? [post.image.src] : undefined,
        datePublished: post.publishedAt,
        dateModified: post.updatedAt || post.publishedAt,
        inLanguage: "en-IN",
        articleSection: post.category,
        author: { "@type": "Person", name: "Farukh Khan", url: absoluteUrl("/about") },
        publisher: { "@id": `${siteUrl}/#business` },
        isPartOf: { "@id": `${siteUrl}/#website` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "Insights", item: absoluteUrl("/insights") },
          { "@type": "ListItem", position: 3, name: post.title, item: url },
        ],
      },
    ],
  };

  return (
    <>
      <JsonLd data={structuredData} />
      <article className="container-x pt-[104px] lg:pt-[174px]">
        <div className="mx-auto grid max-w-[1138px] gap-8 lg:grid-cols-[minmax(0,744px)_minmax(0,364px)] lg:justify-between lg:gap-x-8">
          <div className="min-w-0">
            <header>
              <h1 className="intro font-heading text-[32px] leading-[40px] font-semibold text-ink-black lg:text-[54px] lg:leading-[68px]">{post.title}</h1>
              <div style={after(200)} className="intro mt-5 flex items-center gap-5 text-[18px] leading-[27px] text-ink-black lg:mt-6">
                <span className="flex items-center gap-2.5">
                  <FigmaCalendarIcon />
                  <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
                </span>
                <span className="flex items-center gap-2.5">
                  <FigmaClockIcon />
                  {post.readTime} {detail.minutesLabel}
                </span>
                <span className="ml-auto">
                  <ShareIconButton title={post.title} label={detail.shareLabel} />
                </span>
              </div>
            </header>

            {post.image?.src ? (
              <div {...reveal("image")} className="intro-rise relative mt-5 lg:mt-6">
                <MediaImage image={post.image} aspect="744 / 488" priority sizes="(min-width: 1024px) 744px, 92vw" className="rounded-2xl" />
                <span className="absolute top-3.5 left-3.5 rounded-full bg-white px-5 py-px text-[18px] leading-[27px] font-medium text-[#111]/80 shadow-sm lg:top-5 lg:left-5">{post.category}</span>
              </div>
            ) : null}

            <div className="mt-6">
              <MobileToc toc={toc} label={detail.tocLabel} />
            </div>

            <div className="mt-6 lg:mt-8">
              <ArticleBody body={post.body} />
            </div>

            <div className="mt-10 flex flex-col gap-6 border-t border-[#e6e6e6] pt-6 lg:hidden">
              <div>
                <p className="mb-3 text-[16px] leading-6 font-semibold tracking-wide text-ink-black uppercase">{detail.shareLabel}</p>
                <ShareButtons title={post.title} labels={labels} />
              </div>
              <NewsletterBox copy={detail.newsletter} />
            </div>
          </div>

          <ArticleSidebar toc={toc} title={post.title} labels={labels} newsletter={detail.newsletter} />
        </div>
      </article>

      {related.length ? (
        <section className="container-x mt-[var(--section-gap)] pb-[var(--section-gap)]">
          <div className="mx-auto flex max-w-[575px] flex-col items-center gap-4 text-center">
            <SectionHeading heading={detail.relatedHeading} />
            <p {...reveal("up", 250)} className="text-lead">
              {detail.relatedDescription}
            </p>
          </div>
          <ul className="mx-auto mt-10 grid max-w-[1098px] grid-cols-1 justify-center gap-6 sm:grid-cols-2 lg:mt-[41px] lg:grid-cols-[repeat(3,minmax(0,350px))]">
            {related.map((p, i) => (
              <li key={p.slug} {...reveal("card", i * 120)}>
                <PostCard post={p} readMoreLabel={list.readMoreLabel} />
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <div className="pb-[var(--section-gap)]" />
      )}
    </>
  );
}
