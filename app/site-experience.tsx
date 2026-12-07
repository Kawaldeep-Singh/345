"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  faqs,
  keyBenefits,
  keyIngredients,
} from "@/content/brand-data";
import { fulfilment, seller, stock } from "@/content/seller";
import { formatMoney, PRODUCT_NAME, type StorefrontOffer } from "@/lib/store";
import ProductPrice from "./product-price";
import ProductGallery from "./product-gallery";

type SiteExperienceProps = {
  offer: StorefrontOffer | null;
  preview: boolean;
};

export default function SiteExperience({ offer, preview }: SiteExperienceProps) {
  const price = offer?.unitPricePaise ?? null;
  const compareAt = preview ? null : offer?.compareAtPaise ?? null;
  const discountEndsAt = preview ? null : offer?.discountEndsAt ?? null;
  const checkoutLabel = preview ? "Preview checkout" : "Continue to checkout";
  const [quantity, setQuantity] = useState(1);
  const checkoutHref = `/checkout?quantity=${quantity}`;
  const subtotal = price === null ? null : price * quantity;
  const quickAnswers = [
    { question: "What is the 345 Relief Cream?", answer: "A lightweight gel-cream moisturiser for everyday use." },
    { question: "When should I apply it?", answer: "Use it morning and evening after lighter skincare steps, as your moisturising step." },
    { question: "What skin types is it described for?", answer: "The product information describes it for all skin types, including sensitive and acne-prone skin. Patch test if your skin is reactive." },
    { question: "How soon will I notice a difference?", answer: "There is no fixed timeline. Skin and routines differ, so changes in feel or appearance vary from person to person." },
    { question: "Can it replace a treatment?", answer: "It is a moisturiser, not a medical treatment. Follow the guidance of your healthcare professional for a skin condition." },
    { question: "Where can I check delivery and returns?", answer: "Review the shipping and returns policies before ordering; delivery details are confirmed at checkout." },
  ];
  const [solidNav, setSolidNav] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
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
      gsap.fromTo(".hero-copy", { y: 16, opacity: 0.78 }, { y: 0, opacity: 1, duration: 0.85, ease: "power3.out", delay: 0.15 });
      gsap.utils.toArray<HTMLElement>(".reveal").forEach((el) => gsap.fromTo(el, { y: 20 }, { y: 0, duration: 0.75, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 82%", once: true } }));
      gsap.utils.toArray<HTMLElement>(".photo-reveal").forEach((frame) => {
        gsap.fromTo(frame, { y: 20, scale: 0.99 }, { y: 0, scale: 1, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: frame, start: "top 84%", once: true } });
        const photo = frame.querySelector<HTMLElement>(".parallax-photo");
        if (photo) gsap.to(photo, { yPercent: -5, scale: 1.07, ease: "none", scrollTrigger: { trigger: frame, start: "top bottom", end: "bottom top", scrub: 0.8 } });
      });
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
    <div className="soothe-announcement">Free shipping on every order · Secure payments by Razorpay</div>
    <header className={`site-nav v2-nav soothe-header ${solidNav ? "is-solid" : ""}`}>
      <Link className="soothe-logo-link" href="/" aria-label={`${seller.name} home`}><Image src="/brand/soothe-studio-logo.png" alt="Soothe Studio · Beauty, Care, You" width={132} height={88} priority /></Link>
      <nav className="desktop-nav" aria-label="Main navigation">
        <a href="#product-gallery-image">Product</a>
        <a href="#ingredients">Ingredients</a>
        <a href="#ritual">Routine</a>
        <a href="#faq">FAQ</a>
        <a href={`mailto:${seller.supportEmail}`}>Contact</a>
      </nav>
      <button className="soothe-cart-button" type="button" aria-label={`Open bag, ${quantity} items`} onClick={() => setCartOpen(true)}>Bag <span>{quantity}</span></button>
      <Link className="nav-buy" href={checkoutHref}>{preview ? checkoutLabel : "Buy now"}</Link>
    </header>
    {cartOpen && <div className="soothe-cart-backdrop" role="presentation" onClick={() => setCartOpen(false)}><aside className="soothe-cart-drawer" role="dialog" aria-modal="true" aria-label="Your bag" onClick={event => event.stopPropagation()}><button type="button" className="soothe-cart-close" onClick={() => setCartOpen(false)} aria-label="Close bag">×</button><p className="eyebrow">Your bag</p><h2>One daily ritual.</h2><div className="soothe-cart-item"><Image src="/images/pack.png" alt="Dr. Althea 345 Relief Cream" width={72} height={88}/><div><strong>Dr. Althea 345 Relief Cream</strong><span>50 ml · Qty {quantity}</span><b>{price === null ? "Price unavailable" : formatMoney(price * quantity)}</b></div></div><Link className="button button-dark" href={checkoutHref}>Go to checkout</Link></aside></div>}

    <main id="top">
      <section className="hero v2-hero soothe-hero" aria-labelledby="hero-title">
        <ProductGallery />
        <div className="hero-copy">
          <div className="v2-product-heading">
            <p className="eyebrow"><span className="soothe-sparkle" aria-hidden="true">✦</span> Dr. Althea &middot; 50 ml <span className="soothe-hero-tagline">BEAUTY • CARE • YOU</span></p>
            {preview && <span className="v2-preview-label">Store preview</span>}
          </div>
          <h1 id="hero-title">345 <em>Relief</em> Cream</h1>
          <p className="hero-subtitle">A light daily gel-cream for a hydrated, comfortable-feeling skin barrier.</p>
          <ul className="v2-product-highlights">
            <li>Lightweight moisture for everyday use</li>
            <li>Made with niacinamide, panthenol and ceramide NP</li>
            <li>For morning and evening routines</li>
          </ul>
          <div className="v2-set-picker" aria-label="Choose a set">
            <span className="v2-set-label">Choose your set</span>
            <button type="button" className="is-selected" aria-pressed="true"><span className="v2-set-card-top"><strong>Cream</strong><span className="v2-set-check" aria-hidden="true">✓</span></span><span className="v2-set-card-meta">50 ml · Current product</span></button>
            <button type="button" className="is-unavailable" disabled><span className="v2-set-card-top"><strong>Mist</strong></span><span className="v2-set-card-meta"><span className="v2-set-soon">Coming soon</span></span></button>
            <button type="button" className="is-unavailable" disabled><span className="v2-set-card-top"><strong>Bundle</strong></span><span className="v2-set-card-meta"><span className="v2-set-soon">Coming soon</span></span></button>
          </div>
          <div className="soothe-quantity-sets" aria-label="Choose quantity">
            {[1, 2, 3].map((count) => <button key={count} type="button" className={quantity === count ? "is-selected" : ""} aria-pressed={quantity === count} onClick={() => setQuantity(count)}><strong>{count} {count === 1 ? "tube" : "tubes"}</strong><span>{price === null ? "Price unavailable" : formatMoney(price * count)}</span></button>)}
          </div>
          <ProductPrice price={price} compareAt={compareAt} discountEndsAt={discountEndsAt} preview={preview} />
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
            {preview ? checkoutLabel : "Buy now"}<span aria-hidden="true">↗</span>
          </Link>
          <p className="v2-razorpay-note">Secured by Razorpay · UPI, cards, netbanking</p>
          <p className="v2-seller-line">Sold and fulfilled by <strong>Soothe Studio</strong>, an independent retailer.</p>
          <div className="soothe-product-accordions">
            <details><summary>Payment · Razorpay</summary><p>Pay securely with Razorpay (UPI, cards, netbanking, wallets).</p></details>
            <details><summary>Shipping · Free</summary><p>Free shipping on every order. Estimated delivery within 5 days of order confirmation; timing may vary by destination and courier.</p></details>
            <details><summary>Delivery estimate</summary><p>{fulfilment.deliveryEstimate || "Your delivery estimate is confirmed for your address during checkout."}</p></details>
            <details><summary>Returns &amp; refunds</summary><p><Link href="/policies/returns">Read the current returns and refunds policy.</Link></p></details>
            <details><summary>Ask a question</summary><p><a href={`mailto:${seller.supportEmail}`}>Email {seller.supportEmail}</a></p></details>
            <details><summary>Authenticity &amp; pack details</summary><p>We’re an independent retailer. Contact us to confirm batch, importer or pack details before ordering.</p></details>
          </div>
        </div>
      </section>
      <section className="v2-authenticity section-pad" aria-labelledby="authenticity-title">
        <div className="v2-authenticity-copy"><p className="eyebrow">A little clarity before you order</p><h2 id="authenticity-title">Know what you’re <em>bringing home.</em></h2><p>We’re an independent retailer. Product size, seller details, delivery terms and returns information are available here before checkout. If you want to confirm pack or batch details, contact us and we’ll help.</p><Link className="text-link" href="/policies/contact">Ask about this product</Link></div>
        <div className="v2-authenticity-points"><div><span>01</span><strong>Clear seller details</strong><p>Know who takes your order and fulfils it.</p></div><div><span>02</span><strong>Secure checkout</strong><p>Payments are processed by Razorpay.</p></div><div><span>03</span><strong>Policies up front</strong><p>Check shipping and returns before buying.</p></div></div>
      </section>

      <section className="v2-videos-section section-pad" aria-labelledby="ugc-title">
        <div className="v2-section-head"><div><p className="eyebrow">From our community</p><h2 id="ugc-title">Real routines, <em>real people.</em></h2></div><p className="v2-section-lead">Customer videos shared with permission.</p></div>
        <div className="v2-video-grid">{[1,2,3,4].map((n) => <article className="v2-video-card" key={n}><div className="v2-video-frame"><video src={`/videos/ugc-${n}.mp4`} poster={`/videos/ugc-${n}-poster.jpg`} controls playsInline preload="none" aria-label={`Customer skincare routine video ${n}`} /></div><div className="v2-video-caption"><h3>Community routine</h3><p>Shared with permission</p></div></article>)}</div>
      </section>

      <section className="v2-reviews-section section-pad" aria-labelledby="reviews-title">
        <div className="v2-section-head"><div><p className="eyebrow">Routine snapshots</p><h2 id="reviews-title">Skin stories, <em>in progress.</em></h2></div><p className="v2-section-lead">Customer photos are personal snapshots. Results and routines differ for every person.</p></div>
        <div className="v2-review-photo-grid">{[1,2,3,4,5].map((n) => <article key={n}><div className="v2-review-before-after"><figure><Image src={`/images/testimonials/t${n}-before.png`} alt={`Customer photo before using the product, image ${n}`} width={400} height={400}/><figcaption>Before</figcaption></figure><figure><Image src={`/images/testimonials/t${n}-after.png`} alt={`Customer photo after using the product, image ${n}`} width={400} height={400}/><figcaption>After</figcaption></figure></div><p>Customer before and after photos, shared with permission.</p></article>)}</div>
      </section>

      <section className="v2-quick-answers section-pad" aria-labelledby="quick-answers-title">
        <div className="v2-section-head"><div><p className="eyebrow">A quick guide</p><h2 id="quick-answers-title">A few things<br /><em>to know.</em></h2></div><p className="v2-section-lead">Straightforward answers before you add it to your routine.</p></div>
        <div className="v2-quick-accordion">{quickAnswers.map((item) => <details key={item.question}><summary>{item.question}<span aria-hidden="true" /></summary><p>{item.answer}</p></details>)}</div>
      </section>

      <section className="v2-second-derm section-pad" aria-labelledby="derm-title">
        <div className="v2-section-head"><div><p className="eyebrow">A thoughtful routine</p><h2 id="derm-title">Let your skin set <em>the pace.</em></h2></div><p className="v2-section-lead">A few steady habits can make everyday skin care easier to follow.</p></div>
        <div className="v2-derm-grid"><div className="v2-routine-note"><p>Introduce new products one at a time, keep your routine comfortable, and give your skin time to adjust. If you have a persistent skin concern, ask a qualified professional for advice.</p><span>Everyday skin care note · Soothe Studio</span></div></div>
      </section>

      <section className="v2-editorial-strip" aria-label="Product details"><span>Daily gel-cream</span><span>50 ml</span><span>Morning + evening</span><span>Razorpay checkout</span></section>

      <section className="intro section-pad" id="benefits">
        <div className="intro-content reveal">
          <p className="eyebrow">Made for an everyday routine</p>
          <h2>Simple care,<br /><em>well considered.</em></h2>
          <p>A moisturiser with a light gel-cream feel, useful ingredient notes and a place in a simple morning or evening routine.</p>
          <div className="v2-benefit-grid">{keyBenefits.map((benefit, i) => <article key={benefit.title}><span>0{i + 1}</span><strong>{benefit.title}</strong><p>{benefit.detail}</p></article>)}</div>
        </div>
        <div className="intro-visual photo-reveal">
          <p className="section-label">PRODUCT DETAILS</p>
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

      <section className="ingredients-section section-pad" id="ingredients">
        <div className="ingredients-heading reveal"><div className="section-label">INGREDIENT NOTES</div><h2>Simple care,<br /><em>considered.</em></h2><p>Selected ingredients, described with care.</p>
          <figure className="ingredient-still photo-reveal"><Image className="parallax-photo" src="/images/stone-water-still-life.webp" alt="Clear water and a single green leaf on pale travertine" fill sizes="(max-width: 850px) 100vw, 34vw" loading="lazy" /></figure>
        </div>
        <div className="ingredient-panel">
          <div className="ingredient-cards">{keyIngredients.map((item, i) => <article className={`ingredient-card reveal card-${i + 1}`} key={item.name}><span className="ingredient-count">0{i + 1}</span><h3>{item.name}</h3><p>{item.benefit}</p><span className="card-rule" /></article>)}</div>
          <figure className="botanical-still photo-reveal"><Image className="parallax-photo" src="/images/botanical-still-life.webp" alt="Fresh green leaves and white flowers resting on warm stone" fill sizes="(max-width: 850px) 100vw, 58vw" loading="lazy" /></figure>
        </div>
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
          <h2>For the days <em>skin needs ease.</em></h2>
          <p>Cleanse thoroughly, layer your lightweight toner or serum, and seal your routine with an even layer of 345 Relief Cream morning and night.</p>
          <a className="text-link" href="#ritual">Explore the ritual</a>
        </div>
      </section>

      <section className="ritual-section section-pad" id="ritual">
        <div className="ritual-heading reveal"><div className="section-label">THE RITUAL</div><h2>Three simple <em>steps.</em></h2><p>Use morning and night.</p></div>
        <ol className="ritual-steps">{["Cleanse", "Prep with toner or serum (optional)", "Apply and gently massage until absorbed"].map((step, i) => <li className="reveal" key={step}><span className="ritual-dot" aria-hidden="true" /><span className="step-no">0{i + 1}</span><h3>{step}</h3></li>)}</ol>
      </section>

      <section className="v2-sourcing section-pad" aria-labelledby="sourcing-title">
        <div className="v2-sourcing-copy reveal"><p className="eyebrow">From product page to doorstep</p><h2 id="sourcing-title">A clear path to <em>your routine.</em></h2><p>We keep each step simple: review the product and seller details, place your order through secure checkout, then follow the delivery information shared for your location.</p><Link className="text-link" href="/policies/shipping">Read delivery details</Link></div>
        <ol className="v2-order-steps"><li><span>01</span><strong>Choose</strong><p>Review the product, size and seller.</p></li><li><span>02</span><strong>Checkout</strong><p>Confirm your delivery details and pay securely.</p></li><li><span>03</span><strong>Receive</strong><p>Use the delivery updates to follow your order.</p></li></ol>
      </section>

      <section className="v2-founder section-pad" aria-labelledby="founder-title">
        <div><p className="eyebrow">A note from Soothe Studio</p><h2 id="founder-title">Care should feel <em>clear and considered.</em></h2></div>
        <div><p>Soothe Studio is an independent retailer of Dr. Althea products. We want it to be easy to understand what you’re buying, who fulfils your order, and how to reach us if you need help.</p><span className="v2-founder-signoff">Soothe Studio · Gurugram</span></div>
      </section>

      <section className="v2-ratings-summary section-pad" aria-labelledby="ratings-title">
        <div><p className="eyebrow">Customer reviews</p><h2 id="ratings-title">Good care starts with <em>real experiences.</em></h2></div>
        <div className="v2-ratings-note"><span aria-hidden="true">✳</span><p>We don’t display star scores or review counts without verified buyer feedback. For product questions before ordering, our support team is here to help.</p><a className="text-link" href={`mailto:${seller.supportEmail}`}>Contact {seller.supportEmail}</a></div>
      </section>

      <section className="v2-comparison section-pad" aria-labelledby="comparison-title">
        <div className="v2-section-head reveal"><div><p className="eyebrow">A clearer way to shop</p><h2 id="comparison-title">Details that <em>matter.</em></h2></div><p className="v2-section-lead">A quick checklist for comparing skincare listings before checkout.</p></div>
        <div className="v2-table-wrap"><table><thead><tr><th scope="col">Before you order</th><th scope="col">Soothe Studio</th><th scope="col">Other sellers</th></tr></thead><tbody><tr><th scope="row">Product and size</th><td>Dr. Althea · 50 ml</td><td>Check the listing</td></tr><tr><th scope="row">Seller identity</th><td>Named retailer and support contacts</td><td>Check seller details</td></tr><tr><th scope="row">Delivery estimate</th><td>Shown above and in shipping policy</td><td>Check delivery terms</td></tr><tr><th scope="row">Returns and help</th><td>See current policies before ordering</td><td>Read each seller’s policy</td></tr></tbody></table></div>
      </section>

      <section className="v2-expert-note section-pad" aria-labelledby="expert-note-title">
        <div><p className="eyebrow">A thoughtful skin routine</p><h2 id="expert-note-title">Let your skin set <em>the pace.</em></h2></div>
        <div><p>Ingredient lists can help you understand a product, but your skin’s comfort matters too. Introduce new skincare gradually, keep the rest of your routine familiar, and ask a qualified professional for advice about a skin concern.</p><span>Everyday guidance · Soothe Studio</span></div>
      </section>

      <section className="faq-section section-pad v2-early-faq" id="faq">
        <div className="faq-heading reveal">
          <div className="section-label">FREQUENTLY ASKED QUESTIONS</div>
          <h2 id="faq-title">Good to<br /><em>know.</em></h2>
          <p>Clear answers for adding 345 Relief Cream to your routine.</p>
        </div>
        <div className="faq-list">{faqs.map((item) => <details className="faq-item" key={item.q}><summary>{item.q}<span aria-hidden="true" /></summary><p>{item.a}</p></details>)}</div>
      </section>
      <section className="v2-care-promise section-pad" aria-labelledby="care-promise-title">
        <p className="eyebrow">Care beyond the product</p><h2 id="care-promise-title">A calmer way to <em>shop skincare.</em></h2>
        <div className="v2-care-points"><article><span>01</span><strong>Take your time</strong><p>Compare the details and policies before deciding.</p></article><article><span>02</span><strong>Ask us directly</strong><p>We’ll help with product, order and delivery questions.</p></article><article><span>03</span><strong>Keep it simple</strong><p>Choose a routine that feels comfortable for you.</p></article></div>
      </section>
      <section className="soothe-newsletter section-pad" aria-labelledby="newsletter-title"><div><p className="eyebrow">Beauty · Care · You</p><h2 id="newsletter-title">A little more<br /><em>care in your inbox.</em></h2></div><form action={`mailto:${seller.supportEmail}`} method="post" encType="text/plain"><label htmlFor="newsletter-email">Email address</label><div><input type="email" id="newsletter-email" name="email" required placeholder="you@example.com"/><button type="submit">Sign up</button></div></form></section>
      <section className="final-cta" id="buy-options">
        <div className="cta-copy reveal">
          <h2>Add 345 to<br /><em>your routine.</em></h2>
          <p>Dr. Althea 345 Relief Cream &middot; 50 ml</p>
        </div>
        <div className="cta-actions reveal">
          <ProductPrice price={price} compareAt={compareAt} discountEndsAt={discountEndsAt} preview={preview} />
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
