import AboutSection from "@/components/homepage/about/AboutSection";
import BlogSection from "@/components/homepage/blog/BlogSection";
import ContactSection from "@/components/homepage/contact/ContactSection";
import ExperienceSection from "@/components/homepage/experience/ExperienceSection";
import HomepageHero from "@/components/homepage/hero/HomepageHero";
import LogoStrip from "@/components/homepage/logos/LogoStrip";
import ServicesSection from "@/components/homepage/services/ServicesSection";
import ToolsSection from "@/components/homepage/tools/ToolsSection";
import { getHomePage } from "@/sanity/lib/fetch";

export default async function HomePage() {
  const data = await getHomePage();
  return (
    <>
      <HomepageHero data={data.hero} />
      <div className="pt-[46px]">
        <LogoStrip data={data.logoStrip} />
      </div>
      <AboutSection data={data.about} />
      <ServicesSection data={data.services} />
      <ExperienceSection data={data.experience} />
      <ToolsSection data={data.tools} />
      <BlogSection data={data.blog} />
      <ContactSection data={data.contact} />
    </>
  );
}
