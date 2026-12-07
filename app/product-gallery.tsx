"use client";

import Image from "next/image";
import { createPortal } from "react-dom";
import { useEffect, useState } from "react";

const galleryPhotos = [
  {
    src: "/images/gallery/1.png",
    label: "3·4·5 Blend",
    alt: "Dr. Althea 345 Relief Cream tube showing the 3·4·5 blend and product label",
    caption: "The 3 · 4 · 5 ingredient system",
    isClean: true,
  },
  {
    src: "/images/gallery/2.png",
    label: "Benefits",
    alt: "Dr. Althea 345 Relief Cream product information and benefits",
    caption: "Targeted barrier and post-acne care",
    isClean: true,
  },
  {
    src: "/images/gallery/3.png",
    label: "Actives",
    alt: "Dr. Althea 345 Relief Cream ingredients and active components",
    caption: "Core active ingredients",
    isClean: true,
  },
  {
    src: "/images/gallery/4.png",
    label: "Skin Fit",
    alt: "Dr. Althea 345 Relief Cream skincare product image",
    caption: "A closer look at the formula",
    isClean: true,
  },
  {
    src: "/images/gallery/5.jpg",
    label: "Routine",
    alt: "Dr. Althea 345 Relief Cream in a skincare routine",
    caption: "Fits seamlessly into your daily routine",
    isClean: true,
  },
  {
    src: "/images/gallery/6.png",
    label: "How it feels",
    alt: "Dr. Althea 345 Relief Cream skincare product image",
    caption: "Explore the product",
    isClean: true,
  },
  {
    src: "/images/gallery/7.jpg",
    label: "More details",
    alt: "Dr. Althea 345 Relief Cream product photo",
    caption: "More product details",
    isClean: true,
  },
];

export default function ProductGallery() {
  const [selected, setSelected] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const photo = galleryPhotos[selected];

  function prev() {
    setSelected((current) => (current - 1 + galleryPhotos.length) % galleryPhotos.length);
  }

  function next() {
    setSelected((current) => (current + 1) % galleryPhotos.length);
  }

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLightboxOpen(false);
      if (event.key === "ArrowLeft") prev();
      if (event.key === "ArrowRight") next();
    };
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [lightboxOpen]);

  const imageStage = (large = false) => (
    <div
      className={`v2-product-photo ${photo.isClean ? "is-pack" : "is-editorial"}${large ? " is-lightbox-image" : ""}`}
      onTouchStart={(event) => setTouchStart(event.touches[0]?.clientX ?? null)}
      onTouchEnd={(event) => {
        if (touchStart === null) return;
        const distance = event.changedTouches[0]?.clientX - touchStart;
        if (distance > 45) prev();
        if (distance < -45) next();
        setTouchStart(null);
      }}
    >
      <button className="v2-gallery-image-button" type="button" aria-label={`Zoom image: ${photo.label}`} onClick={() => setLightboxOpen(true)}>
        <Image key={photo.src} src={photo.src} alt={photo.alt} fill priority={selected === 0} sizes={large ? "(max-width: 850px) 92vw, 78vw" : "(max-width: 850px) 100vw, 58vw"} />
      </button>
      <button type="button" className="v2-gallery-arrow is-prev" aria-label="Previous product photo" onClick={prev}>←</button>
      <button type="button" className="v2-gallery-arrow is-next" aria-label="Next product photo" onClick={next}>→</button>
      <span className="v2-gallery-counter" aria-live="polite">{selected + 1} / {galleryPhotos.length}</span>
    </div>
  );

  return (
    <div className="v2-gallery" tabIndex={0} aria-label="Product image gallery" onKeyDown={(event) => { if (event.key === "ArrowLeft") prev(); if (event.key === "ArrowRight") next(); }}>
      <figure className="v2-product-frame" id="product-gallery-image" aria-live="polite">
        {imageStage()}
        <figcaption className="v2-gallery-caption">
          <span>{photo.caption}</span>
          <span className="v2-gallery-dots" aria-label={`Photo ${selected + 1} of ${galleryPhotos.length}`}>
        {galleryPhotos.map((item, index) => <button key={`${item.src}-${index}`} type="button" aria-label={`Show photo ${index + 1}: ${item.label}`} aria-current={index === selected ? "true" : undefined} onClick={() => setSelected(index)} />)}
          </span>
        </figcaption>
      </figure>
      <section className="v2-gallery-more" aria-label="More product photos">
        <h2>Explore all product photos</h2>
        <div className="v2-gallery-thumbnails" role="group" aria-label="Product photos">
          {galleryPhotos.map((item, index) => (
            <button
              key={`${item.src}-${index}`}
              type="button"
              aria-pressed={index === selected}
              aria-controls="product-gallery-image"
              aria-label={`View ${item.label.toLowerCase()} photo`}
              onClick={() => setSelected(index)}
            >
              <span className="v2-thumbnail-image">
                <Image src={item.src} alt="" fill sizes="(max-width: 850px) 45vw, (max-width: 1280px) 28vw, 220px" />
              </span>
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </section>
      {lightboxOpen && createPortal(<div className="storefront-page v2-gallery-portal"><div className="v2-gallery-lightbox" role="dialog" aria-modal="true" aria-label={`Product image: ${photo.label}`} onClick={() => setLightboxOpen(false)}>
        <button className="v2-lightbox-close" type="button" aria-label="Close image zoom" onClick={() => setLightboxOpen(false)}>×</button>
        <div className="v2-lightbox-stage" onClick={(event) => event.stopPropagation()}>{imageStage(true)}</div>
      </div></div>, document.body)}
    </div>
  );
}
