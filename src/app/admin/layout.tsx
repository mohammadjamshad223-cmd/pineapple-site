import type { Metadata, Viewport } from "next";

// The admin panel has its own chrome: the public Header, Footer, sticky bar and analytics hide themselves
// on /admin (see src/components/site-chrome.tsx).
export const metadata: Metadata = {
  title: "Pineapple Admin",
  description: "Pineapple Autospa staff panel.",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};
export const viewport: Viewport = { themeColor: "#ffffff" };
export const dynamic = "force-dynamic";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh bg-paper text-[15px] text-ink">{children}</div>;
}
