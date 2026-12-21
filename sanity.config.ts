"use client";

import { visionTool } from "@sanity/vision";
import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { apiVersion, dataset, projectId } from "./src/sanity/env";
import { schemaTypes } from "./src/sanity/schemaTypes";
import { singletonTypes, structure } from "./src/sanity/structure";

export default defineConfig({
  name: "farukh-khan",
  title: "Farukh Khan — CMS",
  // Embedded in Next.js at /studio; the hosted Studio (sanity deploy) lives at the host root.
  basePath: process.env.SANITY_STUDIO_HOSTED ? undefined : "/studio",
  projectId: projectId || "missing-project-id",
  dataset,
  schema: {
    types: schemaTypes,
    // singletons can't be created from the "new document" menu; admin videos are created by /admin (a Studio-made one would get a public id)
    templates: (templates) => templates.filter(({ schemaType }) => !singletonTypes.has(schemaType) && schemaType !== "adminVideo"),
  },
  document: {
    actions: (input, { schemaType }) =>
      singletonTypes.has(schemaType) ? input.filter(({ action }) => action !== "duplicate" && action !== "delete") : input,
  },
  plugins: [structureTool({ structure }), visionTool({ defaultApiVersion: apiVersion })],
});
