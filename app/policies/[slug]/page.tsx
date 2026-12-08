import Link from "next/link";
import { notFound } from "next/navigation";
import { fulfilment, policyLinks, seller } from "@/content/seller";
import { storefrontLive } from "@/lib/storefront";
import StoreFooter from "../../store-footer";

const policies = {
  shipping: [
    ["Delivery area", fulfilment.deliveryAreas || "Delivery coverage is being confirmed."],
    ["Delivery estimate", fulfilment.deliveryEstimate || "Delivery timings are being confirmed."],
    ["Shipping and payment", "Checkout shows the shipping charge and total before you pay through Razorpay. Orders move to fulfilment after payment is verified."],
  ],
  returns: [
    ["Returns and exchanges", fulfilment.returnTerms || "Return eligibility, the return window and any return shipping charges are being confirmed."],
    ["Request a return", fulfilment.returnInstructions || "The return request process is being prepared. Keep your order reference and packaging if you need help with an order."],
    ["Refunds", fulfilment.refundTiming || "Refund method and processing times are being confirmed."],
    ["Order issues", "Use the Contact page for damaged, wrong or missing items. Include your order reference and a description of the issue."],
  ],
  privacy: [
    ["Information you provide", "When you order, we collect your name, contact details, delivery address, order quantity and any delivery note you provide. Preview checkout calculates a sample total and does not collect these details."],
    ["How we use it", "We use order details to process and deliver orders, contact you about fulfilment, answer support requests and maintain transaction records. We also use Meta Pixel and Meta Conversions API to measure advertising and purchase activity. For a verified purchase, the event, order value, product and quantity may be sent to Meta with your email and phone transformed using SHA-256 hashing, along with browser and connection data used for event matching."],
    ["Who receives it", "We use hosting, database and Razorpay payment services to run this storefront and may share the delivery information a courier needs to complete the order. Meta Platforms receives the purchase measurement data described above. Payment details are handled by Razorpay checkout."],
    ["Your information", "Use the Contact page for questions or requests about your personal information. Order information may be retained to resolve disputes, maintain records or meet applicable obligations."],
  ],
  terms: [
    ["Your seller", `${seller.legalName || seller.name} operates this storefront and supplies products as an independent retailer.`],
    ["Placing an order", "Your checkout total shows the product subtotal and delivery charge. After submitting an order, keep the order reference. The seller will confirm fulfilment details."],
    ["Delivery and returns", "Read the Shipping and Returns & Refunds pages before ordering. These terms do not limit applicable consumer rights."],
  ],
  contact: [],
} as const;

type Params = Promise<{ slug: string }>;

export function generateStaticParams() {
  return policyLinks.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Params }) {
  const { slug } = await params;
  const policy = policyLinks.find(item => item.slug === slug);
  if (!policy) return {};
  return { title: `${policy.label} | ${seller.name}`, alternates: { canonical: `/policies/${policy.slug}` } };
}

export default async function PolicyPage({ params }: { params: Params }) {
  const { slug } = await params;
  const policy = policyLinks.find(item => item.slug === slug);
  if (!policy) notFound();

  return <>
    <main className="v2-policy">
      <div className="v2-policy-layout">
        <aside>
          <Link className="text-link" href="/">Back to store</Link>
          <nav aria-label="Support pages" className="v2-policy-links">
            {policyLinks.map(item => <Link key={item.slug} href={`/policies/${item.slug}`} aria-current={item.slug === slug ? "page" : undefined}>{item.label}</Link>)}
          </nav>
        </aside>
        <article>
          <p className="eyebrow">{seller.name}</p>
          <h1>{policy.label}</h1>
          {!storefrontLive && <p className="setup-note">Draft for store preview. Seller details and final policies are pending.</p>}
          {policy.slug === "contact" ? <ContactDetails /> : policies[policy.slug].map(([heading, body]) => (
            <section key={heading}><h2>{heading}</h2><p>{body}</p></section>
          ))}
          {policy.slug !== "contact" && <nav aria-label="Related store information" className="v2-order-policies">
            {policyLinks.filter(item => item.slug !== slug).map(item => <Link className="text-link" key={item.slug} href={`/policies/${item.slug}`}>{item.label}</Link>)}
          </nav>}
        </article>
      </div>
    </main>
    <StoreFooter />
  </>;
}

function ContactDetails() {
  return <>
    <section>
      <h2>Seller</h2>
      <p>{seller.legalName || seller.name}</p>
      <p>{seller.businessAddress || "The public business address will be added before launch."}</p>
    </section>
    <section>
      <h2>Customer support</h2>
      {seller.supportEmail ? <p><a href={`mailto:${seller.supportEmail}`}>{seller.supportEmail}</a></p> : <p>Support email is pending.</p>}
      {seller.supportPhone ? <p>{seller.supportPhone}</p> : <p>Support phone is pending.</p>}
      <p>For an order question, include your order reference.</p>
    </section>
    <section>
      <h2>Grievance contact</h2>
      <p>{seller.grievanceName || "Grievance contact details are pending."}</p>
      {seller.grievanceEmail && <p><a href={`mailto:${seller.grievanceEmail}`}>{seller.grievanceEmail}</a></p>}
      {seller.grievancePhone && <p>{seller.grievancePhone}</p>}
    </section>
  </>;
}
