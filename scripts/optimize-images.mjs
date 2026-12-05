import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const outDir = new URL("../public/images/", import.meta.url);
await mkdir(outDir, { recursive: true });
const convertToWebp = (source, destination, width = 1200) => sharp(fileURLToPath(new URL(source, import.meta.url)))
  .resize({ width, height: width, fit: "inside", withoutEnlargement: true })
  .webp({ quality: 83, effort: 5 })
  .toFile(fileURLToPath(new URL(destination, import.meta.url)));

await convertToWebp("../public/images/texture-source.jpg", "../public/images/texture.webp");
await Promise.all([
  convertToWebp("../assets/generated/botanical-still-life.png", "../public/images/botanical-still-life.webp"),
  convertToWebp("../assets/generated/ritual-portrait.png", "../public/images/ritual-portrait.webp"),
  convertToWebp("../assets/generated/stone-water-still-life.png", "../public/images/stone-water-still-life.webp"),
]);
// Keep pack.png byte-for-byte unchanged so the supplied pack label is preserved.
