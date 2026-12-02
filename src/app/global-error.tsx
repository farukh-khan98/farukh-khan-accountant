"use client";

import { useEffect } from "react";
import "./globals.css";

/**
 * Last-resort screen when even the root layout fails. It replaces the whole document, so it carries its
 * own <html>/<body> and only plain styles (no custom fonts or CMS data).
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en-IN">
      <body className="grid min-h-screen place-items-center bg-canvas px-5 text-center">
        <div className="max-w-[560px]">
          <p aria-hidden className="text-[clamp(7rem,24vw,13rem)] leading-[0.85] font-semibold text-brand/10 select-none">
            500
          </p>
          <h1 className="-mt-10 text-[clamp(2rem,6vw,3.375rem)] leading-[1.1] font-semibold text-ink">
            Something Went <em className="font-normal">Off Balance.</em>
          </h1>
          <p className="mt-5 text-[18px] leading-[27px] text-body">
            An unexpected error occurred. Please try again — if it keeps happening, get in touch.
          </p>
          <button
            type="button"
            onClick={reset}
            className="mt-9 inline-flex h-[54px] items-center rounded-full bg-brand px-7 text-[20px] text-white shadow-[0_14px_22px_-8px_rgb(18_86_255/0.6)]"
          >
            Try Again
          </button>
        </div>
      </body>
    </html>
  );
}
