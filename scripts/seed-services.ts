/**
 * Seeds one `servicePage` document per built-in service, including its hero picture. Safe to re-run
 * (it replaces the documents, so it overwrites edits made in Studio).
 *
 *   npm run seed:services
 */
import { createReadStream } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@sanity/client";
import { servicePages } from "../src/data/services.ts";

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
const token = process.env.SANITY_API_WRITE_TOKEN;
if (!projectId || !token) {
  console.error("Set NEXT_PUBLIC_SANITY_PROJECT_ID and SANITY_API_WRITE_TOKEN in .env.local");
  process.exit(1);
}
const client = createClient({ projectId, dataset: process.env.NEXT_PUBLIC_SANITY_DATASET ?? "production", apiVersion: "2025-01-01", token, useCdn: false });

let key = 0;
function withKeys(v: unknown): unknown {
  if (Array.isArray(v)) return v.map((x) => (x && typeof x === "object" ? { _key: `k${++key}`, ...(withKeys(x) as object) } : x));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, withKeys(x)]));
  return v;
}

for (const [i, s] of servicePages.entries()) {
  const file = resolve("public", s.hero.image.src.replace(/^\//, ""));
  const asset = await client.assets.upload("image", createReadStream(file), { filename: s.hero.image.src.split("/").pop() });
  const image = { _type: "mediaImage", asset: { _type: "reference", _ref: asset._id }, alt: s.hero.image.alt };
  const doc = withKeys({ _id: `servicePage-${s.slug}`, _type: "servicePage", order: i + 1, ...s, hero: { ...s.hero, image: undefined } }) as Record<string, unknown>;
  (doc.hero as Record<string, unknown>).image = image;
  await client.createOrReplace(doc as { _id: string; _type: string });
  console.log("seeded", s.slug);
}
