import { ImageResponse } from "next/og";
import { getSiteSettings } from "@/sanity/lib/fetch";

export const alt = "Farukh Khan — Accountant in Hisar";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Generated social-share image (used when no image is chosen in Sanity). */
export default async function OpenGraphImage() {
  const site = await getSiteSettings();
  const place = [site.seo.locality, site.seo.region].filter(Boolean).join(", ");
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          color: "white",
          background: "linear-gradient(135deg, #153689 0%, #1256ff 60%, #0088ff 100%)",
        }}
      >
        <div style={{ fontSize: 34, letterSpacing: 4, textTransform: "uppercase", opacity: 0.85 }}>Farukh Khan</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 88, fontWeight: 700, lineHeight: 1.05 }}>{`Accountant in ${site.seo.locality || "Hisar"}`}</div>
          <div style={{ fontSize: 40, marginTop: 24, opacity: 0.9 }}>GST · Income Tax · TDS · Bookkeeping</div>
        </div>
        <div style={{ fontSize: 30, opacity: 0.85 }}>{place}</div>
      </div>
    ),
    size,
  );
}
