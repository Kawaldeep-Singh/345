# Storefront V2

Independent skincare storefront for Dr. Althea 345 Relief Cream. **Soothe Studio** is the independent retailer. Brand assets and verified product/legal details belong in the paths below.

## Soothe Studio setup

- Install and run locally: `npm ci`, then `npm run dev`. Type check with `npm run typecheck`; build with `npm run build`.
- Store name is in `lib/config.ts` and `content/seller.ts`. Seller/contact details and delivery/return policies are in `content/seller.ts`.
- Set the verified price in paise in `lib/config.ts` before live sales. The current ₹1 amount is test-only; keep test keys while `TEST_PRICE_ONLY` is true.
- Product packshot and page imagery are under `public/images/`. The supplied logo image is in `public/brand/soothe-studio-logo.png`; add SVG variants under `public/brand/` only when provided.
- Product claims and their confirmation TODOs are in `content/brand-facts.md`. Retailer authorization status is in `content/legal.ts`; leave it false until written proof and its source are added.
- Reviews are currently empty in `content/reviews.json`; ratings and review cards stay hidden until real, sourced reviews are provided.
- Policy text and support contact details are in `content/seller.ts` and `app/policies/[slug]/page.tsx`.

## Preview

```sh
npm ci
npm run dev -- --hostname 127.0.0.1 --port 3001
```

Open `http://127.0.0.1:3001`. The storefront, five policy pages, share card and quantity calculator work without a database. Preview displays a sample ₹1,699 unit price, leaves shipping pending, uses a labelled reference product image and does not collect customer details or accept orders. The site uses `noindex` and serves an empty sitemap until it has a configured production origin and is live. If sharing a hosted preview, use your host's access controls.

## Prepare for launch

1. Replace the working name and fill in the legal seller, business address, support and grievance contacts in [content/seller.ts](content/seller.ts).
2. Add actual front and back pack photos under `public/images/stock/` and enter the web paths in that file. Confirm the stock against supplier documentation and enter the importer, country of origin, batch, use-by date and printed MRP in paise. For example, a verified ₹2,299 MRP is `229900`.
3. Confirm delivery coverage, delivery estimates, return eligibility and costs, return instructions and refund timing. Fill in the related fields in `content/seller.ts` and review the policy pages with the business details in place.
4. Deploy using a Next.js host with Node.js 20.19 or newer. Set the final HTTPS origin in `NEXT_PUBLIC_SITE_URL` before building. Configure V2's own MongoDB database and the admin email, password and session secret using [.env.example](.env.example). Use the hosting environment settings for secrets.
5. Add `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` to the server environment. Create a Razorpay webhook for `https://<your-domain>/api/payments/razorpay/webhook` and enable the `payment.captured` event. Use test-mode API keys for staging, keep both secrets server-side, and enable automatic payment capture in Razorpay.
6. At `/admin/login`, enable Razorpay checkout. The current checkout uses the test-only price in `lib/config.ts`; the admin price setting does not override it.
7. Set `STOREFRONT_LIVE=true` on the production deployment to open checkout. Missing seller and stock information is listed in admin for completion; payment availability depends on this flag, the admin checkout switch, valid pricing and Razorpay credentials. Test the payment success, failure and cancellation paths with Razorpay test keys before enabling public orders.

## Useful routes

- `/` storefront
- `/checkout` preview calculator or live Razorpay checkout
- `/policies/contact`, `/policies/privacy`, `/policies/terms`, `/policies/shipping`, `/policies/returns`
- `/share-card` retailer-branded link image
- `/admin/login` protected admin sign-in

`npm run build` produces the production build. Use `npm start -- --hostname 127.0.0.1 --port 3001` to run that build locally.

## Checkout payment setup

- Install dependencies with `npm ci`. Set `RAZORPAY_KEY_ID=rzp_test_...` and its matching `RAZORPAY_KEY_SECRET` in `.env.local` or the host's server environment. Set `RAZORPAY_WEBHOOK_SECRET` to the separate secret configured in the Razorpay dashboard. Do not expose either secret with a `NEXT_PUBLIC_` prefix or commit them.
- The selling price is currently **₹1 per tube for testing only**: `UNIT_PRICE_PAISE = 100` in `lib/config.ts`, with free shipping. `TEST_PRICE_ONLY = true` blocks payment creation with `rzp_live_` keys. Use only Razorpay test keys and test payment methods while this flag is true. Before real sales, set the verified selling price in paise, review shipping and return details, switch off the test guard, and deploy with your live key pair.
- For local test checkout, set `RAZORPAY_LOCAL_TEST=true`. On a production deployment, set `STOREFRONT_LIVE=true` and enable Razorpay in admin. The test-only guard still requires `rzp_test_` keys there. The create-order endpoint also checks this availability on the server.
- Checkout uses `POST /api/razorpay/create-order` and `POST /api/razorpay/verify`. Keep the existing `payment.captured` webhook at `/api/payments/razorpay/webhook` enabled as a backup if a browser closes before verification. Orders are saved in MongoDB; sending the confirmation email is still a TODO.
- Meta Pixel Purchase events are paired with server-side Conversions API events using the same order-based event ID for deduplication. Set `META_CAPI_ACCESS_TOKEN` in the server environment to enable CAPI; optionally set `META_CAPI_TEST_EVENT_CODE` only while validating events in Meta Events Manager. Never expose the access token to the browser or commit it.
- Test success, failed payment, modal dismissal, and the `/thank-you?order=...` fallback. A live payment has not been run as part of this code change.
