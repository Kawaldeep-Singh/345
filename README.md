# Dr. Althea 345 Relief Cream

Next.js App Router storefront with MongoDB, cash on delivery and protected store admin. Run it on a Next.js host with a Node.js runtime.

## Local setup

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and fill in the values below.
3. Run `npm run dev` and open `http://localhost:3000`.

### Required server environment

- `MONGODB_URI`: MongoDB Atlas connection string for a dedicated database user.
- `MONGODB_DB`: database name (defaults to `dr_althea_store`).
- `ADMIN_EMAIL`: admin sign-in email.
- `ADMIN_PASSWORD`: unique admin password; use at least 16 characters.
- `ADMIN_SESSION_SECRET`: random secret of at least 32 characters. Generate one with `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`.

Set these values in the hosting provider's environment settings for production. Never commit `.env.local` or paste database credentials into source code. The checkout starts unavailable until MongoDB connects and the admin sets a product price and enables COD.

## Checkout and admin

- `/checkout` collects contact and complete delivery details, quantity, and consent. The server validates the fields and calculates the total from saved settings; browser-submitted prices are never trusted.
- Orders use cash on delivery only. No card details or online payments are collected.
- `/admin/login` signs in using the environment credentials. The admin session is an eight-hour, signed, HttpOnly, SameSite=Strict cookie.
- `/admin` lets the admin set the per-jar selling price, original MRP (discount is calculated automatically), shipping fee and COD availability, then review up to 200 recent orders and update fulfilment status.
- MongoDB stores `settings` and `orders` collections. Customer address and contact details are retained with each order so it can be fulfilled; access is restricted to the admin session.

## Deploy

1. Deploy the repository to a Next.js host with Node.js 20.19 or newer. For self-hosting, use `npm ci`, `npm run build`, and `npm start`.
2. Add the MongoDB and admin environment variables above in your host's production settings. Allow the deployed app to connect in MongoDB Atlas.
3. Set `NEXT_PUBLIC_SITE_URL` to the final HTTPS origin before building, such as `https://shop.example.com`. Vercel supplies a production URL fallback. The canonical URL, share image links, and sitemap use this origin. Set the actual domain explicitly when using a custom domain.
4. Sign in at `/admin/login`, confirm the price and shipping fee, and enable COD. Production renders the current configured price into the storefront HTML and uses it for the Product offer when checkout is enabled.
5. Confirm `/robots.txt` and `/sitemap.xml` on the published domain, and share the home URL to check the preview. The source card is `public/images/og-345-relief-cream.jpg`. The storefront uses `noindex` on Vercel preview deployments and when the production origin is unavailable.

The earlier static ChatGPT Site cannot run the MongoDB checkout or admin routes. Use the Node.js deployment URL for the live store.

## Content and imagery

- The hero displays `public/images/hero-banner-expanded-4k.webp`. The product pack shot is `public/images/pack.png`.
- Additional editorial source imagery is in `assets/generated/`; optimized web images are under `public/images/`.
- Add authorised retailer destinations in `content/links.ts` if retailer links are needed again.
- Optional `NEXT_PUBLIC_GA4_ID` and `NEXT_PUBLIC_META_PIXEL_ID` variables enable analytics already used by the landing page.

## Commands

```bash
npm run dev
npm run typecheck
npm run build
npm start
npm run optimize:images
```
