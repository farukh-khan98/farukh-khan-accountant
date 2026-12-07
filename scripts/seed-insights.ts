/**
 * Sets up Insights (the blog) in Sanity:
 *  - creates the "Insights page" wording document (only if it does not exist),
 *  - creates the starter articles (only the ones that do not exist yet: your edits are never overwritten),
 *  - points the "Insights" menu link and the homepage "Explore More" button at /insights.
 * Safe to re-run.
 *
 *   npm run seed:insights            (add --dry to only print what would change, --links-only to fix just the links)
 */
import { createReadStream } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@sanity/client";
import { defaultPosts, insightsData } from "../src/data/insights.ts";

const dry = process.argv.includes("--dry");
const linksOnly = process.argv.includes("--links-only");
const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
const token = process.env.SANITY_API_WRITE_TOKEN;
if (!projectId || !token) {
  console.error("Set NEXT_PUBLIC_SANITY_PROJECT_ID and SANITY_API_WRITE_TOKEN in .env.local");
  process.exit(1);
}

const client = createClient({
  projectId,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET ?? "production",
  apiVersion: "2025-01-01",
  token,
  useCdn: false,
});

const uploaded = new Map<string, string>();
async function upload(src: string) {
  const hit = uploaded.get(src);
  if (hit) return hit;
  const file = resolve("public", src.replace(/^\//, ""));
  const asset = await client.assets.upload("image", createReadStream(file), { filename: src.split("/").pop() });
  uploaded.set(src, asset._id);
  return asset._id;
}
const mediaImage = async (m: { src: string; alt?: string }) => ({
  _type: "mediaImage",
  asset: { _type: "reference", _ref: await upload(m.src) },
  alt: m.alt ?? "",
});

let key = 0;
async function transform(value: unknown): Promise<unknown> {
  if (Array.isArray(value)) {
    return Promise.all(
      value.map(async (v) => {
        const t = await transform(v);
        return t && typeof t === "object" && !("_key" in t) ? { _key: `i${++key}`, ...(t as object) } : t;
      }),
    );
  }
  if (value && typeof value === "object") {
    const o = value as Record<string, unknown>;
    // an image written as { src, alt, width, height } (or a body image block with _type mediaImage)
    if (typeof o.src === "string" && typeof o.alt === "string" && "width" in o) {
      const img = await mediaImage(o as { src: string; alt: string });
      return o._key ? { ...img, _key: o._key } : img;
    }
    return Object.fromEntries(await Promise.all(Object.entries(o).map(async ([k, v]) => [k, await transform(v)])));
  }
  return value;
}

console.log(dry ? "DRY RUN (nothing is written)" : "Writing", "to project", projectId);

// 1. page wording
if (linksOnly) {
  console.log("links only: skipping the page wording and the articles.");
} else if (await client.getDocument("insightsPage")) {
  console.log("insightsPage exists: left as it is.");
} else if (!dry) {
  const doc = (await transform(insightsData)) as Record<string, unknown>;
  await client.createIfNotExists({ _id: "insightsPage", _type: "insightsPage", ...doc });
  console.log("insightsPage created.");
} else console.log("would create insightsPage");

// 2. categories, then the starter articles
const categoryNames = [...new Set(defaultPosts.map((p) => p.category))];
const categoryId = (name: string) => `category-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
for (const [i, name] of (linksOnly ? [] : categoryNames).entries()) {
  if (dry) console.log("would ensure category:", name);
  else await client.createIfNotExists({ _id: categoryId(name), _type: "postCategory", title: name, order: (i + 1) * 10 });
}
for (const p of linksOnly ? [] : defaultPosts) {
  const id = `post-${p.slug}`;
  if (await client.getDocument(id)) {
    console.log("exists, skipped:", p.slug);
    continue;
  }
  if (dry) {
    console.log("would create:", p.slug);
    continue;
  }
  await client.createIfNotExists({
    _id: id,
    _type: "post",
    title: p.title,
    slug: { _type: "slug", current: p.slug },
    category: { _type: "reference", _ref: categoryId(p.category) },
    excerpt: p.excerpt,
    publishedAt: new Date(`${p.publishedAt}T09:00:00+05:30`).toISOString(),
    coverImage: await mediaImage(p.image),
    body: await transform(p.body),
  });
  console.log("created:", p.slug);
}

// 3. links
function relink(value: unknown): unknown {
  if (typeof value === "string") return value === "/#insights" || value === "#insights" ? "/insights" : value;
  if (Array.isArray(value)) return value.map(relink);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, relink(v)]));
  return value;
}
for (const id of ["homePage", "siteSettings"]) {
  const doc = await client.getDocument(id);
  if (!doc) continue;
  const { _rev, _createdAt, _updatedAt, ...rest } = doc as Record<string, unknown>;
  void _rev;
  void _createdAt;
  void _updatedAt;
  const next = relink(rest) as { _id: string; _type: string };
  if (JSON.stringify(next) === JSON.stringify(rest)) {
    console.log("no link change in", id);
  } else if (dry) {
    console.log("would update links in", id);
  } else {
    await client.createOrReplace(next);
    console.log("updated links in", id);
  }
}
console.log("Done.");
