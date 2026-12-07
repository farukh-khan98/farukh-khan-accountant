import type { PortableTextBlock } from "next-sanity";

export interface TocItem {
  id: string;
  /** "1", "2"... (the Introduction entry has none) */
  number: string;
  title: string;
}

type Block = PortableTextBlock & { _key?: string; style?: string; children?: Array<{ text?: string }> };

export const blockText = (b: Block) => (b.children ?? []).map((c) => c.text ?? "").join("");

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);

/** Table of contents from the article's headings. Ids come from each heading's own `_key`, so they never shift. */
export function buildToc(body: PortableTextBlock[]): TocItem[] {
  const toc: TocItem[] = [];
  let n = 0;
  (body as Block[]).forEach((b) => {
    if (b._type !== "block" || (b.style !== "h2" && b.style !== "h2plain")) return;
    const title = blockText(b).trim();
    if (!title) return;
    n += 1;
    toc.push({ id: headingId(b), number: String(n), title });
  });
  return toc;
}

/** Heading id for a block: a readable slug plus its key. Used by both the table of contents and the headings. */
export const headingId = (b: PortableTextBlock) => `${slugify(blockText(b as Block).trim()) || "section"}-${(b as Block)._key ?? "x"}`;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "Dec 01, 2026", the same on the server and in the browser (no time-zone surprises). */
export function formatDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${MONTHS[d.getUTCMonth()]} ${String(d.getUTCDate()).padStart(2, "0")}, ${d.getUTCFullYear()}`;
}

/** Id of the opening paragraphs, the target of the first table-of-contents entry. */
export const INTRO_ID = "article-intro";
