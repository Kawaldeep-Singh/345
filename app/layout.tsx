import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-cormorant", display: "swap" });
const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-inter", display: "swap" });
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://dr-althea-345-relief-cream.speckledcardinal256.chatgpt.site";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Dr. Althea 345 Relief Cream 50ml | Official Site",
  description: "Meet 345 Relief Cream, a lightweight gel-cream moisturizer for calm, comfortable, balanced-looking skin.",
  alternates: { canonical: "/" },
  openGraph: { title: "Dr. Althea 345 Relief Cream 50ml | Official Site", description: "A lightweight gel-cream moisturizer for calm, comfortable, balanced-looking skin.", type: "website", images: [{ url: "/images/hero-banner.jpg", alt: "Dr. Althea 345 Relief Cream official campaign image" }] },
  twitter: { card: "summary_large_image", title: "Dr. Althea 345 Relief Cream 50ml | Official Site", description: "A lightweight gel-cream moisturizer for calm, comfortable, balanced-looking skin.", images: ["/images/hero-banner.jpg"] },
};

export const viewport: Viewport = { themeColor: "#F6F1E9", colorScheme: "light" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en-IN"><body className={`${cormorant.variable} ${inter.variable} antialiased`}>{children}</body></html>;
}
