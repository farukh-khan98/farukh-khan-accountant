/**
 * Seeds Sanity with the Expertise page: uploads its images from /public and creates the `expertisePage` document.
 * It also points the header links at the right pages (About, Expertise, Free tools) and the homepage "Explore All" button at /expertise.
 * Only touches `expertisePage`, `siteSettings.nav` and one homepage button link. Safe to re-run.
 *
 *   npm run seed:expertise
 */
import { createReadStream } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@sanity/client";
import { expertiseData } from "../src/data/expertise.ts";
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

console.log("Seeding Expertise page into project", projectId);
const doc = (await transform(expertiseData)) as Record<string, unknown>;
await client.createOrReplace({ _id: "expertisePage", _type: "expertisePage", ...doc });
console.log("expertisePage created.");

const nav = (await transform(homeData.site.nav)) as unknown[];
await client.createIfNotExists({ _id: "siteSettings", _type: "siteSettings" });
await client.patch("siteSettings").set({ nav }).commit();
console.log("Header links updated.");

// The homepage "Explore All" button now opens the Expertise page.
const homeExists = await client.getDocument("homePage");
if (homeExists) {
  await client.patch("homePage").set({ "services.cta.href": "/expertise" }).commit();
  console.log("Homepage services button now links to /expertise.");
}
