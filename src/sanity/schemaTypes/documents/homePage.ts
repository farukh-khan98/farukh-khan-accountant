import { defineField, defineType } from "sanity";

export const homePage = defineType({
  name: "homePage",
  title: "Homepage",
  type: "document",
  groups: [
    { name: "hero", title: "Hero", default: true },
    { name: "about", title: "About" },
    { name: "services", title: "Services" },
    { name: "experience", title: "Experience" },
    { name: "tools", title: "Tools" },
    { name: "blog", title: "Blog" },
  ],
  fields: [
    defineField({ name: "hero", type: "heroSection", group: "hero" }),
    defineField({ name: "logoStrip", type: "logoStripSection", group: "hero" }),
    defineField({ name: "about", type: "aboutSection", group: "about" }),
    defineField({ name: "services", type: "servicesSection", group: "services" }),
    defineField({ name: "experience", type: "experienceSection", group: "experience" }),
    defineField({ name: "tools", type: "toolsSection", group: "tools" }),
    defineField({ name: "blog", type: "blogSection", group: "blog" }),
  ],
  preview: { prepare: () => ({ title: "Homepage" }) },
});
