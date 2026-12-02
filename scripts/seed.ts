/**
 * Seeds Sanity with the Figma content: uploads every image in /public and creates the
 * `homePage` and `siteSettings` documents. Safe to re-run (documents use fixed IDs).
 *
 *   npm run seed
 */
import { createReadStream } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@sanity/client";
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
/** Converts Media objects to Sanity images and adds `_key` to array objects. */
async function transform(value: unknown): Promise<unknown> {
  if (Array.isArray(value)) {
    return Promise.all(
      value.map(async (v) => {
        const t = await transform(v);
        return t && typeof t === "object" && !("_key" in t) ? { _key: `k${++key}`, ...(t as object) } : t;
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

const { site, ...home } = homeData;
console.log("Seeding project", projectId);
const homeDoc = (await transform(home)) as Record<string, unknown>;
const siteDoc = (await transform(site)) as Record<string, unknown>;

await client.createOrReplace({ _id: "homePage", _type: "homePage", ...homeDoc });
await client.createOrReplace({ _id: "siteSettings", _type: "siteSettings", ...siteDoc });
console.log("Done: homePage + siteSettings created.");
