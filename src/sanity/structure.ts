import type { StructureResolver } from "sanity/structure";

const SINGLETONS = [
  { id: "homePage", type: "homePage", title: "Homepage" },
  { id: "aboutPage", type: "aboutPage", title: "About page" },
  { id: "expertisePage", type: "expertisePage", title: "Services page (/services)" },
  { id: "contactPage", type: "contactPage", title: "Contact page" },
  { id: "insightsPage", type: "insightsPage", title: "Insights page (wording)" },
  { id: "siteSettings", type: "siteSettings", title: "Site settings" },
  { id: "toolsHub", type: "toolsHub", title: "Tools hub (/tools)" },
  { id: "taxConfig", type: "taxConfig", title: "Tax rates & rules" },
  // The dot in the id keeps it private: Sanity only serves such documents to requests with a token.
  { id: "admin.settings", type: "adminSettings", title: "Admin settings (/admin login & social keys)" },
];

export const structure: StructureResolver = (S) =>
  S.list()
    .title("Content")
    .items([
      ...SINGLETONS.map((s) => S.listItem().title(s.title).id(s.id).child(S.document().schemaType(s.type).documentId(s.id))),
      S.documentTypeListItem("servicePage").title("Service pages (/services/…)"),
      S.documentTypeListItem("post").title("Insights: blog articles"),
      S.documentTypeListItem("postCategory").title("Insights: categories (Filter menu)"),
      S.divider(),
      S.documentTypeListItem("tool").title("Tools"),
      S.documentTypeListItem("complianceDate").title("Compliance due dates"),
      S.divider(),
      S.documentTypeListItem("contactSubmission").title("Contact submissions"),
      S.documentTypeListItem("newsletterSubscriber").title("Newsletter subscribers"),
      S.documentTypeListItem("adminVideo").title("Admin videos (managed in /admin)"),
    ]);

export const singletonTypes = new Set(SINGLETONS.map((s) => s.type));
