"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  customerReviews,
  dermatologists,
  faqs,
  ingredientGroups,
  keyBenefits,
  keyIngredients,
  reviewSummary,
  transformations,
  ugcVideos,
} from "@/content/brand-data";
import { fulfilment, previewPricePaise, seller, stock } from "@/content/seller";
import { formatMoney, PRODUCT_NAME, type StorefrontOffer } from "@/lib/store";
import ProductPrice from "./product-price";
import ProductGallery from "./product-gallery";
import HeroActivity from "./hero-activity";

type SiteExperienceProps = {
  offer: StorefrontOffer | null;
  preview: boolean;
};

export default function SiteExperience({ offer, preview }: SiteExperienceProps) {
  const price = offer?.unitPricePaise ?? (preview ? previewPricePaise : null);
  const compareAt = preview ? null : offer?.compareAtPaise ?? null;
  const checkoutLabel = preview ? "Preview checkout" : "Buy now";
  const [quantity, setQuantity] = useState(1);
  const checkoutHref = `/checkout?quantity=${quantity}`;
  const subtotal = price === null ? null : price * quantity;
  const [solidNav, setSolidNav] = useState(false);
  const [activeGroup, setActiveGroup] = useState(0);
  const [playingVideo, setPlayingVideo] = useState<string | null>(null);
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});

  function toggleVideo(id: string) {
    const target = videoRefs.current[id];
    if (!target) return;

    Object.entries(videoRefs.current).forEach(([key, el]) => {
      if (key !== id && el && !el.paused) {
        el.pause();
      }
    });

    if (target.paused) {
      target.muted = false;
      void target.play().catch(() => {
        target.muted = true;
        void target.play().catch(() => undefined);
      });
      setPlayingVideo(id);
    } else {
      target.pause();
      setPlayingVideo(null);
    }
  }

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const onScroll = () => setSolidNav(window.scrollY > 36);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    if (reduced) return () => window.removeEventListener("scroll", onScroll);

    gsap.registerPlugin(ScrollTrigger);
    const lenis = new Lenis({ duration: 1.15, smoothWheel: true, wheelMultiplier: 0.85, anchors: { duration: 1.15 } });
    let frame = 0;
    const tick = (time: number) => { lenis.raf(time); frame = requestAnimationFrame(tick); };
    frame = requestAnimationFrame(tick);
    lenis.on("scroll", () => ScrollTrigger.update());

    const ctx = gsap.context(() => {
      gsap.fromTo(".hero-copy > *", { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, stagger: 0.12, ease: "power3.out", delay: 0.2 });
      gsap.utils.toArray<HTMLElement>(".reveal").forEach((el) => gsap.fromTo(el, { y: 32, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 82%", once: true } }));
      gsap.utils.toArray<HTMLElement>(".photo-reveal").forEach((frame) => {
        gsap.fromTo(frame, { y: 28, opacity: 0, scale: 0.985 }, { y: 0, opacity: 1, scale: 1, duration: 1.15, ease: "power3.out", scrollTrigger: { trigger: frame, start: "top 84%", once: true } });
        const photo = frame.querySelector<HTMLElement>(".parallax-photo");
        if (photo) gsap.to(photo, { yPercent: -5, scale: 1.07, ease: "none", scrollTrigger: { trigger: frame, start: "top bottom", end: "bottom top", scrub: 0.8 } });
      });
      gsap.to(".texture-image", { scale: 1, ease: "none", scrollTrigger: { trigger: ".texture-section", start: "top bottom", end: "bottom top", scrub: 0.8 } });
      ScrollTrigger.create({ trigger: ".concept-section", start: "top top", end: "bottom bottom", onUpdate: (self) => setActiveGroup(Math.min(2, Math.floor(self.progress * 3))) });
      const media = gsap.matchMedia();
      media.add("(min-width: 851px)", () => {
        const section = document.querySelector<HTMLElement>(".ritual-section");
        const timeline = document.querySelector<HTMLOListElement>(".ritual-steps");
        if (!section || !timeline) return;
        const distance = () => Math.max(0, timeline.scrollWidth - window.innerWidth + window.innerWidth * 0.08);
        gsap.to(timeline, { x: () => -distance(), ease: "none", scrollTrigger: { trigger: section, start: "top top", end: () => `+=${distance()}`, scrub: 0.8, pin: true, anticipatePin: 1, invalidateOnRefresh: true } });
      });
    });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
      ctx.revert();
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
      lenis.destroy();
    };
  }, []);

  return <>
    <header className={`site-nav v2-nav ${solidNav ? "is-solid" : ""}`}>
      <Link className="wordmark" href="/" aria-label={`${seller.name} home`}>{seller.name}</Link>
      <nav className="desktop-nav" aria-label="Main navigation">
        <a href="#product-details">Product</a>
        <a href="#videos">Videos</a>
        <a href="#reviews">Reviews</a>
        <a href="#ingredients">Ingredients</a>
        <a href="#ritual">Routine</a>
        <a href="#faq">FAQ</a>
      </nav>
      <Link className="nav-buy" href={checkoutHref}>{checkoutLabel}</Link>
    </header>

    <main id="top">
      <section className="hero v2-hero" aria-labelledby="hero-title">
        <nav className="v2-breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Home</Link><span aria-hidden="true">/</span><span>Dr. Althea 345 Relief Cream</span>
        </nav>
        <ProductGallery />
        <div className="hero-copy">
          <div className="v2-product-heading">
            <p className="eyebrow">Dr. Althea &middot; 50 ml</p>
            <a href="#reviews" className="v2-rating-pill" aria-label={`Rated ${reviewSummary.average} out of 5 across ${reviewSummary.totalCount} reviews`}>
              <span aria-hidden="true">★★★★★</span>
              <strong>{reviewSummary.average}</strong>
              <span>({reviewSummary.totalCount} reviews)</span>
            </a>
            {preview && <span className="v2-preview-label">Store preview</span>}
          </div>
          <h1 id="hero-title">345 <em>Relief</em> Cream</h1>
          <p className="hero-subtitle">Barrier-repair daily gel-cream with 12 targeted actives for calm, hydrated, even-toned glass skin.</p>
          <ul className="v2-product-highlights">
            <li>Fades dark spots &amp; post-acne marks</li>
            <li>Repairs &amp; shields sensitive skin barrier</li>
            <li>Niacinamide, panthenol &amp; ceramide NP</li>
            <li>Lightweight, vegan &amp; fragrance-free texture</li>
          </ul>
          <ProductPrice price={price} compareAt={compareAt} preview={preview} />
          <div className="v2-purchase-row">
            <div className="v2-quantity-field">
              <span id="product-quantity-label">Quantity</span>
              <div className="v2-quantity-control" role="group" aria-labelledby="product-quantity-label">
                <button type="button" disabled={quantity === 1} aria-label="Decrease quantity" onClick={() => setQuantity(count => Math.max(1, count - 1))}>−</button>
                <output aria-label="Selected quantity" aria-live="polite">{quantity}</output>
                <button type="button" disabled={quantity === 5} aria-label="Increase quantity" onClick={() => setQuantity(count => Math.min(5, count + 1))}>+</button>
              </div>
            </div>
            <div className="v2-subtotal" aria-live="polite">
              <span>Subtotal · {quantity} {quantity === 1 ? "tube" : "tubes"}</span>
              <strong>{subtotal === null ? "Price unavailable" : formatMoney(subtotal)}</strong>
            </div>
          </div>
          <Link className="button button-dark v2-buy-button" href={checkoutHref}>
            {checkoutLabel}<span aria-hidden="true">↗</span>
          </Link>
          <p className="v2-seller-line">Sold and fulfilled by <strong>{seller.name}</strong>, an independent retailer.</p>
          <div className="v2-buying-details">
            <div><span>Payment</span><strong>{preview ? "Razorpay online checkout" : offer?.razorpayEnabled ? "Secure online checkout" : "Currently unavailable"}</strong></div>
            <div><span>Shipping</span><strong>{preview || offer?.shippingPaise == null ? "To be confirmed" : offer.shippingPaise === 0 ? "Free" : formatMoney(offer.shippingPaise)}</strong></div>
            {fulfilment.deliveryEstimate && <div><span>Delivery estimate</span><strong>{fulfilment.deliveryEstimate}</strong></div>}
          </div>
          <div className="v2-purchase-links">
            <Link href="/policies/shipping">Delivery details</Link>
            <Link href="/policies/returns">Returns & refunds</Link>
            <Link href="/policies/contact">Ask a question</Link>
          </div>
        </div>
        <HeroActivity preview={preview} />
      </section>

      <section className="faq-section section-pad v2-early-faq" id="faq">
        <div className="faq-heading reveal">
          <div className="section-label">A FEW NOTES</div>
          <h2>Good to<br /><em>know.</em></h2>
          <p>Clear answers for adding 345 Relief Cream to your routine.</p>
        </div>
        <div className="faq-list">{faqs.map((item) => <details className="faq-item" key={item.q}><summary>{item.q}<span aria-hidden="true" /></summary><p>{item.a}</p></details>)}</div>
      </section>

      <section className="v2-videos-section section-pad" id="videos" aria-labelledby="videos-title">
        <div className="v2-section-head reveal">
          <div>
            <p className="eyebrow">Real routines &amp; texture</p>
            <h2 id="videos-title">What people<br /><em>are saying.</em></h2>
          </div>
          <p className="v2-section-lead">Watch real customer clips showing texture, absorption, and daily barrier care.</p>
        </div>
        <div className="v2-video-grid">
          {ugcVideos.map((item) => {
            const isPlaying = playingVideo === item.id;
            return (
              <article className="v2-video-card reveal" key={item.id}>
                <div className="v2-video-frame">
                  <video
                    ref={(el) => { videoRefs.current[item.id] = el; }}
                    src={item.src}
                    poster={item.poster}
                    playsInline
                    preload="metadata"
                    controls={isPlaying}
                    onEnded={() => setPlayingVideo((current) => (current === item.id ? null : current))}
                    onPause={() => setPlayingVideo((current) => (current === item.id ? null : current))}
                  />
                  {!isPlaying && (
                    <button
                      type="button"
                      className="v2-video-play"
                      aria-label={`Play video: ${item.title}`}
                      onClick={() => toggleVideo(item.id)}
                    >
                      <span aria-hidden="true">▶</span>
                    </button>
                  )}
                </div>
                <div className="v2-video-caption">
                  <h3>{item.title}</h3>
                  <p>{item.subtitle}</p>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="v2-reviews-section section-pad" id="reviews" aria-labelledby="reviews-title">
        <div className="v2-section-head reveal">
          <div>
            <p className="eyebrow">Visible results &amp; feedback</p>
            <h2 id="reviews-title">Customer stories<br /><em>&amp; results.</em></h2>
          </div>
          <div className="v2-rating-summary">
            <strong>{reviewSummary.average}<span>/5</span></strong>
            <div>
              <span className="v2-stars" aria-label="4.9 out of 5 stars">★★★★★</span>
              <p>{reviewSummary.totalCount} reviews · {reviewSummary.recommendPercent} recommend</p>
            </div>
          </div>
        </div>

        <div className="v2-transformations-grid">
          {transformations.map((story) => (
            <article className="v2-transformation-card reveal" key={story.name}>
              <div className="v2-before-after">
                <figure>
                  <Image src={story.before} alt={`${story.name} before using 345 Relief Cream`} fill sizes="(max-width: 850px) 45vw, 220px" />
                </figure>
                <figure>
                  <Image src={story.after} alt={`${story.name} after using 345 Relief Cream`} fill sizes="(max-width: 850px) 45vw, 220px" />
                </figure>
              </div>
              <div className="v2-transformation-body">
                <span className="v2-concern-tag">{story.concern}</span>
                <p className="v2-quote">&ldquo;{story.quote}&rdquo;</p>
                <p className="v2-reviewer">{story.name}, {story.age} <span>· Verified buyer</span></p>
              </div>
            </article>
          ))}
        </div>

        <div className="v2-written-reviews">
          {customerReviews.map((review, index) => (
            <article className={`v2-review-card reveal ${index < 2 ? "is-featured" : ""}`} key={review.author}>
              <div className="v2-review-meta">
                <span className="v2-stars" aria-label="5 out of 5 stars">★★★★★</span>
                <span className="v2-verified-pill">{review.badge}</span>
              </div>
              <h3>{review.title}</h3>
              <p>{review.body}</p>
              <div className="v2-review-author">
                <span className="v2-avatar" aria-hidden="true">{review.initials}</span>
                <div>
                  <strong>{review.author}</strong>
                  <span>Recommends this product</span>
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="v2-derm-block">
          <div className="v2-derm-header reveal">
            <p className="eyebrow">Clinical perspective</p>
            <h3>Recommended by dermatologists</h3>
          </div>
          <div className="v2-derm-grid">
            {dermatologists.map((doc) => (
              <article className="v2-derm-card reveal" key={doc.name}>
                <div className="v2-derm-person">
                  <div className="v2-derm-photo">
                    <Image src={doc.image} alt={doc.name} fill sizes="64px" />
                  </div>
                  <div>
                    <strong>{doc.name}</strong>
                    <span>{doc.role} · Verified</span>
                  </div>
                </div>
                <p>&ldquo;{doc.quote}&rdquo;</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="v2-details section-pad" id="product-details" aria-labelledby="product-details-title">
        <div className="reveal">
          <p className="eyebrow">Product details</p>
          <h2 id="product-details-title">Know what<br /><em>arrives.</em></h2>
          <p>Check the pack, seller and delivery information before you order.</p>
          {stock.backPhoto && <figure className="v2-back-pack">
            <Image src={stock.backPhoto} alt={`Back label of ${PRODUCT_NAME}`} fill sizes="(max-width: 850px) 90vw, 40vw" />
          </figure>}
        </div>
        <div className="v2-fact-panel reveal">
          <dl>
            <div><dt>Product</dt><dd>{PRODUCT_NAME}</dd></div>
            <div><dt>Net quantity</dt><dd>50 ml</dd></div>
            <div><dt>Sold by</dt><dd>{seller.legalName || seller.name}</dd></div>
            {stock.countryOfOrigin && <div><dt>Country of origin</dt><dd>{stock.countryOfOrigin}</dd></div>}
            {stock.importerName && <div><dt>Importer</dt><dd>{stock.importerName}<br />{stock.importerAddress}</dd></div>}
            {stock.batch && <div><dt>Batch</dt><dd>{stock.batch}</dd></div>}
            {stock.useBy && <div><dt>Use by</dt><dd>{stock.useBy}</dd></div>}
            {stock.mrpPaise !== null && <div><dt>Printed MRP</dt><dd>{formatMoney(stock.mrpPaise)}</dd></div>}
          </dl>
          {preview && <p className="v2-muted">Pack declarations and current stock details are pending confirmation.</p>}
          <Link className="text-link" href="/policies/shipping">Shipping & delivery</Link>
        </div>
      </section>

      <section className="intro section-pad">
        <div className="intro-content reveal">
          <p className="eyebrow">A thoughtful balance</p>
          <h2>Three ways to care.<br /><em>One quiet ritual.</em></h2>
          <p>345 brings together ingredient groupings for blemish relief, nourishment and soothing care in a lightweight daily moisturiser.</p>
          <div className="v2-benefits-mini">
            {keyBenefits.map((benefit) => (
              <div key={benefit.title}>
                <strong>{benefit.title}</strong>
                <span>{benefit.detail}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="intro-visual photo-reveal">
          <p className="section-label">THE 3 · 4 · 5 CONCEPT</p>
          <Image
            className="intro-photo"
            src={stock.backPhoto || stock.frontPhoto || "/images/testimonials/benefits-showcase.png"}
            alt={stock.backPhoto ? `Back label of ${PRODUCT_NAME}` : `${PRODUCT_NAME} cream texture on fingertip`}
            width={1086}
            height={1448}
            style={{ height: "auto", objectFit: "contain" }}
            sizes="(max-width: 850px) min(90vw, 25rem), min(33vw, 25rem)"
          />
        </div>
        <span className="intro-mark" aria-hidden="true">345</span>
      </section>

      <section className="concept-section" id="concept" aria-label="The 3-4-5 ingredient concept">
        <div className="concept-sticky">
          <div className="concept-heading"><p className="eyebrow">The 3 · 4 · 5 concept</p><h2>Care, in balance.</h2></div>
          <div className="concept-number" aria-hidden="true">{ingredientGroups[activeGroup].number}</div>
          <div className="concept-copy" aria-live="polite" aria-atomic="true">
            <p className="eyebrow">{ingredientGroups[activeGroup].number} ingredient group</p>
            <h3>{ingredientGroups[activeGroup].title}</h3>
            <p className="group-note">{ingredientGroups[activeGroup].note}</p>
            <ul>{ingredientGroups[activeGroup].ingredients.map((ingredient) => <li key={ingredient}>{ingredient}</li>)}</ul>
            <div className="concept-progress" aria-label={`Group ${activeGroup + 1} of 3`}>{ingredientGroups.map((group, i) => <span key={group.number} className={i === activeGroup ? "current" : ""} />)}</div>
          </div>
        </div>
      </section>

      <section className="texture-section" aria-labelledby="texture-title">
        <div className="texture-frame"><Image className="texture-image" src="/images/texture.webp" alt="Close-up of a silky cream texture on a warm stone surface" fill sizes="100vw" loading="lazy" /></div>
        <div className="texture-overlay"><p className="eyebrow">A lighter touch</p><h2 id="texture-title">Comfort, without<br /><em>the weight.</em></h2><p>A silky, fast-absorbing gel-cream feel, made for a comfortable finish.</p></div>
      </section>

      <section className="ingredients-section section-pad" id="ingredients">
        <div className="ingredients-heading reveal"><div className="section-label">INGREDIENT NOTES</div><h2>Simple care,<br /><em>considered.</em></h2><p>Selected ingredients, described with care.</p>
          <figure className="ingredient-still photo-reveal"><Image className="parallax-photo" src="/images/stone-water-still-life.webp" alt="Clear water and a single green leaf on pale travertine" fill sizes="(max-width: 850px) 100vw, 34vw" loading="lazy" /></figure>
        </div>
        <div className="ingredient-panel">
          <div className="ingredient-cards">{keyIngredients.map((item, i) => <article className={`ingredient-card reveal card-${i + 1}`} key={item.name}><span className="ingredient-count">0{i + 1}</span><h3>{item.name}</h3><p>{item.benefit}</p><span className="card-rule" /></article>)}</div>
          <figure className="botanical-still photo-reveal"><Image className="parallax-photo" src="/images/botanical-still-life.webp" alt="Fresh green leaves and white flowers resting on warm stone" fill sizes="(max-width: 850px) 100vw, 58vw" loading="lazy" /></figure>
        </div>
      </section>

      <section className="ritual-section section-pad" id="ritual">
        <div className="ritual-heading reveal"><div className="section-label">THE RITUAL</div><h2>Four quiet<br /><em>steps.</em></h2><p>Use morning and night.</p></div>
        <ol className="ritual-steps">{["Cleanse", "Prep with toner or serum (optional)", "Apply a small amount", "Gently massage until absorbed"].map((step, i) => <li className="reveal" key={step}><span className="ritual-dot" aria-hidden="true" /><span className="step-no">0{i + 1}</span><h3>{step}</h3></li>)}</ol>
      </section>

      <section className="skin-section section-pad">
        <figure className="skin-art v2-howto-video photo-reveal">
          <video
            src="/videos/how-to-use.mp4"
            autoPlay
            loop
            muted
            playsInline
            controls
            aria-label="How to apply Dr. Althea 345 Relief Cream"
          />
          <figcaption>How to apply · AM &amp; PM</figcaption>
        </figure>
        <div className="skin-copy reveal">
          <div className="section-label">HOW TO USE</div>
          <h2>For the days<br /><em>skin needs ease.</em></h2>
          <p>Cleanse thoroughly, layer your lightweight toner or serum, and seal your routine with an even layer of 345 Relief Cream morning and night.</p>
          <a className="text-link" href="#ritual">Explore the ritual</a>
        </div>
      </section>

      <section className="final-cta" id="buy-options">
        <div className="cta-copy reveal">
          <h2>Add 345 to<br /><em>your routine.</em></h2>
          <p>Dr. Althea 345 Relief Cream &middot; 50 ml</p>
        </div>
        <div className="cta-actions reveal">
          <ProductPrice price={price} compareAt={compareAt} preview={preview} />
          <Link className="retailer-button" href={checkoutHref}>{checkoutLabel} <span aria-hidden="true">&#8599;</span></Link>
          <p className="cta-footnote">{offer?.razorpayEnabled ? "Secure online checkout" : `Sold by ${seller.name}`}</p>
        </div>
      </section>
    </main>
    <div className="v2-mobile-buy">
      <div aria-live="polite"><span>{quantity} {quantity === 1 ? "tube" : "tubes"} · {preview ? "Preview subtotal" : "Subtotal"}</span><strong>{subtotal === null ? "Price unavailable" : formatMoney(subtotal)}</strong></div>
      <Link className="button button-dark" href={checkoutHref}>{checkoutLabel}<span aria-hidden="true">↗</span></Link>
    </div>
  </>;
}
