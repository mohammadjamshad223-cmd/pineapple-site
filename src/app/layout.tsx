import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { MobileBar } from "@/components/mobile-bar";
import { Analytics } from "@/components/analytics";
import { PublicOnly } from "@/components/site-chrome";
import { SITE_URL } from "@/lib/site";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Pineapple Autospa | Houston's Best Hand Car Wash & Detailing", template: "%s" },
  description: "Premium hand car wash and detailing in Houston, TX. North Houston & Montrose locations. Walk-ins welcome. Book online 24/7.",
  openGraph: { siteName: "Pineapple Autospa", type: "website", locale: "en_US" },
};

export const viewport: Viewport = { themeColor: "#faf8f3" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={jakarta.variable}>
      <body>
        {/* The staff admin panel (/admin/) has its own layout: no public header, footer, sticky bar or ad tags. */}
        <PublicOnly><Header /></PublicOnly>
        <main>{children}</main>
        <PublicOnly><Footer /></PublicOnly>
        <MobileBar />
        <PublicOnly><Analytics /></PublicOnly>
      </body>
    </html>
  );
}
