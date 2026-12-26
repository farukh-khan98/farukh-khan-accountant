import { siteUrl } from "@/lib/seo";

/** Full link to a page for sharing. Always the public site: a localhost link would not open for anybody else. */
export const shareUrl = (path: string) => new URL(path, siteUrl.startsWith("http://localhost") ? "https://farukhkhan.com" : siteUrl).toString();

/** Copies text and says whether it worked. The clipboard API is missing on plain http and in some in-app browsers, so an older way is tried next. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.cssText = "position:fixed;top:0;opacity:0";
    document.body.append(area);
    area.select();
    const done = document.execCommand("copy");
    area.remove();
    return done;
  }
}

/** Opens the device's share sheet where there is one; otherwise (or if it fails) copies the link. */
export async function shareOrCopy(data: { title: string; text?: string; url: string }): Promise<"shared" | "copied" | "failed"> {
  if (navigator.share) {
    try {
      await navigator.share(data);
      return "shared";
    } catch (err) {
      // The visitor closed the share sheet: nothing more to do
      if (err instanceof DOMException && err.name === "AbortError") return "shared";
    }
  }
  return (await copyText(data.url)) ? "copied" : "failed";
}
