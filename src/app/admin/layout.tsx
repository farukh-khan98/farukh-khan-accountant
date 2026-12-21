import type { Metadata } from "next";
import type { ReactNode } from "react";

// The studio is private: never indexed, never cached.
export const metadata: Metadata = {
  title: { absolute: "Video studio" },
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <div className="min-h-screen bg-white font-body text-ink">{children}</div>;
}
