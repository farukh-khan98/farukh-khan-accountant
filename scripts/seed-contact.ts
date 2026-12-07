/**
 * Moves the contact section into its own page in Sanity:
 *  - creates the `contactPage` document (copying the contact content that is currently on the homepage document, so no
 *    edits are lost; falls back to the defaults in src/data/contact.ts),
 *  - removes the `contact` section from the homepage document,
 *  - points every "#contact" / "/#contact" link (buttons, header, call-to-action band, FAQ links) at /contact.
 * Safe to re-run.
 *
 *   npm run seed:contact
 */
import { createReadStream } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@sanity/client";
import { contactData } from "../src/data/contact.ts";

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

let key = 0;
async function upload(src: string) {
  const file = resolve("public", src.replace(/^\//, ""));
  const asset = await client.assets.upload("image", createReadStream(file), { filename: src.split("/").pop() });
  return asset._id;
}
async function transform(value: unknown): Promise<unknown> {
  if (Array.isArray(value)) {
    return Promise.all(
      value.map(async (v) => {
        const t = await transform(v);
        return t && typeof t === "object" && !("_key" in t) ? { _key: `c${++key}`, ...(t as object) } : t;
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

/** Replace the old in-page contact links everywhere in a document. */
function relink(value: unknown): unknown {
  if (typeof value === "string") return value === "#contact" || value === "/#contact" ? "/contact" : value;
  if (Array.isArray(value)) return value.map(relink);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, relink(v)]));
  return value;
}

console.log("Moving the contact section to /contact in project", projectId);

// 1. the contact page document
const existing = await client.getDocument("contactPage");
if (existing) {
  console.log("contactPage already exists: left as it is.");
} else {
  const home = await client.getDocument("homePage");
  const contact = home?.contact ?? (await transform(contactData.contact));
  await client.createIfNotExists({ _id: "contactPage", _type: "contactPage", seo: contactData.seo, contact });
  console.log(home?.contact ? "contactPage created from the homepage's contact content." : "contactPage created from the defaults.");
}

// 1b. new fields added later (phone, hint texts, "We're here to help" cards): filled in only where they are still missing
if (existing) {
  const fresh = contactData.contact;
  const formKeys = ["phoneLabel", "namePlaceholder", "emailPlaceholder", "phonePlaceholder", "messagePlaceholder", "phoneError"] as const;
  const set: Record<string, unknown> = {};
  const have = (existing.contact ?? {}) as { form?: Record<string, unknown>; help?: unknown };
  for (const k of formKeys) if (have.form?.[k] === undefined) set[`contact.form.${k}`] = fresh.form[k];
  if (!have.help) set["contact.help"] = await transform(fresh.help);
  if (Object.keys(set).length) {
    await client.patch("contactPage").set(set).commit();
    console.log("contactPage: added the new fields:", Object.keys(set).join(", "));
  } else console.log("contactPage: new fields already present.");
}

// 2. links everywhere, and the old homepage section
for (const id of ["homePage", "aboutPage", "expertisePage", "siteSettings"]) {
  const doc = await client.getDocument(id);
  if (!doc) continue;
  const { _rev, _createdAt, _updatedAt, ...rest } = doc as Record<string, unknown>;
  void _rev;
  void _createdAt;
  void _updatedAt;
  const next = relink(rest) as Record<string, unknown>;
  if (id === "homePage") delete next.contact;
  if (JSON.stringify(next) !== JSON.stringify(rest)) {
    await client.createOrReplace(next as { _id: string; _type: string });
    console.log("updated", id);
  } else {
    console.log("no change", id);
  }
}
console.log("Done.");
