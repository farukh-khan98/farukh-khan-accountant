/** Full-screen pages (the Shorts player): no floating header, CTA band, footer or WhatsApp button around them. */
export default function WatchLayout({ children }: LayoutProps<"/">) {
  return <main>{children}</main>;
}
