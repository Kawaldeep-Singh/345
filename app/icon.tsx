import { ImageResponse } from "next/og";
import { seller } from "@/content/seller";

export const size = { width: 192, height: 192 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "100%", height: "100%", background: "#1f3a2a", color: "#f6f1e9", fontSize: 112 }}>
      {seller.name.trim().charAt(0).toUpperCase()}
    </div>,
    size,
  );
}
