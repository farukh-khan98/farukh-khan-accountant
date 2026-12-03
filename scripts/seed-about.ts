/**
 * Seeds Sanity with the About page: uploads its images from /public and creates the `aboutPage` document.
 * It also points the header links at the right pages (About -> /about, the rest -> homepage sections).
 * Only touches `aboutPage` and `siteSettings.nav`; the homepage content is left alone. Safe to re-run.
 *
 *   npm run seed:about
 */
import { createReadStream } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@sanity/client";
import { aboutData } from "../src/data/about.ts";
import { homeData } from "../src/data/home.ts";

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
  if (!uploaded.has(src)) {
    const file = resolve("public", src.replace(/^\//, ""));
    const asset = await client.assets.upload("image", createReadStream(file), { filename: src.split("/").pop() });
    uploaded.set(src, asset._id);
    console.log("  uploaded", src);
  }
  return uploaded.get(src)!;
}

let key = 0;
/** Converts Media objects to Sanity images and adds `_key` to array objects (strings stay plain). */
async function transform(value: unknown): Promise<unknown> {
  if (Array.isArray(value)) {
    return Promise.all(
      value.map(async (v) => {
        const t = await transform(v);
        return t && typeof t === "object" && !("_key" in t) ? { _key: `a${++key}`, ...(t as object) } : t;
      }),
    );
  }
  if (value && typeof value === "object") {
    const o = value as Record<string, unknown>;
    if (typeof o.src === "string" && typeof o.alt === "string" && "width" in o) {
      return { _type: "mediaImage", asset: { _type: "reference", _ref: await upload(o.src) }, alt: o.alt };
    }
    return Object.fromEntries(await Promise.all(Object.entries(o).map(async ([k, v]) => [k, await transform(v)])));
  }
  return value;
}

console.log("Seeding About page into project", projectId);
const doc = (await transform(aboutData)) as Record<string, unknown>;
await client.createOrReplace({ _id: "aboutPage", _type: "aboutPage", ...doc });
console.log("aboutPage created.");

const nav = (await transform(homeData.site.nav)) as unknown[];
await client.createIfNotExists({ _id: "siteSettings", _type: "siteSettings" });
await client.patch("siteSettings").set({ nav }).commit();
console.log("Header links updated.");
