"use client";

import Image from "next/image";
import { useState } from "react";
import { previewPhoto, stock } from "@/content/seller";
import { PRODUCT_NAME } from "@/lib/store";

const galleryPhotos = [
  {
    src: stock.frontPhoto || previewPhoto,
    label: "Product",
    alt: `${PRODUCT_NAME} 50 ml tube with gel-cream swirl`,
    caption: stock.frontPhoto ? "Front of pack" : "Dr. Althea 345 Relief Cream · 50 ml",
    isClean: true,
  },
  ...(stock.backPhoto ? [{
    src: stock.backPhoto,
    label: "Pack label",
    alt: `Back label of ${PRODUCT_NAME}`,
    caption: "Back of pack",
    isClean: true,
  }] : []),
  {
    src: "/images/gallery/slide-2.jpg",
    label: "3·4·5 Blend",
    alt: "Dr. Althea 345 Relief Cream 3 blemish relief, 4 nourishing, and 5 soothing ingredients",
    caption: "The 3 · 4 · 5 ingredient system",
    isClean: false,
  },
  {
    src: "/images/gallery/slide-3.png",
    label: "Benefits",
    alt: "Key benefits: fades post-acne scars, dark spots, repairs barrier, deeply hydrates",
    caption: "Targeted barrier and post-acne care",
    isClean: false,
  },
  {
    src: "/images/gallery/slide-4.jpg",
    label: "Actives",
    alt: "Essentials for healthy skin: Niacinamide, Panthenol, Opuntia Ficus-Indica Stem Extract",
    caption: "Core active ingredients",
    isClean: true,
  },
  {
    src: "/images/gallery/slide-5.jpg",
    label: "Skin Fit",
    alt: "Especially formulated for post-acne, sensitive, and stressed skin",
    caption: "Made for sensitive & acne-prone skin",
    isClean: false,
  },
  {
    src: "/images/gallery/slide-6.png",
    label: "Routine",
    alt: "Fits into your daily routine at the moisturise step",
    caption: "Fits seamlessly into your daily routine",
    isClean: true,
  },
  {
    src: "/images/gallery/slide-7.jpg",
    label: "Clean",
    alt: "Clean beauty: paraben free, artificial colorant free, artificial fragrance free, vegan",
    caption: "Vegan & artificial fragrance-free formula",
    isClean: false,
  },
  {
    src: "/images/gallery/slide-8.jpg",
    label: "Pack View",
    alt: "Full front and back view of the 345 Relief Cream tube and outer carton",
    caption: "Tube and outer carton details",
    isClean: true,
  },
];

export default function ProductGallery() {
  const [selected, setSelected] = useState(0);
  const photo = galleryPhotos[selected];

  function prev() {
    setSelected((current) => (current - 1 + galleryPhotos.length) % galleryPhotos.length);
  }

  function next() {
    setSelected((current) => (current + 1) % galleryPhotos.length);
  }

  return (
    <div className="v2-gallery">
      <figure className="v2-product-frame" id="product-gallery-image" aria-live="polite">
        <div className={`v2-product-photo ${photo.isClean ? "is-pack" : "is-editorial"}`}>
          <Image
            key={photo.src}
            src={photo.src}
            alt={photo.alt}
            fill
            priority={selected === 0}
            sizes="(max-width: 850px) 100vw, 50vw"
          />
          <button
            type="button"
            className="v2-gallery-arrow is-prev"
            aria-label="Previous product photo"
            onClick={prev}
          >
            ←
          </button>
          <button
            type="button"
            className="v2-gallery-arrow is-next"
            aria-label="Next product photo"
            onClick={next}
          >
            →
          </button>
        </div>
        <figcaption className="v2-gallery-caption">
          <span>{photo.caption}</span>
          <span>{selected + 1} / {galleryPhotos.length}</span>
        </figcaption>
      </figure>
      <div className="v2-gallery-thumbnails" role="group" aria-label="Product photos">
        {galleryPhotos.map((item, index) => (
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
