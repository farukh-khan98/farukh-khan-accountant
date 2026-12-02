import { defineCliConfig } from "sanity/cli";

export default defineCliConfig({
  api: { projectId: "ck4bd83a", dataset: "production" },
  // Hosted Studio address: https://farukh-khan-cms.sanity.studio
  studioHost: "farukh-khan-cms",
  deployment: { appId: "byh6rjhphbencskatyac8xbx" },
});
