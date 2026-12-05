"use client";

import Image from "next/image";
import { useState } from "react";
import { previewPhoto, stock } from "@/content/seller";
import { PRODUCT_NAME } from "@/lib/store";

const photos = [
  {
    src: stock.frontPhoto || previewPhoto,
    label: "Product",
    alt: `${PRODUCT_NAME} 50 ml tube`,
    caption: stock.frontPhoto ? "Front of pack" : "Reference product image. Stock photos pending.",
    isPack: true,
  },
  ...(stock.backPhoto ? [{
    src: stock.backPhoto,
    label: "Pack label",
    alt: `Back label of ${PRODUCT_NAME}`,
    caption: "Back of pack",
    isPack: true,
  }] : [{
    src: "/images/intro-cream-still-life.webp",
    label: "Still life",
    alt: "Cream tube with a cream swirl on a stone tray",
    caption: "Illustrative product styling.",
    isPack: false,
  }]),
  {
    src: "/images/texture.webp",
    label: "Texture",
    alt: "Close-up of a silky cream texture",
    caption: "Illustrative cream texture.",
    isPack: false,
  },
];

export default function ProductGallery() {
  const [selected, setSelected] = useState(0);
  const photo = photos[selected];

  return (
    <div className="v2-gallery">
      <figure className="v2-product-frame" id="product-gallery-image" aria-live="polite">
        <div className={`v2-product-photo ${photo.isPack ? "is-pack" : "is-editorial"}`}>
          <Image
            key={photo.src}
            src={photo.src}
            alt={photo.alt}
            fill
            priority={selected === 0}
            className={photo.src === previewPhoto ? "v2-reference-pack" : undefined}
            sizes="(max-width: 850px) 100vw, 50vw"
          />
        </div>
        <figcaption>{photo.caption}</figcaption>
      </figure>
      <div className="v2-gallery-thumbnails" role="group" aria-label="Product photos">
        {photos.map((item, index) => (
          <button
            key={item.src}
            type="button"
            aria-pressed={index === selected}
            aria-controls="product-gallery-image"
            aria-label={`View ${item.label.toLowerCase()} photo`}
            onClick={() => setSelected(index)}
          >
            <span className="v2-thumbnail-image">
              <Image src={item.src} alt="" fill sizes="80px" />
            </span>
            <span>{item.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
