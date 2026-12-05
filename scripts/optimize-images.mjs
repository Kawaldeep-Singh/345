import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const outDir = new URL("../public/images/", import.meta.url);
await mkdir(outDir, { recursive: true });
await sharp(fileURLToPath(new URL("../public/images/texture-source.jpg", import.meta.url)))
  .resize({ width: 1200, height: 1200, fit: "inside", withoutEnlargement: true })
  .webp({ quality: 82, effort: 5 })
  .toFile(fileURLToPath(new URL("../public/images/texture.webp", import.meta.url)));
// Keep pack.png byte-for-byte unchanged so the supplied pack label is preserved.
