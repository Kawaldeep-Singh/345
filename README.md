# Storefront V2

Independent skincare storefront for Dr. Althea 345 Relief Cream. **Stillroom Skincare** is an editable working name for the private preview.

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
6. At `/admin/login`, configure the selling price and shipping fee, then enable Razorpay checkout. To publish a percentage discount, enter the verified pack MRP in the admin settings. Leave it blank to show the actual selling price and the pack's factual MRP without a discount badge.
7. Set `STOREFRONT_LIVE=true` on the production deployment to open checkout. Missing seller and stock information is listed in admin for completion; payment availability depends on this flag, the admin checkout switch, valid pricing and Razorpay credentials. Test the payment success, failure and cancellation paths with Razorpay test keys before enabling public orders.

## Useful routes

- `/` storefront
- `/checkout` preview calculator or live Razorpay checkout
- `/policies/contact`, `/policies/privacy`, `/policies/terms`, `/policies/shipping`, `/policies/returns`
- `/share-card` retailer-branded link image
- `/admin/login` protected admin sign-in

`npm run build` produces the production build. Use `npm start -- --hostname 127.0.0.1 --port 3001` to run that build locally.
