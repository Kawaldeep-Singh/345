"use client";

import Image from "next/image";
import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { faqs, ingredientGroups, keyIngredients } from "@/content/brand-data";
import { retailerLinks } from "@/content/links";
import { legalText } from "@/content/legal";

function trackBuyClick(retailer: string) {
  const w = window as typeof window & { gtag?: (...args: unknown[]) => void; fbq?: (...args: unknown[]) => void };
  w.gtag?.("event", "buy_now_click", { retailer, product: "Dr. Althea 345 Relief Cream" });
  w.fbq?.("track", "InitiateCheckout", { content_name: "Dr. Althea 345 Relief Cream", retailer });
}

export default function SiteExperience() {
  const [solidNav, setSolidNav] = useState(false);
  const [activeGroup, setActiveGroup] = useState(0);
  const heroProduct = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const onScroll = () => setSolidNav(window.scrollY > 36);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    if (reduced) return () => window.removeEventListener("scroll", onScroll);

    gsap.registerPlugin(ScrollTrigger);
    const lenis = new Lenis({ duration: 1.15, smoothWheel: true, wheelMultiplier: 0.85 });
    let frame = 0;
    const tick = (time: number) => { lenis.raf(time * 1000); frame = requestAnimationFrame(tick); };
    frame = requestAnimationFrame(tick);
    lenis.on("scroll", () => ScrollTrigger.update());

    const ctx = gsap.context(() => {
      gsap.fromTo(".hero-copy > *", { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, stagger: 0.12, ease: "power3.out", delay: 0.2 });
      if (heroProduct.current) gsap.to(heroProduct.current, { yPercent: -6, scale: 1.025, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: 0.8 } });
      gsap.utils.toArray<HTMLElement>(".reveal").forEach((el) => gsap.fromTo(el, { y: 32, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 82%", once: true } }));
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
    {process.env.NEXT_PUBLIC_GA4_ID && <><Script src={`https://www.googletagmanager.com/gtag/js?id=${process.env.NEXT_PUBLIC_GA4_ID}`} strategy="afterInteractive" /><Script id="ga4-init" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}window.gtag=gtag;gtag('js',new Date());gtag('config','${process.env.NEXT_PUBLIC_GA4_ID}');`}</Script></>}
    {process.env.NEXT_PUBLIC_META_PIXEL_ID && <Script id="meta-pixel" strategy="afterInteractive">{`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${process.env.NEXT_PUBLIC_META_PIXEL_ID}');fbq('track','PageView');`}</Script>}

    <header className={`site-nav ${solidNav ? "is-solid" : ""}`}>
      <a className="wordmark" href="#top" aria-label="Dr. Althea home">DR. ALTHEA</a>
      <nav className="desktop-nav" aria-label="Main navigation">
        <a href="#concept">Concept</a><a href="#ingredients">Ingredients</a><a href="#ritual">Ritual</a><a href="#faq">FAQ</a>
      </nav>
      <a className="nav-buy" href="#buy-options" onClick={() => trackBuyClick("retailer-options")}>Buy now</a>
    </header>

    <main id="top">
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-wash" aria-hidden="true" />
        <div className="hero-copy">
          <p className="eyebrow">DR. ALTHEA · PRO LAB</p>
          <h1 id="hero-title">345 <em>Relief</em><br />Cream</h1>
          <p className="hero-subtitle">Lightweight gel-cream for calm, comfortable, balanced skin.</p>
          <a className="button button-dark" href="#buy-options" onClick={() => trackBuyClick("retailer-options")}>Buy now</a>
          <div className="hero-notes"><span>Non-comedogenic tested</span><span>50 ml</span></div>
        </div>
        <div className="hero-pack" ref={heroProduct}>
          <Image src="/images/pack.png" alt="Dr. Althea 345 Relief Cream tube, 50 ml" width={1400} height={1400} priority sizes="(max-width: 700px) 80vw, 40vw" />
        </div>
        <p className="hero-index">A considered daily ritual <span>01 / 06</span></p>
      </section>

      <section className="intro section-pad">
        <div className="section-label reveal">THE 3 · 4 · 5 CONCEPT</div>
        <div className="intro-content reveal"><p className="eyebrow">A thoughtful balance</p><h2>Three ways to care.<br /><em>One quiet ritual.</em></h2><p>345 brings together ingredient groupings for blemish relief, nourishment and soothing care in a lightweight daily moisturiser.</p></div>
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
        <div className="ingredients-heading reveal"><div className="section-label">INGREDIENT NOTES</div><h2>Simple care,<br /><em>considered.</em></h2><p>Selected ingredients, described with care.</p></div>
        <div className="ingredient-cards">{keyIngredients.map((item, i) => <article className={`ingredient-card reveal card-${i + 1}`} key={item.name}><span className="ingredient-count">0{i + 1}</span><h3>{item.name}</h3><p>{item.benefit}</p><span className="card-rule" /></article>)}</div>
      </section>

      <section className="ritual-section section-pad" id="ritual">
        <div className="ritual-heading reveal"><div className="section-label">THE RITUAL</div><h2>Four quiet<br /><em>steps.</em></h2><p>Use morning and night.</p></div>
        <ol className="ritual-steps">{["Cleanse", "Prep with toner or serum (optional)", "Apply a small amount", "Gently massage until absorbed"].map((step, i) => <li className="reveal" key={step}><span className="ritual-dot" aria-hidden="true" /><span className="step-no">0{i + 1}</span><h3>{step}</h3></li>)}</ol>
      </section>

      <section className="skin-section section-pad">
        <div className="skin-art" aria-hidden="true"><div className="skin-orbit orbit-one" /><div className="skin-orbit orbit-two" /><span>345</span></div>
        <div className="skin-copy reveal"><div className="section-label">MADE FOR YOUR ROUTINE</div><h2>For the days<br /><em>skin needs ease.</em></h2><p>Suitable for all skin types, including sensitive and acne-prone skin, and post-blemish skin.</p><a className="text-link" href="#ritual">Explore the ritual</a></div>
      </section>

      <section className="faq-section section-pad" id="faq">
        <div className="faq-heading reveal"><div className="section-label">A FEW NOTES</div><h2>Good to<br /><em>know.</em></h2></div>
        <div className="faq-list">{faqs.map((item) => <details className="faq-item" key={item.q}><summary>{item.q}<span aria-hidden="true" /></summary><p>{item.a}</p></details>)}</div>
      </section>

      <section className="final-cta" id="buy-options">
        <div className="cta-copy reveal"><p className="eyebrow">DR. ALTHEA · 50 ML</p><h2>Add 345 to<br /><em>your routine.</em></h2><p>A light, considered layer of daily moisture.</p></div>
      <div className="cta-actions reveal">{retailerLinks.map((store) => store.url ? <a className="retailer-button" href={store.url} key={store.name} onClick={() => trackBuyClick(store.name)}>{store.name}</a> : <button className="retailer-button retailer-placeholder" type="button" disabled key={store.name}>{store.name}<small>Link to be added</small></button>)}</div>
        <p className="cta-footnote">Authorised retailer links will appear here.</p>
      </section>
    </main>

    <footer className="site-footer">
      <a className="wordmark" href="#top">DR. ALTHEA</a>
      <p>{legalText}</p>
      <div className="footer-links"><a href="#footer">Privacy</a><a href="#footer">Terms</a><a href="#footer">Contact</a></div>
      <small id="footer">© {new Date().getFullYear()} Dr. Althea. All rights reserved.</small>
    </footer>
    <a className="mobile-buy" href="#buy-options" onClick={() => trackBuyClick("retailer-options")}>Buy now</a>
  </>;
}
