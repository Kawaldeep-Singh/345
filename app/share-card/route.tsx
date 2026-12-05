import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { previewPhoto, seller, stock } from "@/content/seller";
import { storefrontLive } from "@/lib/storefront";

export const runtime = "nodejs";

export async function GET() {
  const photo = stock.frontPhoto || previewPhoto;
  const bytes = await readFile(path.join(process.cwd(), "public", photo)).catch(() => null);
  const extension = path.extname(photo).toLowerCase();
  const type = extension === ".webp" ? "image/webp" : extension === ".png" ? "image/png" : "image/jpeg";
  const photoUrl = bytes ? `data:${type};base64,${bytes.toString("base64")}` : null;

  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", padding: 60, background: "#f6f1e9", color: "#1f3a2a", gap: 44 }}>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", width: 600 }}>
        <span style={{ fontSize: 30, fontWeight: 600 }}>{seller.name}</span>
        <span style={{ fontSize: 23, marginTop: 8 }}>{storefrontLive ? "Independent skincare retailer" : "Store preview"}</span>
        <span style={{ fontSize: 28, marginTop: 60, color: "#576d50" }}>DR. ALTHEA · 50 ML</span>
        <span style={{ fontSize: 70, lineHeight: 1.05, fontWeight: 700, marginTop: 12 }}>345 Relief Cream</span>
      </div>
      <div style={{ display: "flex", flex: 1, background: "#e5e8d9", alignItems: "center", justifyContent: "center" }}>
        {photoUrl
          // The image renderer requires a plain img with an embedded source.
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={photoUrl} width={400} height={470} alt="" style={{ objectFit: "contain" }} />
          : <span style={{ fontSize: 160, color: "#526844" }}>345</span>}
      </div>
    </div>,
    { width: 1200, height: 630, headers: { "Cache-Control": storefrontLive ? "public, max-age=86400" : "no-store" } },
  );
}
