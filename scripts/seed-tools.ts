/**
 * Seeds Sanity with the /tools hub, all tool documents, placeholder taxConfig (verified: false),
 * and complianceDate documents. Safe to re-run.
 *
 *   npm run seed:tools
 */
import { createReadStream } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@sanity/client";
import {
  defaultComplianceDates,
  defaultTaxConfig,
  defaultTools,
  defaultToolsHub,
} from "../src/data/tools.ts";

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
async function transform(value: unknown): Promise<unknown> {
  if (Array.isArray(value)) {
    return Promise.all(
      value.map(async (v) => {
        const t = await transform(v);
        return t && typeof t === "object" && !("_key" in t) ? { _key: `t${++key}`, ...(t as object) } : t;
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

console.log("Seeding Tools into project", projectId);

const hubDoc = (await transform(defaultToolsHub)) as Record<string, unknown>;
await client.createOrReplace({ _id: "toolsHub", _type: "toolsHub", ...hubDoc });
console.log("toolsHub created.");

const taxDoc = (await transform(defaultTaxConfig)) as Record<string, unknown>;
await client.createOrReplace({ _id: "taxConfig", _type: "taxConfig", ...taxDoc });
console.log("taxConfig (verified: false placeholder) created.");

for (const tool of defaultTools) {
  const safeId = `tool-${tool.slug.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
  const doc = (await transform(tool)) as Record<string, unknown>;
  await client.createOrReplace({ _id: safeId, _type: "tool", ...doc });
}
console.log(`${defaultTools.length} tool documents created.`);

for (const entry of defaultComplianceDates) {
  const safeId = `compliance-${entry.id.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
  const doc = (await transform(entry)) as Record<string, unknown>;
  await client.createOrReplace({ _id: safeId, _type: "complianceDate", ...doc });
}
console.log(`${defaultComplianceDates.length} complianceDate documents created.`);
