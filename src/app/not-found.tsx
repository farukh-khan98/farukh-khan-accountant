import type { Metadata } from "next";
import Button from "@/components/common/Button";
import ErrorPage from "@/components/common/ErrorPage";
import Footer from "@/components/common/Footer";
import Header from "@/components/common/Header";
import { getSiteSettings } from "@/sanity/lib/fetch";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
};

/** Shown for any address that doesn't exist (HTTP 404), inside the normal header and footer. */
export default async function NotFound() {
  const site = await getSiteSettings();
  const copy = site.errorPages.notFound;
  return (
    <>
      <Header logo={site.logo} logoLabel={site.logoAlt} nav={site.nav} cvLabel={site.cvLabel} cvHref={site.cvHref} />
      <main>
        <ErrorPage
          code={copy.code}
          heading={copy.heading}
          description={copy.description}
          actions={
            <>
              <Button href={copy.primaryHref} arrow>
                {copy.primaryLabel}
              </Button>
              <Button href={copy.secondaryHref} variant="white" size="md">
                {copy.secondaryLabel}
              </Button>
            </>
          }
        />
      </main>
      <Footer copyright={site.copyright} wordmark={site.footerWordmark} nav={site.nav} />
    </>
  );
}
