# Dr. Althea 345 Relief Cream

Premium, responsive landing page built with Next.js 14 App Router, TypeScript, Tailwind CSS, GSAP/ScrollTrigger and Lenis. The project uses Next.js static export, so the `out/` directory can be deployed to Vercel or another static host.

## Run locally

```bash
npm install
npm run optimize:images
npm run dev
```

Open `http://localhost:3000`. To create the Vercel-ready export, run `npm run build`; upload the generated `out/` directory or connect this repository to Vercel.

## Update project content

- **Photos:** replace `public/images/hero-banner.jpg` with the approved hero artwork; keep `public/images/pack.png` unchanged. The original macro photo lives at `public/images/texture-source.jpg`. The additional botanical and lifestyle source images are in `assets/generated/`. Run `npm run optimize:images` to regenerate the WebP files used by the page.
- **Retail destinations:** add the authorised Nykaa, Tira and official-store URLs in `content/links.ts`.
- **Legal copy:** replace the placeholder in `content/legal.ts` with the approved entity and licence wording.
- **Product facts:** update `content/brand-facts.md` with the approved facts and source notes. Confirm the visible FAQ TODOs in `content/brand-data.ts` before replacing them with product guidance.
- **Domain:** set `NEXT_PUBLIC_SITE_URL` to the production canonical URL before building. Update the sitemap and robots files to match the selected domain.
- **Analytics:** optionally set `NEXT_PUBLIC_GA4_ID` and `NEXT_PUBLIC_META_PIXEL_ID` in the deployment environment. Purchase-link clicks send a `buy_now_click` event when an analytics ID is configured.

## Notes

- `public/images/hero-banner.jpg` is the supplied homepage banner. The three supplementary editorial images show botanicals, limestone/water and a skincare ritual without any product packaging; the supplied packshot remains unchanged. Images are lazy-loaded below the hero. GSAP reveals and subtle scroll parallax respect reduced-motion preferences.
- Retailer links, legal entity/licence wording, SKU, offer details, and unprovided FAQ facts remain placeholders pending brand approval.
- Add site verification, a favicon, and approved social/share art when supplied.
