/**
 * Adds the articles in scripts/content/insight-articles.ts to Sanity. Only missing ones are created, so edits made in
 * Sanity are never overwritten. Safe to re-run.
 *
 *   npm run seed:articles            publish them (they appear on the website at once)
 *   npm run seed:articles -- --drafts   save them as drafts to review and publish in Sanity
 *   npm run seed:articles -- --dry      only print what would change
 */
import { createReadStream } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@sanity/client";
import { articles, type Line } from "./content/insight-articles.ts";

const dry = process.argv.includes("--dry");
const drafts = process.argv.includes("--drafts");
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

let n = 0;
const key = () => `a${++n}`;
const block = (style: string, text: string, extra: Record<string, unknown> = {}) => ({
  _type: "block",
  _key: key(),
  style,
  markDefs: [],
  children: [{ _type: "span", _key: key(), text, marks: [] }],
  ...extra,
});

function toBlock(line: Line) {
  if (typeof line !== "string") {
    const [leftHeading, rightHeading] = line.table;
    return { _type: "comparisonTable", _key: key(), leftHeading, rightHeading, rows: line.rows.map(([left, right]) => ({ _type: "row", _key: key(), left, right })) };
  }
  if (line.startsWith("### ")) return block("h3", line.slice(4));
  if (line.startsWith("## ")) return block("h2", line.slice(3));
  if (line.startsWith("= ")) return block("h2plain", line.slice(2));
  if (line.startsWith("- ")) return block("normal", line.slice(2), { listItem: "bullet", level: 1 });
  if (line.startsWith("1. ")) return block("normal", line.slice(3), { listItem: "number", level: 1 });
  if (line.startsWith("! ")) {
    const [title, text] = line.slice(2).split(" | ");
    return { _type: "callout", _key: key(), title, text };
  }
  return block("normal", line);
}

const uploaded = new Map<string, string>();
async function upload(file: string) {
  const hit = uploaded.get(file);
  if (hit) return hit;
  const asset = await client.assets.upload("image", createReadStream(resolve("public/images", file)), { filename: file.split("/").pop() });
  uploaded.set(file, asset._id);
  return asset._id;
}

const categoryId = (name: string) => `category-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
const categories = [...new Set(articles.map((a) => a.category))];

console.log(dry ? "DRY RUN (nothing is written)" : drafts ? "Saving drafts to project" : "Publishing to project", projectId);

for (const [i, name] of categories.entries()) {
  if (dry) console.log("would ensure category:", name);
  else await client.createIfNotExists({ _id: categoryId(name), _type: "postCategory", title: name, order: (i + 1) * 10 });
}

// newest first on the website: the first article in the list gets the latest time
const now = Date.now();
for (const [i, a] of articles.entries()) {
  const id = `post-${a.slug}`;
  if ((await client.getDocument(id)) || (await client.getDocument(`drafts.${id}`))) {
    console.log("exists, skipped:", a.slug);
    continue;
  }
  if (dry) {
    console.log("would create:", a.slug);
    continue;
  }
  await client.createIfNotExists({
    _id: drafts ? `drafts.${id}` : id,
    _type: "post",
    title: a.title,
    slug: { _type: "slug", current: a.slug },
    category: { _type: "reference", _ref: categoryId(a.category) },
    excerpt: a.excerpt,
    publishedAt: new Date(now - i * 60_000).toISOString(),
    coverImage: { _type: "mediaImage", asset: { _type: "reference", _ref: await upload(a.image) }, alt: a.alt },
    body: a.body.map(toBlock),
  });
  console.log("created:", a.slug);
}
console.log("Done.");
