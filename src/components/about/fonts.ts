import { Caveat, Mrs_Saint_Delafield } from "next/font/google";
import localFont from "next/font/local";

/**
 * Fonts used only by the About page, so the homepage never downloads them.
 * Apply the `.variable` classes on the About page wrapper.
 */

// Britti Bold (card figures) and Light Italic (process numbers): the two weights the homepage does not use.
export const brittiExtra = localFont({
  variable: "--font-britti-extra",
  display: "swap",
  preload: false, // used by a few small labels: fetched when needed rather than competing with the hero photo
  src: [
    { path: "../../fonts/BrittiSans-Bold.woff2", weight: "700", style: "normal" },
    { path: "../../fonts/BrittiSans-LightItalic.woff2", weight: "300", style: "italic" },
  ],
});

// Hand-written notes ("the why" / "the how") and the signature. They sit below the fold, so they are not preloaded.
export const caveat = Caveat({ subsets: ["latin"], weight: "700", variable: "--font-caveat", display: "swap", preload: false });
export const signatureFont = Mrs_Saint_Delafield({ subsets: ["latin"], weight: "400", variable: "--font-signature", display: "swap", preload: false });

export const aboutFontClasses = [brittiExtra.variable, caveat.variable, signatureFont.variable].join(" ");
