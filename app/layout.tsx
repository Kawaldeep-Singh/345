import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Cormorant_Garamond, Inter } from "next/font/google";
import { seller } from "@/content/seller";
import { indexStorefront, siteUrl } from "@/lib/site-url";
import MetaPixelPageView from "./meta-pixel-page-view";
import { META_PIXEL_ID } from "@/lib/meta-config";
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
  return (
    <html lang="en-IN">
      <body className={`${cormorant.variable} ${inter.variable} antialiased`}>
        {children}
        <MetaPixelPageView />
        <noscript>
          <img
            height="1"
            width="1"
            style={{ display: "none" }}
            src={`https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1`}
            alt=""
          />
        </noscript>
        <Script id="meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window, document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '${META_PIXEL_ID}');
fbq('track', 'PageView');`}
        </Script>
      </body>
    </html>
  );
}
