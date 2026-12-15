import type { PortableTextBlock } from "next-sanity";

type Span = { _type?: string; text?: string; marks?: string[] };
type Block = PortableTextBlock & { style?: string; listItem?: "bullet" | "number"; children?: Span[]; markDefs?: { _key: string; href?: string }[] };

const inline = (b: Block) =>
  (b.children ?? [])
    .map((c) => {
      let t = c.text ?? "";
      if (!t.trim()) return t;
      const marks = c.marks ?? [];
      if (marks.includes("strong")) t = `**${t.trim()}** `;
      if (marks.includes("em")) t = `*${t.trim()}* `;
      for (const m of marks) {
        const href = b.markDefs?.find((d) => d._key === m)?.href;
        if (href) t = `[${t.trim()}](${href}) `;
      }
      return t;
    })
    .join("")
    .replace(/\s+/g, " ")
    .trim();

/** Article body (Sanity Portable Text) as plain Markdown, for AI crawlers and agents. */
export function portableTextToMarkdown(blocks: PortableTextBlock[] | undefined): string {
  const out: string[] = [];
  let n = 0;
  for (const raw of blocks ?? []) {
    const b = raw as Block;
    if (b._type !== "block") continue;
    const text = inline(b);
    if (!text) continue;
    if (b.listItem) {
      n = b.listItem === "number" ? n + 1 : 0;
      out.push(`${b.listItem === "number" ? `${n}.` : "-"} ${text}`);
      continue;
    }
    n = 0;
    if (b.style === "h2" || b.style === "h2plain") out.push(`\n## ${text}\n`);
    else if (b.style === "h3") out.push(`\n### ${text}\n`);
    else if (b.style === "blockquote") out.push(`> ${text}\n`);
    else out.push(`${text}\n`);
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
