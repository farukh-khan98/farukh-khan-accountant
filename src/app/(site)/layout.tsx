import CtaBand from "@/components/common/CtaBand";
import Footer from "@/components/common/Footer";
import Header from "@/components/common/Header";
import WhatsAppButton from "@/components/common/WhatsAppButton";
import ScrollReveal from "@/components/common/ScrollReveal";
import { getSiteSettings } from "@/sanity/lib/fetch";

/** Shared chrome: floating header, blue CTA band and footer wrap every public page. */
export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const site = await getSiteSettings();
  return (
    <>
      <Header logo={site.logo} logoLabel={site.logoAlt} nav={site.nav} cvLabel={site.cvLabel} cvHref={site.cvHref} />
      <main>{children}</main>
      <ScrollReveal />
      <aside aria-label="Get in touch">
        <CtaBand data={site.ctaBand} />
        <WhatsAppButton />
      </aside>
      <Footer copyright={site.copyright} wordmark={site.footerWordmark} />
    </>
  );
}
