"use client";

import { useEffect } from "react";
import Button from "@/components/common/Button";
import ErrorPage from "@/components/common/ErrorPage";
import { homeData } from "@/data/home";

/**
 * Error boundary for any page: shown when rendering throws. It is a client component, so it uses the
 * default wording from src/data/home.ts (the Sanity-edited copy is used by the 404 page).
 */
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const copy = homeData.site.errorPages.error;

  useEffect(() => {
    // Keep the error visible in the browser console / monitoring instead of swallowing it.
    console.error(error);
  }, [error]);

  return (
    <main>
      <ErrorPage
        code={copy.code}
        heading={copy.heading}
        description={copy.description}
        actions={
          <>
            <Button onClick={reset} arrow>
              {copy.primaryLabel}
            </Button>
            <Button href="/" variant="white" size="md">
              {copy.secondaryLabel}
            </Button>
          </>
        }
      />
    </main>
  );
}
