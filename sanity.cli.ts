import { defineCliConfig } from "sanity/cli";

export default defineCliConfig({
  api: { projectId: "8cv9t1ef", dataset: "production" },
  // Hosted Studio address: https://farukh-khan-accountant.sanity.studio
  studioHost: "farukh-khan-accountant",
  deployment: { appId: "bswed54ih88d60eupbwt29wh" },
});
