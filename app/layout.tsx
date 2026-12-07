import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import { seller } from "@/content/seller";
import { indexStorefront, siteUrl } from "@/lib/site-url";
import "./globals.css";
import "./storefront-v2.css";

const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-cormorant", display: "swap" });
const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-inter", display: "swap" });
export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: "Dr. Althea 345 Relief Cream 50ml | Soothe Studio",
  description: "Shop Dr. Althea 345 Relief Cream 50 ml at Soothe Studio. A lightweight daily gel-cream for comfortable-feeling skin.",
  other: { "facebook-domain-verification": "plz5x0br48m1cwycipnn90pngxm8nj" },
  robots: indexStorefront ? undefined : { index: false, follow: false },
  icons: { icon: "/brand/soothe-studio-logo.png", apple: "/brand/soothe-studio-logo.png" },
};

export const viewport: Viewport = { themeColor: "#FFFFFF", colorScheme: "light" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en-IN"><body className={`${cormorant.variable} ${inter.variable} antialiased`}>{children}</body></html>;
}
