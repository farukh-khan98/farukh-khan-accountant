import type { StructureResolver } from "sanity/structure";

const SINGLETONS = [
  { id: "homePage", type: "homePage", title: "Homepage" },
  { id: "aboutPage", type: "aboutPage", title: "About page" },
  { id: "expertisePage", type: "expertisePage", title: "Expertise page" },
  { id: "contactPage", type: "contactPage", title: "Contact page" },
  { id: "insightsPage", type: "insightsPage", title: "Insights page (wording)" },
  { id: "videosPage", type: "videosPage", title: "Videos page (wording)" },
  { id: "siteSettings", type: "siteSettings", title: "Site settings" },
  { id: "toolsHub", type: "toolsHub", title: "Tools hub (/tools)" },
  { id: "taxConfig", type: "taxConfig", title: "Tax rates & rules" },
];

export const structure: StructureResolver = (S) =>
  S.list()
    .title("Content")
    .items([
      ...SINGLETONS.map((s) => S.listItem().title(s.title).id(s.id).child(S.document().schemaType(s.type).documentId(s.id))),
      S.documentTypeListItem("post").title("Insights: blog articles"),
      S.documentTypeListItem("postCategory").title("Insights: categories (Filter menu)"),
      S.divider(),
      S.documentTypeListItem("video").title("Videos (YouTube)"),
      S.documentTypeListItem("videoSeries").title("Video series"),
      S.divider(),
      S.documentTypeListItem("tool").title("Tools"),
      S.documentTypeListItem("complianceDate").title("Compliance due dates"),
      S.divider(),
      S.documentTypeListItem("contactSubmission").title("Contact submissions"),
      S.documentTypeListItem("newsletterSubscriber").title("Newsletter subscribers"),
    ]);

export const singletonTypes = new Set(SINGLETONS.map((s) => s.type));
