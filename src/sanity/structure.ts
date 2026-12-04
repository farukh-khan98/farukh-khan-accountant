import type { StructureResolver } from "sanity/structure";

const SINGLETONS = [
  { id: "homePage", type: "homePage", title: "Homepage" },
  { id: "aboutPage", type: "aboutPage", title: "About page" },
  { id: "expertisePage", type: "expertisePage", title: "Expertise page" },
  { id: "contactPage", type: "contactPage", title: "Contact page" },
  { id: "siteSettings", type: "siteSettings", title: "Site settings" },
  { id: "toolsHub", type: "toolsHub", title: "Tools hub (/tools)" },
  { id: "taxConfig", type: "taxConfig", title: "Tax rates & rules" },
];

export const structure: StructureResolver = (S) =>
  S.list()
    .title("Content")
    .items([
      ...SINGLETONS.map((s) => S.listItem().title(s.title).id(s.id).child(S.document().schemaType(s.type).documentId(s.id))),
      S.divider(),
      S.documentTypeListItem("tool").title("Tools"),
      S.documentTypeListItem("complianceDate").title("Compliance due dates"),
      S.divider(),
      S.documentTypeListItem("contactSubmission").title("Contact submissions"),
    ]);

export const singletonTypes = new Set(SINGLETONS.map((s) => s.type));
